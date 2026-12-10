import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { History, PackagePlus, ShoppingCart } from "lucide-react";
import type { StockMovement } from "@/lib/axios/warehouse-API";
import { useGetInventoryNodes, useGetStockMovements } from "@/lib/react-query/warehouse-query";
import { asNodeList, nodeLabel } from "@/components/warehouse/warehouse-helpers";
import { MovementTable } from "@/components/warehouse/movement-table";
import { MovementDetailDrawer } from "@/components/warehouse/movement-detail-drawer";
import { ReversalDialog } from "@/components/warehouse/reversal-dialog";
import { ReceiptDialog } from "@/components/warehouse/receipt-dialog";
import { SaleDialog } from "@/components/warehouse/sale-dialog";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const MOVEMENT_TYPES = [
  "RECEIPT",
  "INITIAL_PLACEMENT",
  "TRANSFER",
  "SALE",
  "RETURN",
  "ADJUSTMENT",
  "GATE_PASS_OUT",
  "GATE_PASS_IN",
  "AUDIT_CORRECTION",
];

const WarehouseMovementsPage = () => {
  const [type, setType] = useState("");
  const [box, setBox] = useState("");
  const [product, setProduct] = useState("");
  const [channel, setChannel] = useState("");
  const [reference, setReference] = useState("");
  const [employee, setEmployee] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  const [reverseMovement, setReverseMovement] = useState<StockMovement | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [saleOpen, setSaleOpen] = useState(false);

  const { data: nodesRaw } = useGetInventoryNodes({ includeInactive: false });
  const nodes = useMemo(() => asNodeList(nodesRaw), [nodesRaw]);
  const boxes = nodes.filter((node) => node.holdsStock || node.type === "BOX" || node.type === "SHOP" || node.type === "COUNTER");
  const channels = nodes.filter((node) => node.role === "CHANNEL");

  const filters = useMemo(
    () => ({
      ...(type ? { type } : {}),
      ...(box ? { node: box } : {}),
      ...(product ? { product } : {}),
      ...(channel ? { channel } : {}),
      ...(reference ? { billNo: reference } : {}),
      ...(employee ? { employee } : {}),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      limit: 100,
    }),
    [type, box, product, channel, reference, employee, startDate, endDate]
  );

  const { data, isLoading, refetch, isRefetching } = useGetStockMovements(filters);
  const movements = useMemo(() => {
    const payload = (data as any)?.data?.data ?? (data as any)?.data ?? data;
    if (Array.isArray(payload)) return payload;
    return payload?.items ?? payload?.movements ?? [];
  }, [data]) as StockMovement[];

  const reset = () => {
    setType("");
    setBox("");
    setProduct("");
    setChannel("");
    setReference("");
    setEmployee("");
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold">
            <History className="h-7 w-7" /> Movements
          </h1>
          <p className="mt-1 text-muted-foreground">
            Append-only stock ledger. Mistakes are reversed with an opposite, linked movement.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setReceiptOpen(true)}>
            <PackagePlus className="mr-2 h-4 w-4" /> Receipt
          </Button>
          <Button onClick={() => setSaleOpen(true)}>
            <ShoppingCart className="mr-2 h-4 w-4" /> Sale
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
          <CardDescription>Date range, type, box, product, channel, bill/order and employee.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          <select className={selectClass} value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All movement types</option>
            {MOVEMENT_TYPES.map((movementType) => (
              <option key={movementType} value={movementType}>
                {movementType}
              </option>
            ))}
          </select>
          <select className={selectClass} value={box} onChange={(event) => setBox(event.target.value)}>
            <option value="">All boxes / nodes</option>
            {boxes.map((node) => (
              <option key={node._id} value={node._id}>
                {nodeLabel(node)}
              </option>
            ))}
          </select>
          <Input placeholder="Product ID / SKU" value={product} onChange={(event) => setProduct(event.target.value)} />
          <select className={selectClass} value={channel} onChange={(event) => setChannel(event.target.value)}>
            <option value="">All channels</option>
            {channels.map((node) => (
              <option key={node._id} value={node._id}>
                {nodeLabel(node)}
              </option>
            ))}
          </select>
          <Input placeholder="Bill / order no." value={reference} onChange={(event) => setReference(event.target.value)} />
          <div className="flex gap-2">
            <Input placeholder="Employee" value={employee} onChange={(event) => setEmployee(event.target.value)} />
            <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
              {isRefetching ? "…" : "Apply"}
            </Button>
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <MovementTable
        movements={movements}
        loading={isLoading}
        onSelect={(movement) => setSelectedMovement(movement)}
      />

      <MovementDetailDrawer
        open={Boolean(selectedMovement)}
        onOpenChange={(open) => {
          if (!open) setSelectedMovement(null);
        }}
        movement={selectedMovement ?? undefined}
        onReverse={(movement) => {
          setSelectedMovement(null);
          setReverseMovement(movement);
        }}
      />
      <ReversalDialog
        open={Boolean(reverseMovement)}
        onOpenChange={(open) => {
          if (!open) setReverseMovement(null);
        }}
        movement={reverseMovement}
      />
      <ReceiptDialog open={receiptOpen} onOpenChange={setReceiptOpen} />
      <SaleDialog open={saleOpen} onOpenChange={setSaleOpen} />
    </div>
  );
};

export default WarehouseMovementsPage;
