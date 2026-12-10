import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { History } from "lucide-react";
import type { HotSwapEvent } from "@/lib/axios/pricing-configurator-API";

type HotSwapEventTableProps = {
  events: HotSwapEvent[];
  isLoading?: boolean;
};

const humanAction = (value?: string) => (value ?? "—").replace(/_/g, " ").toLowerCase();

export function HotSwapEventTable({ events, isLoading }: HotSwapEventTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          Hot-swap event log
        </CardTitle>
        <CardDescription>
          Every swap records the original tag, sibling tag, weight delta, action, order, and
          approver.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Original tag</TableHead>
                  <TableHead>Sibling tag</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead className="text-right">Delta</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead className="text-right">Refund</TableHead>
                  <TableHead>Approver</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                      No hot-swap events recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  events.map((event) => (
                    <TableRow key={event._id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {event.createdAt
                          ? new Date(event.createdAt).toLocaleString()
                          : "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {event.originalTag ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {event.siblingTag ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        {event.orderNumber ?? event.orderId ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {event.deltaMg != null ? `${event.deltaMg} mg` : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{humanAction(event.action)}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {event.refundAmount != null
                          ? `₹${Number(event.refundAmount).toLocaleString("en-IN", {
                              maximumFractionDigits: 2,
                              minimumFractionDigits: 2,
                            })}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-xs">
                        {event.approverName ?? event.approverId ?? "—"}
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

export default HotSwapEventTable;
