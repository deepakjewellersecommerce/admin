import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StockMovement } from "@/lib/axios/warehouse-API";
import { useReverseSale } from "@/lib/react-query/warehouse-query";

type ReversalDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movement?: StockMovement | null;
};

export function ReversalDialog({ open, onOpenChange, movement }: ReversalDialogProps) {
  const [reason, setReason] = useState("");
  const [quantity, setQuantity] = useState("");
  const reverseSale = useReverseSale();

  useEffect(() => {
    if (!open) return;
    setReason("");
    setQuantity(movement?.quantity != null ? String(movement.quantity) : "");
  }, [open, movement]);

  const submit = () => {
    if (!movement?._id) return;
    reverseSale.mutate(
      {
        id: movement._id,
        reason: reason.trim(),
        quantity: quantity ? Number(quantity) : undefined,
      },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reverse movement</DialogTitle>
          <DialogDescription>
            Movements are immutable. Reversal posts an opposite, linked movement and keeps the original ledger entry.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/40 p-3 text-sm">
            <p className="font-mono text-xs text-muted-foreground">{movement?._id}</p>
            <p className="mt-1 font-medium">
              {movement?.type} · qty {movement?.quantity}
            </p>
          </div>

          <div>
            <Label htmlFor="reversal-quantity">Quantity</Label>
            <Input
              id="reversal-quantity"
              type="number"
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="reversal-reason">Reason *</Label>
            <Textarea
              id="reversal-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Customer return, counting correction…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} disabled={reverseSale.isPending || !reason.trim() || !movement}>
            Post reversal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ReversalDialog;
