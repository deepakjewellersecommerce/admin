import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye } from "lucide-react";
import type { StockMovement } from "@/lib/axios/warehouse-API";
import { fmtDate, fmtNumber, fmtWeight, movementTypeTone, nodeLabel, productLabel, productSku } from "./warehouse-helpers";

type MovementTableProps = {
  movements: StockMovement[];
  loading?: boolean;
  onSelect?: (movement: StockMovement) => void;
};

const referenceLabel = (movement: StockMovement) => {
  const reference = movement.reference;
  if (!reference) return "—";
  return reference.billNo || reference.orderNo || reference.number || reference.id || reference.kind || "—";
};

const performedByLabel = (movement: StockMovement) => {
  if (!movement.performedBy) return "—";
  if (typeof movement.performedBy === "string") return movement.performedBy;
  return movement.performedBy.name || movement.performedBy.email || movement.performedBy._id;
};

export function MovementTable({ movements, loading = false, onSelect }: MovementTableProps) {
  if (loading) {
    return (
      <div className="space-y-2 rounded-lg border p-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (movements.length === 0) {
    return (
      <div className="rounded-lg border py-14 text-center">
        <p className="font-medium">No movements found</p>
        <p className="mt-1 text-sm text-muted-foreground">Adjust the filters or post a receipt/sale.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>From → To</TableHead>
            <TableHead>Product / SKU</TableHead>
            <TableHead className="text-right">Qty</TableHead>
            <TableHead className="text-right">Weight</TableHead>
            <TableHead>Reference</TableHead>
            <TableHead>Performed by</TableHead>
            <TableHead>Approval</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Detail</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {movements.map((movement) => {
            const weight = (movement as any).totalNetWeight ?? (movement as any).netWeight;
            return (
              <TableRow key={movement._id} className={onSelect ? "cursor-pointer hover:bg-muted/50" : undefined} onClick={() => onSelect?.(movement)}>
                <TableCell className="whitespace-nowrap text-sm">{fmtDate(movement.createdAt)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={movementTypeTone(movement.type)}>
                    {movement.type}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {nodeLabel(movement.from)} → {nodeLabel(movement.to)}
                </TableCell>
                <TableCell>
                  <div className="font-medium">{productLabel(movement.product)}</div>
                  <div className="font-mono text-xs text-muted-foreground">{productSku(movement.product)}</div>
                </TableCell>
                <TableCell className="text-right">{fmtNumber(movement.quantity)}</TableCell>
                <TableCell className="text-right">{fmtWeight(weight)}</TableCell>
                <TableCell className="text-sm">{referenceLabel(movement)}</TableCell>
                <TableCell className="text-sm">{performedByLabel(movement)}</TableCell>
                <TableCell className="text-sm">
                  {movement.approvalId
                    ? typeof movement.approvalId === "string"
                      ? "Required"
                      : movement.approvalId.status || "Required"
                    : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={movement.reverses ? "destructive" : movement.reversedBy ? "secondary" : "outline"}>
                    {movement.reverses ? "REVERSAL" : movement.reversedBy ? "REVERSED" : movement.status || "POSTED"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect?.(movement);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default MovementTable;
