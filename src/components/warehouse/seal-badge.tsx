import { Badge } from "@/components/ui/badge";
import { Lock, Unlock, ShieldCheck } from "lucide-react";
import type { AuditState, InventoryNode } from "@/lib/axios/warehouse-API";
import { cn } from "@/lib/utils";

type SealBadgeProps = {
  auditState?: AuditState | string;
  node?: InventoryNode | null;
  className?: string;
};

export function SealBadge({ auditState, node, className }: SealBadgeProps) {
  const state = auditState ?? node?.auditState ?? "OPEN";
  const sealId = node?.seal?.sealId;
  const lockReason = node?.lock?.reason;

  if (state === "SEALED") {
    return (
      <Badge
        className={cn("border-emerald-200 bg-emerald-50 text-emerald-700 gap-1", className)}
        title={sealId ? `Seal ${sealId}` : "Box sealed"}
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        SEALED{sealId ? ` · ${sealId}` : ""}
      </Badge>
    );
  }

  if (state === "LOCKED") {
    return (
      <Badge
        className={cn("border-red-200 bg-red-50 text-red-700 gap-1", className)}
        title={lockReason || "Locked pending audit resolution"}
      >
        <Lock className="h-3.5 w-3.5" />
        LOCKED{lockReason ? ` · ${lockReason}` : ""}
      </Badge>
    );
  }

  return (
    <Badge className={cn("border-amber-200 bg-amber-50 text-amber-700 gap-1", className)}>
      <Unlock className="h-3.5 w-3.5" />
      OPEN
    </Badge>
  );
}

export default SealBadge;
