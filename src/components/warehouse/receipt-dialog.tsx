import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateReceipt, useGetInventoryNodes } from "@/lib/react-query/warehouse-query";
import { asNodeList } from "./warehouse-helpers";

const inputClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

type ReceiptDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTo?: string;
};

export function ReceiptDialog({ open, onOpenChange, defaultTo }: ReceiptDialogProps) {
  const [to, setTo] = useState(defaultTo ?? "");
  const [from, setFrom] = useState("");
  const [product, setProduct] = useState("");
  const [variant, setVariant] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rfidCodes, setRfidCodes] = useState("");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("Vendor receipt");
  const createReceipt = useCreateReceipt();

  const { data: nodesRaw } = useGetInventoryNodes({ includeInactive: false });
  const nodes = useMemo(() => asNodeList(nodesRaw), [nodesRaw]);
  const stockNodes = nodes.filter((node) => node.holdsStock || node.type === "BOX" || node.type === "SHOP" || node.type === "COUNTER");
  const sources = nodes.filter((node) => node.role === "SOURCE" || node.type === "VENDOR" || node.type === "PRODUCTION");

  useEffect(() => {
    if (!open) return;
    setTo(defaultTo ?? "");
    setFrom("");
    setProduct("");
    setVariant("");
    setQuantity("1");
    setRfidCodes("");
    setReference("");
    setReason("Vendor receipt");
  }, [open, defaultTo]);

  const submit = () => {
    const codes = rfidCodes
      .split(/[\s,]+/)
      .map((code) => code.trim())
      .filter(Boolean);
    createReceipt.mutate(
      {
        from: from || null,
        to,
        product,
        variant: variant || undefined,
        quantity: Number(quantity) || 1,
        rfidCodes: codes.length ? codes : undefined,
        reference: reference ? { kind: "RECEIPT", number: reference } : undefined,
        reason,
      },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Receive stock</DialogTitle>
          <DialogDescription>Post a RECEIPT movement from a source into a stock-holding box.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="receipt-from">From source</Label>
              <select id="receipt-from" className={inputClass} value={from} onChange={(event) => setFrom(event.target.value)}>
                <option value="">External / system</option>
                {sources.map((node) => (
                  <option key={node._id} value={node._id}>
                    {node.code ? `${node.code} · ` : ""}
                    {node.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="receipt-to">Into box *</Label>
              <select id="receipt-to" className={inputClass} value={to} onChange={(event) => setTo(event.target.value)}>
                <option value="">Select box</option>
                {stockNodes.map((node) => (
                  <option key={node._id} value={node._id}>
                    {node.code ? `${node.code} · ` : ""}
                    {node.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="receipt-product">Product ID *</Label>
              <Input id="receipt-product" value={product} onChange={(event) => setProduct(event.target.value)} placeholder="Product _id" />
            </div>
            <div>
              <Label htmlFor="receipt-variant">Variant ID</Label>
              <Input id="receipt-variant" value={variant} onChange={(event) => setVariant(event.target.value)} placeholder="Optional" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="receipt-qty">Quantity *</Label>
              <Input id="receipt-qty" type="number" min={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="receipt-ref">Reference</Label>
              <Input id="receipt-ref" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Vendor bill no." />
            </div>
          </div>

          <div>
            <Label htmlFor="receipt-rfid">RFID codes</Label>
            <Textarea
              id="receipt-rfid"
              rows={2}
              value={rfidCodes}
              onChange={(event) => setRfidCodes(event.target.value)}
              placeholder="One per line or comma separated (must equal quantity)"
            />
          </div>

          <div>
            <Label htmlFor="receipt-reason">Reason</Label>
            <Input id="receipt-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={createReceipt.isPending || !to || !product}>
            Post receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ReceiptDialog;
