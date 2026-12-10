import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";
import type { PricingImpactResult } from "@/lib/axios/pricing-configurator-API";

type ImpactPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  impact?: PricingImpactResult | null;
  isLoading?: boolean;
  isSaving?: boolean;
  onConfirm: () => void;
};

export function ImpactPreviewDialog({
  open,
  onOpenChange,
  impact,
  isLoading,
  isSaving,
  onConfirm,
}: ImpactPreviewDialogProps) {
  const count = impact?.affectedProductsCount ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Save pricing configuration?
          </DialogTitle>
          <DialogDescription>
            {isLoading
              ? "Calculating which products are affected..."
              : `This will recalculate ${Number(count).toLocaleString(
                  "en-IN"
                )} product${count === 1 ? "" : "s"}. Continue?`}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2 py-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
        ) : (
          <div className="space-y-3 py-2 text-sm">
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-muted-foreground">Affected products</span>
              <Badge variant={count > 0 ? "default" : "outline"}>
                {Number(count).toLocaleString("en-IN")}
              </Badge>
            </div>
            {impact?.unchangedProductsCount != null && (
              <div className="flex items-center justify-between rounded-md border p-3">
                <span className="text-muted-foreground">Expected to stay unchanged</span>
                <Badge variant="outline">
                  {Number(impact.unchangedProductsCount).toLocaleString("en-IN")}
                </Badge>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Prices are recalculated when the configuration is saved. Frozen components are
              preserved.
            </p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={isLoading || isSaving}>
            {isSaving ? "Saving..." : "Save configuration"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ImpactPreviewDialog;
