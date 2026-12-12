import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, Clock3, FileSearch, LockKeyhole, Play, Save } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type KycRetentionPolicy } from "@/lib/axios/kyc-API";
import { unwrapKyc, useExecuteKycPurge, useKycExpiring, useKycRetentionPolicy, usePreviewKycPurge, useSaveKycRetention } from "@/lib/react-query/kyc-query";
import { useCan } from "@/hooks/use-can";

const EMPTY_POLICY: KycRetentionPolicy = { retentionMonths: null, purgeMode: "HARD_DELETE", graceDays: 30, requiresApproval: true, legalHoldSupported: true, isConfigured: false };
const formatDate = (value?: string) => value ? new Date(value).toLocaleDateString() : "—";

export function RetentionPolicyForm() {
  const policyQuery = useKycRetentionPolicy();
  const savePolicy = useSaveKycRetention();
  const { can } = useCan();
  const [policy, setPolicy] = useState<KycRetentionPolicy>(EMPTY_POLICY);
  const [confirm, setConfirm] = useState(false);
  const canEdit = can("settings.edit_security");
  useEffect(() => { if (policyQuery.data) setPolicy({ ...EMPTY_POLICY, ...policyQuery.data }); }, [policyQuery.data]);
  const update = (changes: Partial<KycRetentionPolicy>) => setPolicy((current) => ({ ...current, ...changes }));
  const onSave = async () => {
    if (!confirm) return toast.error("Confirm that the retention period has been reviewed");
    if (!policy.retentionMonths || policy.retentionMonths < 1) return toast.error("Enter a retention period in months");
    try { await savePolicy.mutateAsync({ ...policy, isConfigured: true }); setConfirm(false); }
    catch { /* mutation reports API errors */ }
  };
  return <Card>
    <CardHeader><CardTitle>Retention policy</CardTitle><CardDescription>Choose how long verified customer KYC records remain eligible for retention.</CardDescription></CardHeader>
    <CardContent className="space-y-5">
      {!policy.isConfigured && <Alert className="border-amber-300 bg-amber-50 text-amber-950"><AlertTriangle className="h-4 w-4" /><AlertTitle>Retention not confirmed</AlertTitle><AlertDescription>The purge process remains report-only until a super admin confirms a retention period. No records will be deleted.</AlertDescription></Alert>}
      {policyQuery.isError && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Could not load saved policy</AlertTitle><AlertDescription>Refresh before editing so an existing retention policy is not overwritten.</AlertDescription></Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="retention-months">Retention period (months)</Label><div className="flex gap-2"><Input id="retention-months" type="number" min={1} max={600} placeholder="Not configured" value={policy.retentionMonths ?? ""} disabled={!canEdit || policyQuery.isLoading} onChange={(e) => update({ retentionMonths: e.target.value ? Number(e.target.value) : null })} /><Button type="button" variant="outline" disabled={!canEdit} onClick={() => update({ retentionMonths: 60 })}>Suggest 60</Button></div><p className="text-xs text-muted-foreground">60 months is a suggestion only; confirm the period with legal and compliance stakeholders.</p></div>
        <div className="space-y-2"><Label htmlFor="grace-days">Grace period (days)</Label><Input id="grace-days" type="number" min={0} max={365} value={policy.graceDays} disabled={!canEdit} onChange={(e) => update({ graceDays: Number(e.target.value) })} /><p className="text-xs text-muted-foreground">Records enter the purge queue after expiry plus this grace period.</p></div>
        <div className="space-y-2"><Label htmlFor="purge-mode">Purge mode</Label><select id="purge-mode" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={policy.purgeMode} disabled={!canEdit} onChange={(e) => update({ purgeMode: e.target.value as KycRetentionPolicy["purgeMode"] })}><option value="HARD_DELETE">Hard delete files and encrypted number</option><option value="ANONYMIZE">Anonymize document data</option></select></div>
        <div className="space-y-2"><Label>Approval</Label><label className="flex min-h-9 items-center gap-3 rounded-md border px-3 text-sm"><input type="checkbox" checked={policy.requiresApproval} disabled={!canEdit} onChange={(e) => update({ requiresApproval: e.target.checked })} /> Require approval before purge execution</label></div>
      </div>
      <label className="flex items-start gap-3 rounded-md border p-3 text-sm"><input type="checkbox" className="mt-1" checked={confirm} disabled={!canEdit || !policy.retentionMonths} onChange={(e) => setConfirm(e.target.checked)} /><span><span className="font-medium">I confirm this retention period is approved for use</span><span className="mt-1 block text-xs text-muted-foreground">Saving activates the configured policy and its future purge eligibility rules.</span></span></label>
      <Button onClick={onSave} disabled={!canEdit || !confirm || savePolicy.isPending || policyQuery.isLoading || policyQuery.isError}><Save className="mr-2 h-4 w-4" />{savePolicy.isPending ? "Saving…" : "Save and confirm policy"}</Button>
    </CardContent>
  </Card>;
}

// Backend has no admin purge preview/execute routes yet (only the internal cron endpoint).
const PURGE_AVAILABLE = false;

export function PurgePreview() {
  const preview = usePreviewKycPurge();
  const execute = useExecuteKycPurge();
  const policy = useKycRetentionPolicy();
  const { can, isSuperAdmin } = useCan();
  const [result, setResult] = useState<any>(null);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const canRun = can("customers.kyc_purge") && isSuperAdmin;
  const dryRun = async () => {
    try { const response = await preview.mutateAsync(undefined as never); setResult(unwrapKyc(response)); setConfirmed(false); }
    catch { /* mutation reports API errors */ }
  };
  const run = async () => {
    if (!policy.data?.isConfigured) return toast.error("Confirm a retention policy before executing purge");
    if (!reason.trim() || !confirmed) return toast.error("Enter a reason and confirm purge execution");
    try {
      const response = await execute.mutateAsync({ reason: reason.trim() });
      setResult(unwrapKyc(response)); setConfirmed(false); setReason("");
    } catch { /* mutation reports API errors */ }
  };
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><FileSearch className="h-4 w-4" /> Purge preview</CardTitle><CardDescription>Review the candidate count before any deletion. Legal holds are excluded from all purge operations.</CardDescription></CardHeader>
    <CardContent className="space-y-4">
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={dryRun} disabled={!PURGE_AVAILABLE || preview.isPending}><FileSearch className="mr-2 h-4 w-4" />{preview.isPending ? "Previewing…" : "Run dry-run preview"}</Button><span className="self-center text-xs text-muted-foreground">{PURGE_AVAILABLE ? "A preview never deletes records." : "Not available yet."}</span></div>
      {result && <div className="rounded-md border bg-muted/30 p-4"><p className="font-medium">{result.dryRun === false ? "Purge execution submitted" : "Dry-run results"}</p><div className="mt-3 grid gap-3 text-sm sm:grid-cols-3"><div><span className="block text-muted-foreground">Eligible records</span><strong>{result.eligibleCount ?? result.candidateCount ?? result.count ?? "—"}</strong></div><div><span className="block text-muted-foreground">Excluded by legal hold</span><strong>{result.legalHoldCount ?? result.heldCount ?? "—"}</strong></div><div><span className="block text-muted-foreground">Purge receipt</span><strong className="break-all">{result.receiptHash ?? result.purgeReceipt?.hash ?? "Created on execution"}</strong></div></div>{result.message && <p className="mt-3 text-sm text-muted-foreground">{result.message}</p>}</div>}
      <div className="grid gap-3 md:grid-cols-[1fr_auto]"><div className="space-y-2"><Label htmlFor="purge-reason">Execution reason</Label><Input id="purge-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Required for the audit record" disabled={!canRun || !policy.data?.isConfigured} /></div><Button className="self-end" variant="destructive" onClick={run} disabled={!PURGE_AVAILABLE || !canRun || !policy.data?.isConfigured || !confirmed || !reason.trim() || execute.isPending}><Play className="mr-2 h-4 w-4" />{execute.isPending ? "Submitting…" : "Run purge"}</Button></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} disabled={!canRun || !policy.data?.isConfigured} onChange={(e) => setConfirmed(e.target.checked)} /><span>I reviewed the dry-run results and authorize the purge run.</span></label>
      {!policy.data?.isConfigured && <p className="text-xs text-amber-700">Execution is locked until retention is configured and confirmed.</p>}
      {policy.data?.requiresApproval && !isSuperAdmin && <p className="text-xs text-muted-foreground">A super admin approval is required by the active policy.</p>}
    </CardContent>
  </Card>;
}

export function LegalHoldPolicy() {
  const policy = useKycRetentionPolicy();
  const supported = policy.data?.legalHoldSupported ?? true;
  return <div className="flex items-start gap-3 rounded-md border p-4"><LockKeyhole className="mt-0.5 h-5 w-5 text-primary" /><div><p className="font-medium">Legal hold protection</p><p className="mt-1 text-sm text-muted-foreground">{supported ? "Active holds always override retention expiry. A hold requires a reason and must be released by an authorized user before the record can enter a purge run." : "Legal hold support is not enabled in the current policy."}</p></div>{supported && <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-emerald-600" />}</div>;
}

export function ExpiringKycQueue() {
  const query = useKycExpiring({ withinDays: 90, limit: 50 });
  const rows = (query.data ?? []) as any[];
  return <Card><CardHeader><CardTitle className="flex items-center gap-2"><CalendarClock className="h-4 w-4" /> Expiring KYC</CardTitle><CardDescription>Verified documents due to expire or enter the retention purge window in the next 90 days.</CardDescription></CardHeader><CardContent>
    {query.isLoading ? <p className="py-5 text-sm text-muted-foreground">Loading retention queue…</p> : query.isError ? <p className="py-5 text-sm text-destructive">Unable to load expiring KYC records.</p> : rows.length === 0 ? <div className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Clock3 className="h-4 w-4" />No KYC documents are expiring in this window.</div> : <Table><TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Document</TableHead><TableHead>Status</TableHead><TableHead>Retain until</TableHead><TableHead>Legal hold</TableHead></TableRow></TableHeader><TableBody>{rows.map((row) => <TableRow key={row._id}><TableCell>{row.customerName ?? row.customer?.name ?? row.customerId ?? "Customer"}</TableCell><TableCell>{row.documentType?.replaceAll("_", " ") ?? "KYC document"} · {row.maskedNumber ?? row.documentNumberMasked ?? "••••"}</TableCell><TableCell>{row.status ?? "VERIFIED"}</TableCell><TableCell>{formatDate(row.retention?.retainUntil ?? row.retainUntil)}</TableCell><TableCell>{row.retention?.legalHold ? <span className="inline-flex items-center gap-1 text-amber-700"><LockKeyhole className="h-3 w-3" /> Held</span> : "No"}</TableCell></TableRow>)}</TableBody></Table>}
  </CardContent></Card>;
}

export default function KycRetentionSettingsPage() {
  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold">KYC retention settings</h1><p className="mt-1 text-sm text-muted-foreground">Set a confirmed retention period, review upcoming expiry, and control purge runs.</p></div>
    <RetentionPolicyForm />
    <LegalHoldPolicy />
    <PurgePreview />
    <ExpiringKycQueue />
  </div>;
}
