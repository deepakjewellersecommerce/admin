import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Boxes, Plus } from "lucide-react";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { useGetInventoryNodes } from "@/lib/react-query/warehouse-query";
import { asNodeList, getOccupancy, nodeLabel, parentIdOf } from "@/components/warehouse/warehouse-helpers";
import { BoxTable } from "@/components/warehouse/box-table";
import { BoxCreateDialog } from "@/components/warehouse/box-create-dialog";
import { NodeFormDialog } from "@/components/warehouse/node-form-dialog";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const categoryKey = (box: InventoryNode) =>
  typeof box.categoryId === "object" ? box.categoryId?._id : box.categoryId;

const categoryLabel = (box: InventoryNode) =>
  typeof box.categoryId === "object" ? box.categoryId?.name || box.categoryId?._id : box.categoryId;

const WarehouseBoxesPage = () => {
  const { data: nodesRaw, isLoading } = useGetInventoryNodes({ includeInactive: false });
  const [createOpen, setCreateOpen] = useState(false);
  const [editBox, setEditBox] = useState<InventoryNode | null>(null);
  const [search, setSearch] = useState("");
  const [zone, setZone] = useState("");
  const [metal, setMetal] = useState("");
  const [category, setCategory] = useState("");
  const [auditState, setAuditState] = useState("");
  const [sellable, setSellable] = useState("");
  const [capacityWarning, setCapacityWarning] = useState(false);

  const nodes = useMemo(() => asNodeList(nodesRaw) as InventoryNode[], [nodesRaw]);
  const boxes = useMemo(() => nodes.filter((node) => node.type === "BOX"), [nodes]);
  const nodesById = useMemo(() => {
    const map: Record<string, InventoryNode> = {};
    nodes.forEach((node) => {
      map[node._id] = node;
    });
    return map;
  }, [nodes]);

  const zones = useMemo(() => nodes.filter((node) => node.type === "ZONE" || node.type === "WAREHOUSE"), [nodes]);
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    boxes.forEach((box) => {
      const key = categoryKey(box);
      if (key) map.set(String(key), categoryLabel(box) || String(key));
    });
    return Array.from(map.entries());
  }, [boxes]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return boxes.filter((box) => {
      if (query) {
        const haystack = [box.code, box.name, box.boxNumber, box.pathLabel, box.legacyCodes?.join(" ")]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (zone && parentIdOf(box) !== zone) return false;
      if (metal && box.metalScope !== metal) return false;
      if (category && String(categoryKey(box)) !== category) return false;
      if (auditState && (box.auditState || "OPEN") !== auditState) return false;
      if (sellable === "yes" && !box.sellableOnline) return false;
      if (sellable === "no" && box.sellableOnline) return false;
      if (capacityWarning && getOccupancy(box).percent < 80) return false;
      return true;
    });
  }, [boxes, search, zone, metal, category, auditState, sellable, capacityWarning]);

  const reset = () => {
    setSearch("");
    setZone("");
    setMetal("");
    setCategory("");
    setAuditState("");
    setSellable("");
    setCapacityWarning(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold">
            <Boxes className="h-7 w-7" /> Boxes
          </h1>
          <p className="mt-1 text-muted-foreground">
            SKU-matched boxes. BOX number is the join key between the SHOE and the shelf.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Create box
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
          <CardDescription>Zone, metal, category, audit state, online-sellable and capacity warning.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <Input placeholder="Search box / name…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select className={selectClass} value={zone} onChange={(event) => setZone(event.target.value)}>
            <option value="">All zones</option>
            {zones.map((item) => (
              <option key={item._id} value={item._id}>
                {nodeLabel(item)}
              </option>
            ))}
          </select>
          <select className={selectClass} value={metal} onChange={(event) => setMetal(event.target.value)}>
            <option value="">All metals</option>
            <option value="GOLD">Gold</option>
            <option value="SILVER">Silver</option>
            <option value="MIXED">Mixed</option>
          </select>
          <select className={selectClass} value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <select className={selectClass} value={auditState} onChange={(event) => setAuditState(event.target.value)}>
            <option value="">All audit states</option>
            <option value="OPEN">Open</option>
            <option value="SEALED">Sealed</option>
            <option value="LOCKED">Locked</option>
          </select>
          <select className={selectClass} value={sellable} onChange={(event) => setSellable(event.target.value)}>
            <option value="">Online: any</option>
            <option value="yes">Online sellable</option>
            <option value="no">Offline only</option>
          </select>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={capacityWarning ? "default" : "outline"}
              className="flex-1"
              onClick={() => setCapacityWarning((value) => !value)}
            >
              Capacity ≥ 80%
            </Button>
            <Button type="button" variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <BoxTable
        boxes={filtered}
        nodesById={nodesById}
        loading={isLoading}
        onEdit={(box) => setEditBox(box)}
      />

      <BoxCreateDialog open={createOpen} onOpenChange={setCreateOpen} />

      <NodeFormDialog
        open={Boolean(editBox)}
        onOpenChange={(open) => {
          if (!open) setEditBox(null);
        }}
        node={editBox}
      />
    </div>
  );
};

export default WarehouseBoxesPage;
