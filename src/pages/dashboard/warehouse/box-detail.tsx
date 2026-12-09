import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Box,
  Edit2,
  Lock,
  PackagePlus,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import type { StockMovement } from "@/lib/axios/warehouse-API";
import {
  useGetBoxContents,
  useGetInventoryNode,
  useGetStockMovements,
  useOpenBox,
  useResealBox,
} from "@/lib/react-query/warehouse-query";
import {
  asBalances,
  asMovements,
  boxTitle,
  fmtDate,
  fmtNumber,
  fmtWeight,
  getOccupancy,
  nodeLabel,
  parentIdOf,
  pathOf,
  productLabel,
  productSku,
} from "@/components/warehouse/warehouse-helpers";
import { SealBadge } from "@/components/warehouse/seal-badge";
import { OccupancyBar } from "@/components/warehouse/occupancy-bar";
import { BoxLabel } from "@/components/warehouse/box-label";
import { MovementTable } from "@/components/warehouse/movement-table";
import { MovementDetailDrawer } from "@/components/warehouse/movement-detail-drawer";
import { ReversalDialog } from "@/components/warehouse/reversal-dialog";
import { ReceiptDialog } from "@/components/warehouse/receipt-dialog";
import { SaleDialog } from "@/components/warehouse/sale-dialog";
import { NodeFormDialog } from "@/components/warehouse/node-form-dialog";

const BoxDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { data: nodeRaw, isLoading: nodeLoading } = useGetInventoryNode(id);
  const { data: contentsRaw, isLoading: contentsLoading } = useGetBoxContents(id, { limit: 100, includeTags: true });
  const { data: movementsRaw, isLoading: movementsLoading } = useGetStockMovements({ node: id, limit: 100 }, Boolean(id));
  const openBox = useOpenBox();
  const resealBox = useResealBox();

  const [openDialog, setOpenDialog] = useState(false);
  const [resealDialog, setResealDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [receiptDialog, setReceiptDialog] = useState(false);
  const [saleDialog, setSaleDialog] = useState(false);
  const [reason, setReason] = useState("");
  const [sealId, setSealId] = useState("");
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  const [reverseMovement, setReverseMovement] = useState<StockMovement | null>(null);

  const node = useMemo(() => {
    const payload = (nodeRaw as any)?.data?.data ?? (nodeRaw as any)?.data ?? nodeRaw;
    return payload?.node ?? payload ?? null;
  }, [nodeRaw]);
  const balances = useMemo(() => asBalances(contentsRaw), [contentsRaw]);
  const movements = useMemo(() => asMovements(movementsRaw), [movementsRaw]);
  const occupancy = getOccupancy(node);
  const isLocked = (node?.auditState ?? "OPEN") === "LOCKED";

  const tags = useMemo(() => {
    const payload = (contentsRaw as any)?.data?.data ?? (contentsRaw as any)?.data ?? contentsRaw;
    return payload?.tags ?? payload?.rfidTags ?? [];
  }, [contentsRaw]);

  const submitOpen = () => {
    if (!id) return;
    openBox.mutate({ id, reason, sealId: sealId || undefined }, { onSuccess: () => setOpenDialog(false) });
  };

  const submitReseal = () => {
    if (!id) return;
    resealBox.mutate({ id, sealId: sealId || undefined, reason }, { onSuccess: () => setResealDialog(false) });
  };

  if (nodeLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!node) {
    return (
      <div className="py-20 text-center">
        <Box className="mx-auto h-12 w-12 text-muted-foreground" />
        <p className="mt-3 font-medium">Box not found</p>
        <Button className="mt-4" variant="outline" asChild>
          <Link to="/dashboard/warehouse/boxes">Back to boxes</Link>
        </Button>
      </div>
    );
  }

  const code = boxTitle(node);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" asChild>
          <Link to="/dashboard/warehouse/boxes">
            <ArrowLeft className="mr-2 h-4 w-4" /> Boxes
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" /> Print label
          </Button>
          <Button variant="outline" onClick={() => setEditDialog(true)}>
            <Edit2 className="mr-2 h-4 w-4" /> Edit
          </Button>
          {isLocked ? (
            <Button variant="destructive" disabled>
              <Lock className="mr-2 h-4 w-4" /> Resolve audit required
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setReceiptDialog(true)}>
                <PackagePlus className="mr-2 h-4 w-4" /> Receive
              </Button>
              <Button variant="outline" onClick={() => setSaleDialog(true)}>
                <ShoppingCart className="mr-2 h-4 w-4" /> Sell
              </Button>
              {node.auditState === "SEALED" ? (
                <Button onClick={() => setOpenDialog(true)}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Open box
                </Button>
              ) : (
                <Button onClick={() => setResealDialog(true)}>
                  <ShieldCheck className="mr-2 h-4 w-4" /> Re-seal
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-6 p-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-4xl font-bold tracking-tight">{code}</h1>
              <SealBadge node={node} className="text-sm" />
              {node.boxKind && <Badge variant="secondary">{node.boxKind}</Badge>}
              {node.metalScope && <Badge>{node.metalScope}</Badge>}
              {node.sellableOnline && <Badge variant="outline">Online sellable</Badge>}
            </div>
            <div>
              <p className="text-lg font-medium">{node.name}</p>
              <p className="text-sm text-muted-foreground">{pathOf(node)}</p>
            </div>

            {isLocked && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                LOCKED: {node.lock?.reason || "Audit discrepancy. All movement actions are disabled until resolved."}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Pieces</p>
                <p className="mt-1 text-xl font-bold">{fmtNumber(occupancy.usedSlots)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Net weight</p>
                <p className="mt-1 text-xl font-bold">{fmtWeight(occupancy.usedWeightGrams)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Balances</p>
                <p className="mt-1 text-xl font-bold">{fmtNumber(balances.length)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Movements</p>
                <p className="mt-1 text-xl font-bold">{fmtNumber(movements.length)}</p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Occupancy</p>
              <OccupancyBar node={node} />
            </div>
          </div>

          <div className="space-y-3">
            <BoxLabel code={code} />
            <div className="rounded-md border p-3 text-sm">
              <p className="font-medium">Seal & audit</p>
              <p className="mt-1 text-muted-foreground">Seal ID: {node.seal?.sealId || "—"}</p>
              <p className="text-muted-foreground">Sealed at: {fmtDate(node.seal?.sealedAt)}</p>
              <p className="text-muted-foreground">Last verified: {fmtDate(node.seal?.lastVerifiedAt)}</p>
              <p className="text-muted-foreground">Last audit: {fmtDate(node.lastAuditAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="contents">
        <TabsList>
          <TabsTrigger value="contents">Contents</TabsTrigger>
          <TabsTrigger value="movements">Movements</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="contents" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Box contents</CardTitle>
              <CardDescription>Stock balances and active RFID tags located in this box.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {contentsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : balances.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">This box is empty.</p>
              ) : (
                <div className="overflow-hidden rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left">
                      <tr>
                        <th className="p-2">Product</th>
                        <th className="p-2">SKU</th>
                        <th className="p-2 text-right">Qty</th>
                        <th className="p-2 text-right">Reserved</th>
                        <th className="p-2 text-right">Net weight</th>
                        <th className="p-2 text-right">Gross weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {balances.map((balance) => (
                        <tr key={balance._id} className="border-t">
                          <td className="p-2">{productLabel(balance.product)}</td>
                          <td className="p-2 font-mono text-xs">{productSku(balance.product)}</td>
                          <td className="p-2 text-right">{fmtNumber(balance.quantity)}</td>
                          <td className="p-2 text-right">{fmtNumber(balance.reserved)}</td>
                          <td className="p-2 text-right">{fmtWeight(balance.totalNetWeight)}</td>
                          <td className="p-2 text-right">{fmtWeight(balance.totalGrossWeight)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-medium">Active tags ({tags.length})</p>
                {tags.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No tags returned for this box.</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {tags.map((tag: any) => (
                      <Badge key={tag._id || tag.rfidCode} variant="secondary" className="font-mono text-xs">
                        {tag.rfidCode}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Box movements</CardTitle>
              <CardDescription>Full ledger for this box.</CardDescription>
            </CardHeader>
            <CardContent>
              <MovementTable
                movements={movements}
                loading={movementsLoading}
                onSelect={(movement) => setSelectedMovement(movement)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Box settings</CardTitle>
              <CardDescription>Capacity, position and category constraints.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1 text-sm">
                <p className="font-medium">Capacity</p>
                <p className="text-muted-foreground">Max slots: {node.capacity?.maxSlots ?? "—"}</p>
                <p className="text-muted-foreground">Max weight: {fmtWeight(node.capacity?.maxWeightGrams)}</p>
                <p className="text-muted-foreground">Slotting: {node.capacity?.slottingPolicy || "—"}</p>
                <p className="text-muted-foreground">Box kind: {node.boxKind || "—"}</p>
                <p className="text-muted-foreground">Metal scope: {node.metalScope || "—"}</p>
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-medium">Position</p>
                <p className="text-muted-foreground">Aisle: {node.position?.aisle || "—"}</p>
                <p className="text-muted-foreground">Rack: {node.position?.rack || "—"}</p>
                <p className="text-muted-foreground">Shelf: {node.position?.shelf || "—"}</p>
                <p className="text-muted-foreground">Bin: {node.position?.bin || "—"}</p>
                <p className="text-muted-foreground">Grid: {node.position?.gridRow || "—"} / {node.position?.gridColumn || "—"}</p>
              </div>
              <div className="space-y-1 text-sm sm:col-span-2">
                <p className="font-medium">Category purity</p>
                <p className="text-muted-foreground">
                  Parent: {nodesByIdLabel(node)}
                </p>
                <p className="text-muted-foreground">
                  Category: {typeof node.categoryId === "object" ? node.categoryId?.name : node.categoryId || "—"}
                </p>
                <p className="text-muted-foreground">
                  Sub-categories:{" "}
                  {(node.subCategoryIds ?? [])
                    .map((item: any) => (typeof item === "object" ? item.name || item._id : item))
                    .join(", ") || "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Separator className="my-2" />
                <p className="text-xs text-muted-foreground">
                  Occupancy is derived from active tags and balances and cannot be edited by hand.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Open sealed box</DialogTitle>
            <DialogDescription>Opening a sealed box requires a reason and is audited.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="open-reason">Reason *</Label>
              <Textarea id="open-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="open-seal">Seal ID</Label>
              <Input id="open-seal" value={sealId} onChange={(event) => setSealId(event.target.value)} placeholder="Scan seal" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button onClick={submitOpen} disabled={openBox.isPending || !reason.trim()}>Open box</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resealDialog} onOpenChange={setResealDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Re-seal box</DialogTitle>
            <DialogDescription>Re-seal after verification. A new seal id is generated if omitted.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="reseal-id">Seal ID</Label>
              <Input id="reseal-id" value={sealId} onChange={(event) => setSealId(event.target.value)} placeholder="New seal id" />
            </div>
            <div>
              <Label htmlFor="reseal-reason">Reason</Label>
              <Input id="reseal-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Daily audit" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResealDialog(false)}>Cancel</Button>
            <Button onClick={submitReseal} disabled={resealBox.isPending}>Re-seal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <NodeFormDialog
        open={editDialog}
        onOpenChange={setEditDialog}
        node={node}
      />

      <ReceiptDialog open={receiptDialog} onOpenChange={setReceiptDialog} defaultTo={node._id} />
      <SaleDialog open={saleDialog} onOpenChange={setSaleDialog} defaultFrom={node._id} />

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
    </div>
  );
};

const nodesByIdLabel = (node: any) => {
  if (!node?.parent) return "—";
  if (typeof node.parent === "object") return nodeLabel(node.parent);
  return String(parentIdOf(node));
};

export default BoxDetailPage;
