import { useState, type FormEvent } from "react";
import { Eye, FileText, LockKeyhole, ShieldCheck, Upload } from "lucide-react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { kycAPI, type KycDocument, type KycDocumentType, type KycPurpose } from "@/lib/axios/kyc-API";
import { unwrapKyc, useCustomerKyc, useKycAccessLogs, useLegalHoldKyc, useRejectKyc, useUploadKyc, useVerifyKyc } from "@/lib/react-query/kyc-query";
import { useCan } from "@/hooks/use-can";

const date = (value?: string) => value ? new Date(value).toLocaleDateString() : "—";
const errorText = (error: any) => error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || "Request failed";
const purposeOptions: KycPurpose[] = ["JANGAD", "HIGH_VALUE_SALE", "REGULATORY", "OTHER"];
const typeOptions: KycDocumentType[] = ["AADHAAR", "PAN", "PASSPORT", "DRIVING_LICENSE", "VOTER_ID", "OTHER"];

function statusStyle(status: string) {
  if (status === "VERIFIED") return "bg-emerald-50 text-emerald-700";
  if (status === "REJECTED" || status === "EXPIRED") return "bg-red-50 text-red-700";
  if (status === "PURGED") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export function KycUploader({ customerId, onUploaded }: { customerId: string; onUploaded: () => void }) {
  const upload = useUploadKyc();
  const [purpose, setPurpose] = useState<KycPurpose>("HIGH_VALUE_SALE");
  const [documentType, setDocumentType] = useState<KycDocumentType>("PAN");
  const [documentNumber, setDocumentNumber] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!consent) return toast.error("Capture customer consent before uploading");
    if (!documentNumber.trim()) return toast.error("Enter the document number");
    if (!files.length) return toast.error("Choose at least one document file");
    try {
      await upload.mutateAsync({ customerId, payload: { purpose, documentType, documentNumber: documentNumber.trim(), consentGiven: true, consentVersion: "kyc-consent-v1", files } });
      setDocumentNumber(""); setFiles([]); setConsent(false); onUploaded();
    } catch { /* mutation displays the API error */ }
  };
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><Upload className="h-4 w-4" /> Add KYC document</CardTitle><CardDescription>Record the purpose and customer consent with every upload.</CardDescription></CardHeader>
    <CardContent>
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="kyc-purpose">Purpose</Label><select id="kyc-purpose" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={purpose} onChange={(e) => setPurpose(e.target.value as KycPurpose)}>{purposeOptions.map((value) => <option key={value}>{value}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="kyc-type">Document type</Label><select id="kyc-type" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={documentType} onChange={(e) => setDocumentType(e.target.value as KycDocumentType)}>{typeOptions.map((value) => <option key={value} value={value}>{value.replace(/_/g, " ")}</option>)}</select></div>
        <div className="space-y-2 md:col-span-2"><Label htmlFor="kyc-number">Document number</Label><Input id="kyc-number" autoComplete="off" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Enter securely; list views remain masked" /></div>
        <div className="space-y-2 md:col-span-2"><Label htmlFor="kyc-files">Encrypted document files</Label><Input id="kyc-files" type="file" multiple accept="image/*,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />{files.length > 0 && <p className="text-xs text-muted-foreground">{files.map((file) => file.name).join(", ")}</p>}</div>
        <label className="flex items-start gap-3 rounded-md border p-3 text-sm md:col-span-2"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span><span className="font-medium">Customer consent captured</span><span className="mt-1 block text-xs text-muted-foreground">I confirm the customer agreed to provide this document for the selected purpose. Consent version v1 is recorded with this upload.</span></span></label>
        <div className="md:col-span-2"><Button type="submit" disabled={upload.isPending || !consent}><Upload className="mr-2 h-4 w-4" />{upload.isPending ? "Uploading…" : "Upload with consent"}</Button></div>
      </form>
    </CardContent>
  </Card>;
}

export function KycVerifyPanel({ document }: { document: KycDocument }) {
  const verify = useVerifyKyc(); const reject = useRejectKyc(); const legalHold = useLegalHoldKyc();
  const { can } = useCan();
  const [revealed, setRevealed] = useState<{ value: string; expires: number } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const hold = () => {
    const enabled = !document.retention?.legalHold;
    const reason = window.prompt(enabled ? "Reason for placing legal hold" : "Reason for releasing legal hold");
    if (reason?.trim()) legalHold.mutate({ id: document._id, legalHold: enabled, reason: reason.trim() });
  };
  const rejectDocument = () => {
    const reason = window.prompt("Reason for rejecting this document");
    if (reason?.trim()) reject.mutate({ id: document._id, reason: reason.trim() });
  };
  const revealNumber = async () => {
    const reason = window.prompt("Reason for viewing the full document number");
    if (!reason?.trim()) return;
    try {
      const body = unwrapKyc(await kycAPI.revealDocument(document._id, reason.trim()));
      const value = body?.documentNumber ?? body?.value ?? body?.revealedValue;
      if (!value) return toast.error("Reveal response did not include a document number");
      const expires = Date.now() + 30_000;
      setRevealed({ value: String(value), expires });
      setSecondsLeft(30);
      const timer = window.setInterval(() => {
        const remaining = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
        setSecondsLeft(remaining);
        if (!remaining) { window.clearInterval(timer); setRevealed(null); }
      }, 1000);
      toast.success("Number is visible for 30 seconds");
    } catch (error) { toast.error(errorText(error)); }
  };
  return <div className="flex items-center justify-end gap-1">
    {can("customers.kyc_manage") && document.status === "PENDING" && <><Button size="sm" variant="outline" disabled={verify.isPending} onClick={() => verify.mutate({ id: document._id })}>Verify</Button><Button size="sm" variant="outline" disabled={reject.isPending} onClick={rejectDocument}>Reject</Button></>}
    {can("customers.kyc_manage") && <><Button size="icon" variant="ghost" aria-label="Reveal document number" onClick={revealNumber}><Eye className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label={document.retention?.legalHold ? "Release legal hold" : "Place legal hold"} onClick={hold}><LockKeyhole className="h-4 w-4" /></Button></>}
    {revealed && <span role="status" className="max-w-40 break-all text-left font-mono text-xs" aria-live="polite">{revealed.value}<span className="ml-1 font-sans text-muted-foreground">{secondsLeft}s</span></span>}
  </div>;
}

export function KycDocumentList({ customerId }: { customerId: string }) {
  const query = useCustomerKyc(customerId);
  const documents = (query.data ?? []) as KycDocument[];
  return <Card>
    <CardHeader><CardTitle>Customer KYC documents</CardTitle><CardDescription>Numbers stay masked in this list. Reveal access is logged and expires after 30 seconds.</CardDescription></CardHeader>
    <CardContent>
      {query.isLoading ? <div className="py-8 text-sm text-muted-foreground">Loading KYC records…</div> : query.isError ? <div className="py-8 text-sm text-destructive">Unable to load KYC documents. Refresh to try again.</div> : documents.length === 0 ? <div className="rounded-md border border-dashed p-8 text-center"><FileText className="mx-auto mb-2 h-5 w-5 text-muted-foreground" /><p className="font-medium">No documents on file</p><p className="mt-1 text-sm text-muted-foreground">Upload a document below after recording customer consent.</p></div> : <Table>
        <TableHeader><TableRow><TableHead>Document</TableHead><TableHead>Purpose</TableHead><TableHead>Number</TableHead><TableHead>Status</TableHead><TableHead>Retention / hold</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
        <TableBody>{documents.map((doc) => <TableRow key={doc._id}>
          <TableCell><div className="font-medium">{doc.documentType?.replace(/_/g, " ")}</div><div className="text-xs text-muted-foreground">{doc.files?.length ?? 0} file(s) · added {date(doc.createdAt)}</div></TableCell>
          <TableCell>{doc.purpose?.replace(/_/g, " ")}</TableCell>
          <TableCell className="font-mono text-xs">{doc.maskedNumber ?? doc.documentNumberMasked ?? "••••••••"}</TableCell>
          <TableCell><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyle(doc.status)}`}>{doc.status}</span></TableCell>
          <TableCell><span>{date(doc.retention?.retainUntil)}</span>{doc.retention?.legalHold && <span className="ml-2 inline-flex items-center gap-1 text-xs text-amber-700"><LockKeyhole className="h-3 w-3" /> Hold</span>}</TableCell>
          <TableCell><KycVerifyPanel document={doc} /></TableCell>
        </TableRow>)}</TableBody>
      </Table>}
    </CardContent>
  </Card>;
}

export function KycAccessLog({ customerId }: { customerId: string }) {
  const query = useKycAccessLogs({ customerId, limit: 50 });
  const logs = (query.data ?? []) as Array<{ _id: string; actor?: string | { name?: string; email?: string }; action: string; purpose?: string; ip?: string; createdAt?: string }>;
  return <Card><CardHeader><CardTitle>Access history</CardTitle><CardDescription>Views, reveals, and downloads are retained for audit.</CardDescription></CardHeader><CardContent>
    {query.isLoading ? <p className="py-5 text-sm text-muted-foreground">Loading access history…</p> : query.isError ? <p className="py-5 text-sm text-destructive">Unable to load access history.</p> : logs.length === 0 ? <p className="py-5 text-sm text-muted-foreground">No KYC access events recorded for this customer.</p> : <Table><TableHeader><TableRow><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead>Purpose</TableHead><TableHead>IP address</TableHead><TableHead>Time</TableHead></TableRow></TableHeader><TableBody>{logs.map((log) => <TableRow key={log._id}><TableCell>{typeof log.actor === "string" ? log.actor : log.actor?.name ?? log.actor?.email ?? "—"}</TableCell><TableCell>{log.action}</TableCell><TableCell>{log.purpose ?? "—"}</TableCell><TableCell>{log.ip ?? "—"}</TableCell><TableCell>{log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}</TableCell></TableRow>)}</TableBody></Table>}
  </CardContent></Card>;
}

export default function CustomerKycPage() {
  const { id = "" } = useParams<{ id: string }>();
  const { can } = useCan();
  const query = useCustomerKyc(id);
  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold">Customer KYC vault</h1><p className="mt-1 text-sm text-muted-foreground">Secure document review, consent, retention, and access history for customer {id || "—"}.</p></div>
    <div className="flex items-start gap-3 rounded-md border bg-muted/30 p-4 text-sm"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div><p className="font-medium">Sensitive customer information</p><p className="mt-1 text-muted-foreground">Use documents only for their recorded purpose. Full numbers are revealed for 30 seconds and each reveal is logged.</p></div></div>
    <KycDocumentList customerId={id} />
    {can("customers.kyc_manage") && <KycUploader customerId={id} onUploaded={() => query.refetch()} />}
    <KycAccessLog customerId={id} />
  </div>;
}
