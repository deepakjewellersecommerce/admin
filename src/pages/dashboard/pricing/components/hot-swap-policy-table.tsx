import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit, Power, ShieldCheck } from "lucide-react";
import type { HotSwapPolicy } from "@/lib/axios/pricing-configurator-API";

type HotSwapPolicyTableProps = {
  policies: HotSwapPolicy[];
  isLoading?: boolean;
  isDeleting?: boolean;
  onEdit: (policy: HotSwapPolicy) => void;
  onDeactivate: (policy: HotSwapPolicy) => void;
};

const actionLabel = (value?: string) =>
  (value ?? "—").replace(/_/g, " ").toLowerCase();

export function HotSwapPolicyTable({
  policies,
  isLoading,
  isDeleting,
  onEdit,
  onDeactivate,
}: HotSwapPolicyTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Hot-swap policies
        </CardTitle>
        <CardDescription>
          The most specific active policy wins: product → category → item → global.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scope</TableHead>
                  <TableHead>Tolerance %</TableHead>
                  <TableHead>Tolerance mg</TableHead>
                  <TableHead>Heavier</TableHead>
                  <TableHead>Lighter</TableHead>
                  <TableHead>Refund</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {policies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                      No hot-swap policies yet. Create a global policy to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  policies.map((policy) => (
                    <TableRow key={policy._id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="outline" className="w-fit">
                            {policy.scope}
                          </Badge>
                          <span className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {policy.targetLabel ?? policy.scopeId ?? "All scopes"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">
                        {Number(policy.tolerancePercent ?? 0).toFixed(2)}%
                      </TableCell>
                      <TableCell className="font-mono">
                        {Number(policy.toleranceMg ?? 0).toLocaleString("en-IN")} mg
                      </TableCell>
                      <TableCell>{actionLabel(policy.heavierAction)}</TableCell>
                      <TableCell>{actionLabel(policy.lighterAction)}</TableCell>
                      <TableCell>
                        {actionLabel(policy.refundMode)}
                        {policy.maxRefundAmount != null && (
                          <p className="text-xs text-muted-foreground">
                            max ₹{Number(policy.maxRefundAmount).toLocaleString("en-IN")}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={policy.isActive ? "default" : "secondary"}>
                          {policy.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEdit(policy)}
                          >
                            <Edit className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => onDeactivate(policy)}
                            disabled={isDeleting || !policy.isActive}
                          >
                            <Power className="mr-1 h-4 w-4" />
                            Deactivate
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default HotSwapPolicyTable;
