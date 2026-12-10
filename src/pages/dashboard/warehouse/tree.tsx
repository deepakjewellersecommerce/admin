import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  ArrowRight,
  Box,
  Building2,
  ChevronDown,
  ChevronRight,
  Edit2,
  FolderTree,
  Move,
  Plus,
  Store,
  Trash2,
  Warehouse,
} from "lucide-react";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import {
  useDeleteInventoryNode,
  useGetInventoryNodeTree,
} from "@/lib/react-query/warehouse-query";
import {
  asNodeList,
  fmtNumber,
  fmtShortDate,
  fmtWeight,
  getOccupancy,
  pathOf,
} from "@/components/warehouse/warehouse-helpers";
import { NodeFormDialog } from "@/components/warehouse/node-form-dialog";
import { NodeMoveDialog } from "@/components/warehouse/node-move-dialog";
import { SealBadge } from "@/components/warehouse/seal-badge";
import { OccupancyBar } from "@/components/warehouse/occupancy-bar";

const iconFor = (node: InventoryNode) => {
  if (node.type === "BOX") return Box;
  if (node.type === "ZONE") return FolderTree;
  if (node.type === "SHOP" || node.type === "COUNTER" || node.type === "MALL") return Store;
  if (node.type === "WAREHOUSE") return Warehouse;
  return Building2;
};

const buildTree = (nodes: InventoryNode[]): InventoryNode[] => {
  const byId = new Map<string, InventoryNode>();
  nodes.forEach((node) => byId.set(node._id, { ...node, children: node.children ? [...node.children] : [] }));

  const roots: InventoryNode[] = [];
  byId.forEach((node) => {
    const parentId = typeof node.parent === "string" ? node.parent : node.parent?._id;
    const parent = parentId ? byId.get(parentId) : undefined;
    if (parent) {
      parent.children = [...(parent.children ?? []), node];
    } else {
      roots.push(node);
    }
  });

  const sort = (items: InventoryNode[]) => {
    items.sort((a, b) => (a.type === "BOX" ? 1 : 0) - (b.type === "BOX" ? 1 : 0) || a.name.localeCompare(b.name));
    items.forEach((item) => sort(item.children ?? []));
  };
  sort(roots);
  return roots;
};

type TreeRowProps = {
  node: InventoryNode;
  selectedId?: string;
  onSelect: (node: InventoryNode) => void;
  onAdd: (parent: InventoryNode) => void;
  onEdit: (node: InventoryNode) => void;
  onMove: (node: InventoryNode) => void;
  onDelete: (node: InventoryNode) => void;
  depth?: number;
};

const TreeRow = ({ node, selectedId, onSelect, onAdd, onEdit, onMove, onDelete, depth = 0 }: TreeRowProps) => {
  const [expanded, setExpanded] = useState(depth < 2);
  const Icon = iconFor(node);
  const hasChildren = (node.children?.length ?? 0) > 0;
  const selected = node._id === selectedId;

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm ${
          selected ? "bg-violet-50 text-violet-900" : "hover:bg-muted/60"
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <button
          type="button"
          className="flex h-5 w-5 items-center justify-center rounded hover:bg-muted"
          onClick={() => setExpanded((value) => !value)}
          aria-label={expanded ? "Collapse" : "Expand"}
        >
          {hasChildren ? (
            expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <span className="h-3.5 w-3.5" />
          )}
        </button>
        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onSelect(node)}>
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{node.name}</span>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{node.code || node.type}</span>
          {node.auditState && node.type === "BOX" && <SealBadge node={node} className="ml-1 text-[10px]" />}
        </button>
        <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
          {node.type !== "BOX" && (
            <Button size="icon" variant="ghost" className="h-6 w-6" title="Add child" onClick={() => onAdd(node)}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-6 w-6" title="Edit" onClick={() => onEdit(node)}>
            <Edit2 className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-6 w-6" title="Move" onClick={() => onMove(node)}>
            <Move className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-6 w-6 text-red-600" title="Deactivate/delete empty node" onClick={() => onDelete(node)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {expanded &&
        (node.children ?? []).map((child) => (
          <TreeRow
            key={child._id}
            node={child}
            selectedId={selectedId}
            onSelect={onSelect}
            onAdd={onAdd}
            onEdit={onEdit}
            onMove={onMove}
            onDelete={onDelete}
            depth={depth + 1}
          />
        ))}
    </div>
  );
};

const WarehouseTreePage = () => {
  const { data, isLoading } = useGetInventoryNodeTree({ includeInactive: false });
  const removeNode = useDeleteInventoryNode();

  const [selected, setSelected] = useState<InventoryNode | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formNode, setFormNode] = useState<InventoryNode | null>(null);
  const [formParent, setFormParent] = useState<InventoryNode | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);

  const tree = useMemo(() => {
    const list = asNodeList(data);
    const hasNested = list.some((node) => (node.children?.length ?? 0) > 0);
    return hasNested ? list : buildTree(list);
  }, [data]);

  const selectedFresh = useMemo(() => {
    if (!selected) return null;
    const find = (items: InventoryNode[]): InventoryNode | null => {
      for (const item of items) {
        if (item._id === selected._id) return item;
        const child = find(item.children ?? []);
        if (child) return child;
      }
      return null;
    };
    return find(tree) ?? selected;
  }, [tree, selected]);

  const openCreate = (parent: InventoryNode | null) => {
    setFormNode(null);
    setFormParent(parent);
    setFormOpen(true);
  };

  const openEdit = (node: InventoryNode) => {
    setFormNode(node);
    setFormParent(null);
    setFormOpen(true);
  };

  const handleDelete = (node: InventoryNode) => {
    if (!window.confirm(`Deactivate ${node.code || node.name}? Only empty nodes can be deleted.`)) return;
    removeNode.mutate(node._id, {
      onSuccess: () => setSelected((current) => (current?._id === node._id ? null : current)),
    });
  };

  const occupancy = getOccupancy(selectedFresh);
  const pieces = selectedFresh?.rollup?.pieces ?? selectedFresh?.rollup?.quantity ?? occupancy.usedSlots;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold">
            <FolderTree className="h-7 w-7" /> Warehouse Tree
          </h1>
          <p className="mt-1 text-muted-foreground">Warehouse → zone → rack → shelf → box. Boxes cannot have children.</p>
        </div>
        <Button onClick={() => openCreate(null)}>
          <Plus className="mr-2 h-4 w-4" /> Add root node
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Structure</CardTitle>
            <CardDescription>Select a node to see rolled-up stock.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[65vh] overflow-y-auto">
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, index) => (
                  <Skeleton key={index} className="h-8 w-full" />
                ))}
              </div>
            ) : tree.length === 0 ? (
              <div className="py-10 text-center">
                <Warehouse className="mx-auto h-10 w-10 text-muted-foreground" />
                <p className="mt-2 font-medium">No warehouse nodes</p>
                <p className="text-sm text-muted-foreground">Create a warehouse, zone or box to begin.</p>
                <Button className="mt-4" size="sm" onClick={() => openCreate(null)}>
                  <Plus className="mr-1 h-4 w-4" /> Add first node
                </Button>
              </div>
            ) : (
              <div className="-mx-2">
                {tree.map((node) => (
                  <TreeRow
                    key={node._id}
                    node={node}
                    selectedId={selectedFresh?._id}
                    onSelect={setSelected}
                    onAdd={openCreate}
                    onEdit={openEdit}
                    onMove={(item) => {
                      setSelected(item);
                      setMoveOpen(true);
                    }}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">Rolled-up detail</CardTitle>
            <CardDescription>Pieces, weight and occupancy include descendants.</CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedFresh ? (
              <div className="py-20 text-center text-sm text-muted-foreground">Select a node in the tree.</div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold">{selectedFresh.code || selectedFresh.name}</h2>
                      <Badge variant="outline">{selectedFresh.type}</Badge>
                      <Badge variant="secondary">{selectedFresh.role}</Badge>
                      {selectedFresh.metalScope && <Badge>{selectedFresh.metalScope}</Badge>}
                      {selectedFresh.type === "BOX" && <SealBadge node={selectedFresh} />}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{pathOf(selectedFresh)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedFresh.type !== "BOX" && (
                      <Button size="sm" variant="outline" onClick={() => openCreate(selectedFresh)}>
                        <Plus className="mr-1 h-4 w-4" /> Add child
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => openEdit(selectedFresh)}>
                      <Edit2 className="mr-1 h-4 w-4" /> Edit
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setMoveOpen(true)}>
                      <Move className="mr-1 h-4 w-4" /> Move
                    </Button>
                    {selectedFresh.type === "BOX" && (
                      <Button size="sm" asChild>
                        <Link to={`/dashboard/warehouse/boxes/${selectedFresh._id}`}>
                          Open box <ArrowRight className="ml-1 h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Pieces</p>
                    <p className="mt-1 text-xl font-bold">{fmtNumber(pieces)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Net weight</p>
                    <p className="mt-1 text-xl font-bold">{fmtWeight(selectedFresh.rollup?.totalNetWeight ?? selectedFresh.rollup?.netWeight ?? occupancy.usedWeightGrams)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Children</p>
                    <p className="mt-1 text-xl font-bold">{fmtNumber(selectedFresh.children?.length ?? 0)}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Last audit</p>
                    <p className="mt-1 text-sm font-medium">{fmtShortDate(selectedFresh.lastAuditAt)}</p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Occupancy</p>
                  <OccupancyBar node={selectedFresh} />
                </div>

                <Separator />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    <p className="font-medium">Capacity</p>
                    <p className="text-muted-foreground">Max slots: {selectedFresh.capacity?.maxSlots ?? "—"}</p>
                    <p className="text-muted-foreground">Max weight: {fmtWeight(selectedFresh.capacity?.maxWeightGrams)}</p>
                    <p className="text-muted-foreground">Slotting: {selectedFresh.capacity?.slottingPolicy || "—"}</p>
                    <p className="text-muted-foreground">Box kind: {selectedFresh.boxKind || "—"}</p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p className="font-medium">Position</p>
                    <p className="text-muted-foreground">
                      Aisle {selectedFresh.position?.aisle || "—"} · Rack {selectedFresh.position?.rack || "—"} · Shelf{" "}
                      {selectedFresh.position?.shelf || "—"}
                    </p>
                    <p className="text-muted-foreground">
                      Bin {selectedFresh.position?.bin || "—"} · Grid {selectedFresh.position?.gridRow || "—"}/
                      {selectedFresh.position?.gridColumn || "—"}
                    </p>
                    <p className="text-muted-foreground">Online sellable: {selectedFresh.sellableOnline ? "Yes" : "No"}</p>
                  </div>
                </div>

                {selectedFresh.auditState === "LOCKED" && (
                  <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    Locked: {selectedFresh.lock?.reason || "Resolve the audit before moving stock."}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <NodeFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setFormNode(null);
            setFormParent(null);
          }
        }}
        node={formNode}
        parent={formParent}
        defaultType={formParent ? undefined : "WAREHOUSE"}
      />
      <NodeMoveDialog
        open={moveOpen}
        onOpenChange={setMoveOpen}
        node={selectedFresh}
      />
    </div>
  );
};

export default WarehouseTreePage;
