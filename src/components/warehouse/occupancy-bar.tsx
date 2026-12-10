import { getOccupancy, fmtNumber, fmtWeight } from "./warehouse-helpers";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { cn } from "@/lib/utils";

type OccupancyBarProps = {
  node?: InventoryNode | null;
  compact?: boolean;
  className?: string;
};

export function OccupancyBar({ node, compact = false, className }: OccupancyBarProps) {
  const { usedSlots, maxSlots, usedWeightGrams, maxWeightGrams, percent } = getOccupancy(node);
  const tone =
    percent >= 95 ? "bg-red-500" : percent >= 80 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {fmtNumber(usedSlots)} / {maxSlots > 0 ? fmtNumber(maxSlots) : "∞"} slots
        </span>
        {!compact && <span>{fmtWeight(usedWeightGrams)}</span>}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", tone)}
          style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{percent}% full</span>
        {maxWeightGrams > 0 && <span>max {fmtWeight(maxWeightGrams)}</span>}
      </div>
    </div>
  );
}

export default OccupancyBar;
