import { Link } from "react-router-dom";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { SealBadge } from "./seal-badge";
import { OccupancyBar } from "./occupancy-bar";
import { boxCode, fmtShortDate, fmtWeight, getOccupancy, nodeLabel, parentIdOf } from "./warehouse-helpers";

type BoxTableProps = {
  boxes: InventoryNode[];
  nodesById?: Record<string, InventoryNode>;
  loading?: boolean;
  onEdit?: (box: InventoryNode) => void;
};

const categoryName = (box: InventoryNode) =>
  typeof box.categoryId === "object" ? box.categoryId?.name : box.categoryId || "—";

export function BoxTable({ boxes, nodesById = {}, loading = false, onEdit }: BoxTableProps) {
  if (loading) {
    return (
      <div className="space-y-2 rounded-lg border p-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (boxes.length === 0) {
    return (
      <div className="rounded-lg border py-14 text-center">
        <p className="font-medium">No boxes found</p>
        <p className="mt-1 text-sm text-muted-foreground">Create a box or adjust the filters.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Box</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Zone</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Audit</TableHead>
            <TableHead>Occupancy</TableHead>
            <TableHead>Weight</TableHead>
            <TableHead>Last audit</TableHead>
            <TableHead>Last movement</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {boxes.map((box) => {
            const occupancy = getOccupancy(box);
            const zone = nodesById[parentIdOf(box)];
            return (
              <TableRow key={box._id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link className="font-mono text-sm font-semibold text-primary hover:underline" to={`/dashboard/warehouse/boxes/${box._id}`}>
                      {boxCode(box)}
                    </Link>
                    {occupancy.percent >= 95 && (
                      <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                        <AlertTriangle className="mr-1 h-3 w-3" /> Full
                      </Badge>
                    )}
                    {box.boxKind === "BULK" && <Badge variant="secondary">BULK</Badge>}
                  </div>
                </TableCell>
                <TableCell>{box.name || "—"}</TableCell>
                <TableCell>{zone ? nodeLabel(zone) : "—"}</TableCell>
                <TableCell>{categoryName(box)}</TableCell>
                <TableCell>
                  <SealBadge node={box} />
                </TableCell>
                <TableCell className="min-w-[150px]">
                  <OccupancyBar node={box} compact />
                </TableCell>
                <TableCell>{fmtWeight(occupancy.usedWeightGrams)}</TableCell>
                <TableCell>{fmtShortDate(box.lastAuditAt)}</TableCell>
                <TableCell>{fmtShortDate(box.lastMovementAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {onEdit && (
                      <Button size="sm" variant="ghost" onClick={() => onEdit(box)}>
                        Edit
                      </Button>
                    )}
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/dashboard/warehouse/boxes/${box._id}`}>
                        View <ArrowRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default BoxTable;
