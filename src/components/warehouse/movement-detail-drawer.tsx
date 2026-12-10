import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { RotateCcw } from "lucide-react";
import type { StockMovement } from "@/lib/axios/warehouse-API";
import { useGetStockMovement } from "@/lib/react-query/warehouse-query";
import { fmtDate, fmtNumber, movementTypeTone, nodeLabel, productLabel, productSku } from "./warehouse-helpers";

type MovementDetailDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movementId?: string;
  movement?: StockMovement | null;
  onReverse?: (movement: StockMovement) => void;
};

const value = (input: unknown) => {
  if (input == null || input === "") return "—";
  if (typeof input === "object") return JSON.stringify(input);
  return String(input);
};

export function MovementDetailDrawer({ open, onOpenChange, movementId, movement: initial, onReverse }: MovementDetailDrawerProps) {
  const { data, isLoading } = useGetStockMovement(open ? movementId : undefined);
  const payload = (data as any)?.data?.data ?? (data as any)?.data ?? data;
  const movement: StockMovement | null = payload?.movement ?? payload ?? initial ?? null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            Movement detail
            {movement?.type && (
              <Badge variant="outline" className={movementTypeTone(movement.type)}>
                {movement.type}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription className="font-mono text-xs">{movement?._id || movementId}</SheetDescription>
        </SheetHeader>

        {isLoading && !movement ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : !movement ? (
          <p className="mt-8 text-sm text-muted-foreground">No movement found.</p>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Date</p>
                <p>{fmtDate(movement.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Quantity</p>
                <p>{fmtNumber(movement.quantity)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">From</p>
                <p>{nodeLabel(movement.from)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">To</p>
                <p>{nodeLabel(movement.to)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Product</p>
                <p>{productLabel(movement.product)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">SKU</p>
                <p className="font-mono">{productSku(movement.product)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Unit cost</p>
                <p>{value(movement.unitCost)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Status</p>
                <p>{value(movement.status || "POSTED")}</p>
              </div>
            </div>

            <Separator />

            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">Reason</p>
              <p className="text-sm">{movement.reason || "—"}</p>
            </div>

            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">Reference</p>
              <pre className="overflow-x-auto rounded-md bg-muted/50 p-2 text-xs">
                {JSON.stringify(movement.reference ?? {}, null, 2)}
              </pre>
            </div>

            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">RFID codes ({movement.rfidCodes?.length ?? 0})</p>
              {movement.rfidCodes?.length ? (
                <div className="flex flex-wrap gap-1">
                  {movement.rfidCodes.map((code) => (
                    <Badge key={code} variant="secondary" className="font-mono text-xs">
                      {code}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No RFID codes on this movement.</p>
              )}
            </div>

            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">Pouches ({movement.pouches?.length ?? 0})</p>
              <pre className="overflow-x-auto rounded-md bg-muted/50 p-2 text-xs">
                {JSON.stringify(movement.pouches ?? [], null, 2)}
              </pre>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Performed by</p>
                <p className="text-sm">{value(movement.performedBy)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Approval</p>
                <p className="text-sm">{value(movement.approvalId)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Weight capture</p>
                <p className="text-sm">{value(movement.weightCaptureId)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Reverses</p>
                <p className="text-sm">{value(movement.reverses)}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 rounded-md border p-3 text-xs text-muted-foreground">
              <span>prev: {movement.hashPrev || "—"}</span>
              <span>hash: {movement.hash || "—"}</span>
            </div>

            {onReverse && movement.type !== "INITIAL_PLACEMENT" && !movement.reverses && (
              <Button variant="destructive" className="w-full" onClick={() => onReverse(movement)}>
                <RotateCcw className="mr-2 h-4 w-4" /> Reverse movement
              </Button>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default MovementDetailDrawer;
