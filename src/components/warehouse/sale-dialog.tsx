import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSale, useGetInventoryNodes } from "@/lib/react-query/warehouse-query";
import { asNodeList } from "./warehouse-helpers";

const inputClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

type SaleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultFrom?: string;
};

export function SaleDialog({ open, onOpenChange, defaultFrom }: SaleDialogProps) {
  const [from, setFrom] = useState(defaultFrom ?? "");
  const [to, setTo] = useState("");
  const [product, setProduct] = useState("");
  const [variant, setVariant] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rfidCodes, setRfidCodes] = useState("");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("Counter sale");
  const createSale = useCreateSale();

  const { data: nodesRaw } = useGetInventoryNodes({ includeInactive: false });
  const nodes = useMemo(() => asNodeList(nodesRaw), [nodesRaw]);
  const stockNodes = nodes.filter((node) => node.holdsStock || node.type === "BOX" || node.type === "SHOP" || node.type === "COUNTER");
  const channels = nodes.filter((node) => node.role === "CHANNEL");

  useEffect(() => {
    if (!open) return;
    setFrom(defaultFrom ?? "");
    setTo("");
    setProduct("");
    setVariant("");
    setQuantity("1");
    setRfidCodes("");
    setReference("");
    setReason("Counter sale");
  }, [open, defaultFrom]);

  const submit = () => {
    const codes = rfidCodes
      .split(/[\s,]+/)
      .map((code) => code.trim())
      .filter(Boolean);
    createSale.mutate(
      {
        from,
        to: to || null,
        product,
        variant: variant || undefined,
        quantity: Number(quantity) || 1,
        rfidCodes: codes.length ? codes : undefined,
        reference: reference ? { kind: "SALE", number: reference } : undefined,
        reason,
      },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Counter sale</DialogTitle>
          <DialogDescription>Sales do not require dual approval. The movement is posted immediately.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sale-from">From box *</Label>
              <select id="sale-from" className={inputClass} value={from} onChange={(event) => setFrom(event.target.value)}>
                <option value="">Select box</option>
                {stockNodes.map((node) => (
                  <option key={node._id} value={node._id}>
                    {node.code ? `${node.code} · ` : ""}
                    {node.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="sale-to">Channel</Label>
              <select id="sale-to" className={inputClass} value={to} onChange={(event) => setTo(event.target.value)}>
                <option value="">Customer / direct</option>
                {channels.map((node) => (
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
              <Label htmlFor="sale-product">Product ID *</Label>
              <Input id="sale-product" value={product} onChange={(event) => setProduct(event.target.value)} placeholder="Product _id" />
            </div>
            <div>
              <Label htmlFor="sale-variant">Variant ID</Label>
              <Input id="sale-variant" value={variant} onChange={(event) => setVariant(event.target.value)} placeholder="Optional" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sale-qty">Quantity *</Label>
              <Input id="sale-qty" type="number" min={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="sale-ref">Bill / order no.</Label>
              <Input id="sale-ref" value={reference} onChange={(event) => setReference(event.target.value)} />
            </div>
          </div>

          <div>
            <Label htmlFor="sale-rfid">RFID codes</Label>
            <Textarea
              id="sale-rfid"
              rows={2}
              value={rfidCodes}
              onChange={(event) => setRfidCodes(event.target.value)}
              placeholder="One per line or comma separated (must equal quantity)"
            />
          </div>

          <div>
            <Label htmlFor="sale-reason">Reason</Label>
            <Input id="sale-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={createSale.isPending || !from || !product}>
            Post sale
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SaleDialog;
