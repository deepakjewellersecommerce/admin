import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import type {
  BoxKind,
  InventoryNode,
  InventoryNodeRole,
  InventoryNodeType,
  MetalScope,
  WeightBand,
} from "@/lib/axios/warehouse-API";
import {
  useCreateInventoryNode,
  useGetInventoryNodeTree,
  useUpdateInventoryNode,
} from "@/lib/react-query/warehouse-query";
import { useGetAllCategories, useGetAllSubcategories } from "@/lib/react-query/category-hierarchy-query";
import { asNodeList, flattenNodes, parentIdOf, pathOf } from "./warehouse-helpers";

const ROLES: InventoryNodeRole[] = ["SOURCE", "STORAGE", "CHANNEL"];
const TYPES: InventoryNodeType[] = [
  "WAREHOUSE",
  "ZONE",
  "BOX",
  "SHOP",
  "MALL",
  "COUNTER",
  "WEBSITE",
  "MARKETPLACE",
  "PRODUCTION",
  "VENDOR",
];
const METALS: MetalScope[] = ["GOLD", "SILVER", "MIXED"];

const DEFAULT_BANDS: WeightBand[] = [
  { minGrams: 0, maxGrams: 5 },
  { minGrams: 5, maxGrams: 10 },
  { minGrams: 10, maxGrams: 20 },
  { minGrams: 20, maxGrams: 50 },
  { minGrams: 50, maxGrams: null },
];

const inputClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

type NodeFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node?: InventoryNode | null;
  parent?: InventoryNode | null;
  defaultType?: InventoryNodeType;
};

type FormState = {
  role: InventoryNodeRole;
  type: InventoryNodeType;
  name: string;
  code: string;
  boxNumber: string;
  parent: string;
  metalScope: MetalScope;
  categoryId: string;
  subCategoryIds: string[];
  maxSlots: string;
  maxWeightGrams: string;
  slottingPolicy: string;
  aisle: string;
  rack: string;
  shelf: string;
  bin: string;
  gridRow: string;
  gridColumn: string;
  boxKind: BoxKind;
  sellableOnline: boolean;
  holdsStock: boolean;
  notes: string;
};

const emptyState = (parent?: InventoryNode | null, defaultType?: InventoryNodeType): FormState => ({
  role: defaultType === "BOX" ? "STORAGE" : "STORAGE",
  type: defaultType ?? "WAREHOUSE",
  name: "",
  code: "",
  boxNumber: "",
  parent: parentIdOf(parent),
  metalScope: parent?.metalScope ?? "GOLD",
  categoryId: "",
  subCategoryIds: [],
  maxSlots: "50",
  maxWeightGrams: "10000",
  slottingPolicy: "MANUAL",
  aisle: "",
  rack: "",
  shelf: "",
  bin: "",
  gridRow: "",
  gridColumn: "",
  boxKind: "PIECE",
  sellableOnline: true,
  holdsStock: defaultType === "BOX",
  notes: "",
});

const fromNode = (node: InventoryNode): FormState => ({
  role: node.role ?? "STORAGE",
  type: node.type ?? "BOX",
  name: node.name ?? "",
  code: node.code ?? "",
  boxNumber: node.boxNumber != null ? String(node.boxNumber) : "",
  parent: parentIdOf(node),
  metalScope: node.metalScope ?? "GOLD",
  categoryId: typeof node.categoryId === "string" ? node.categoryId : node.categoryId?._id ?? "",
  subCategoryIds: (node.subCategoryIds ?? []).map((item) => (typeof item === "string" ? item : item._id)),
  maxSlots: String(node.capacity?.maxSlots ?? 50),
  maxWeightGrams: String(node.capacity?.maxWeightGrams ?? 10000),
  slottingPolicy: node.capacity?.slottingPolicy ?? "MANUAL",
  aisle: node.position?.aisle ?? "",
  rack: node.position?.rack ?? "",
  shelf: node.position?.shelf ?? "",
  bin: node.position?.bin ?? "",
  gridRow: node.position?.gridRow != null ? String(node.position.gridRow) : "",
  gridColumn: node.position?.gridColumn != null ? String(node.position.gridColumn) : "",
  boxKind: node.boxKind ?? "PIECE",
  sellableOnline: node.sellableOnline ?? false,
  holdsStock: node.holdsStock ?? node.type === "BOX",
  notes: node.notes ?? "",
});

export function NodeFormDialog({ open, onOpenChange, node, parent, defaultType }: NodeFormDialogProps) {
  const isEdit = Boolean(node?._id);
  const [form, setForm] = useState<FormState>(() => emptyState(parent, defaultType));
  const [bands, setBands] = useState<WeightBand[]>(DEFAULT_BANDS);
  const createNode = useCreateInventoryNode();
  const updateNode = useUpdateInventoryNode();
  const missingFields = [
    !form.name.trim() && "a name",
    form.type === "BOX" && !form.boxNumber && "a box number",
  ].filter(Boolean);
  const missingRequired = missingFields.join(" and ");

  const { data: treeData } = useGetInventoryNodeTree({ includeInactive: false });
  const nodes = useMemo(() => flattenNodes(asNodeList(treeData)), [treeData]);
  const parentOptions = useMemo(
    () => nodes.filter((item) => item._id !== node?._id && item.type !== "BOX"),
    [nodes, node?._id]
  );

  const { data: categoriesRaw } = useGetAllCategories();
  const categories = useMemo(() => {
    const list = categoriesRaw?.data?.categories ?? categoriesRaw?.categories ?? [];
    return Array.isArray(list) ? list : [];
  }, [categoriesRaw]);

  const { data: subcategoriesRaw } = useGetAllSubcategories({
    ...(form.categoryId ? { categoryId: form.categoryId } : {}),
  });
  const subcategories = useMemo(() => {
    const list = subcategoriesRaw?.data?.subcategories ?? subcategoriesRaw?.subcategories ?? [];
    return Array.isArray(list) ? list : [];
  }, [subcategoriesRaw]);

  useEffect(() => {
    if (!open) return;
    if (node) {
      setForm(fromNode(node));
      setBands(node.capacity?.weightBands?.length ? node.capacity.weightBands : DEFAULT_BANDS);
    } else {
      setForm(emptyState(parent, defaultType));
      setBands(DEFAULT_BANDS);
    }
  }, [open, node, parent, defaultType]);

  useEffect(() => {
    if (form.type === "BOX" && form.boxNumber) {
      setForm((prev) =>
        prev.code === `BOX${prev.boxNumber}` ? prev : { ...prev, code: `BOX${prev.boxNumber}` }
      );
    }
  }, [form.type, form.boxNumber]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleSubcategory = (id: string) =>
    setForm((prev) => ({
      ...prev,
      subCategoryIds: prev.subCategoryIds.includes(id)
        ? prev.subCategoryIds.filter((item) => item !== id)
        : [...prev.subCategoryIds, id],
    }));

  const submit = () => {
    const payload = {
      role: form.role,
      type: form.type,
      name: form.name.trim(),
      code: form.type === "BOX" && form.boxNumber ? `BOX${Number(form.boxNumber)}` : form.code.trim() || undefined,
      boxNumber: form.type === "BOX" && form.boxNumber ? Number(form.boxNumber) : undefined,
      parent: form.parent || null,
      metalScope: form.metalScope,
      categoryId: form.categoryId || undefined,
      subCategoryIds: form.subCategoryIds,
      capacity: {
        maxSlots: Number(form.maxSlots) || 0,
        maxWeightGrams: Number(form.maxWeightGrams) || 0,
        slottingPolicy: form.slottingPolicy || undefined,
        weightBands: bands,
      },
      position: {
        aisle: form.aisle || undefined,
        rack: form.rack || undefined,
        shelf: form.shelf || undefined,
        bin: form.bin || undefined,
        gridRow: form.gridRow || undefined,
        gridColumn: form.gridColumn || undefined,
      },
      boxKind: form.type === "BOX" ? form.boxKind : undefined,
      sellableOnline: form.sellableOnline,
      holdsStock: form.holdsStock || form.type === "BOX",
      notes: form.notes || undefined,
    };

    if (isEdit && node) {
      updateNode.mutate(
        { id: node._id, data: payload },
        { onSuccess: () => onOpenChange(false) }
      );
    } else {
      createNode.mutate(payload, { onSuccess: () => onOpenChange(false) });
    }
  };

  const pathPreview = useMemo(() => {
    if (form.type === "BOX" && form.boxNumber) {
      const parentNode = nodes.find((item) => item._id === form.parent);
      return [pathOf(parentNode), `BOX${form.boxNumber}`].filter(Boolean).join(" / ");
    }
    const parentNode = nodes.find((item) => item._id === form.parent);
    return [pathOf(parentNode), form.name || "…"].filter(Boolean).join(" / ");
  }, [form.type, form.boxNumber, form.parent, form.name, nodes]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit ${node?.code || node?.name || "node"}` : "Add warehouse node"}</DialogTitle>
          <DialogDescription>
            Node type and parent determine the tree. Box codes are derived from the unique box number.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="node-type">Type *</Label>
            <select
              id="node-type"
              className={inputClass}
              value={form.type}
              onChange={(event) => {
                const type = event.target.value as InventoryNodeType;
                update("type", type);
                if (type === "BOX") {
                  update("role", "STORAGE");
                  update("holdsStock", true);
                }
              }}
            >
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="node-role">Role</Label>
            <select
              id="node-role"
              className={inputClass}
              value={form.role}
              onChange={(event) => update("role", event.target.value as InventoryNodeRole)}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="node-name">Name *</Label>
            <Input
              id="node-name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Gold Bangles Rack 1"
            />
          </div>

          <div>
            <Label htmlFor="node-parent">Parent path</Label>
            <select
              id="node-parent"
              className={inputClass}
              value={form.parent}
              onChange={(event) => update("parent", event.target.value)}
            >
              <option value="">No parent (root)</option>
              {parentOptions.map((item) => (
                <option key={item._id} value={item._id}>
                  {"— ".repeat(item.depth)}
                  {item.code ? `${item.code} · ` : ""}
                  {item.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted-foreground">{pathPreview}</p>
          </div>

          {form.type === "BOX" && (
            <>
              <div>
                <Label htmlFor="node-box-number">Box number *</Label>
                <Input
                  id="node-box-number"
                  type="number"
                  min={1}
                  value={form.boxNumber}
                  onChange={(event) => update("boxNumber", event.target.value)}
                  placeholder="14"
                />
              </div>
              <div>
                <Label htmlFor="node-code">Code</Label>
                <Input
                  id="node-code"
                  value={form.code}
                  onChange={(event) => update("code", event.target.value)}
                  placeholder="BOX14"
                />
                <p className="mt-1 text-xs text-muted-foreground">Derived from box number; matches the SKU token.</p>
              </div>
              <div>
                <Label htmlFor="node-kind">Box kind</Label>
                <select
                  id="node-kind"
                  className={inputClass}
                  value={form.boxKind}
                  onChange={(event) => update("boxKind", event.target.value as BoxKind)}
                >
                  <option value="PIECE">PIECE</option>
                  <option value="BULK">BULK</option>
                </select>
              </div>
            </>
          )}

          <div>
            <Label htmlFor="node-metal">Metal scope *</Label>
            <select
              id="node-metal"
              className={inputClass}
              value={form.metalScope}
              onChange={(event) => update("metalScope", event.target.value as MetalScope)}
            >
              {METALS.map((metal) => (
                <option key={metal} value={metal}>
                  {metal}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="node-category">Category</Label>
            <select
              id="node-category"
              className={inputClass}
              value={form.categoryId}
              onChange={(event) => {
                update("categoryId", event.target.value);
                update("subCategoryIds", []);
              }}
            >
              <option value="">Any category</option>
              {categories.map((category: any) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <Label>Allowed sub-categories</Label>
            {!form.categoryId ? (
              <p className="text-xs text-muted-foreground">Select a category to allow specific sub-categories.</p>
            ) : subcategories.length === 0 ? (
              <p className="text-xs text-muted-foreground">No sub-categories found for this category.</p>
            ) : (
              <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-md border p-2">
                {subcategories.map((subcategory: any) => {
                  const selected = form.subCategoryIds.includes(subcategory._id);
                  return (
                    <button
                      type="button"
                      key={subcategory._id}
                      onClick={() => toggleSubcategory(subcategory._id)}
                      className={`rounded-full border px-2.5 py-1 text-xs transition ${
                        selected
                          ? "border-violet-300 bg-violet-50 text-violet-700"
                          : "bg-background text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {subcategory.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="node-max-slots">Max slots</Label>
            <Input
              id="node-max-slots"
              type="number"
              min={0}
              value={form.maxSlots}
              onChange={(event) => update("maxSlots", event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="node-max-weight">Max weight (g)</Label>
            <Input
              id="node-max-weight"
              type="number"
              min={0}
              value={form.maxWeightGrams}
              onChange={(event) => update("maxWeightGrams", event.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="node-slotting">Slotting policy</Label>
            <select
              id="node-slotting"
              className={inputClass}
              value={form.slottingPolicy}
              onChange={(event) => update("slottingPolicy", event.target.value)}
            >
              <option value="MANUAL">Manual</option>
              <option value="WEIGHT_ASC">Weight ascending</option>
              <option value="WEIGHT_BAND">Weight band</option>
              <option value="CATEGORY">Category</option>
            </select>
          </div>

          <div className="sm:col-span-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="node-aisle">Aisle</Label>
              <Input id="node-aisle" value={form.aisle} onChange={(event) => update("aisle", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="node-rack">Rack</Label>
              <Input id="node-rack" value={form.rack} onChange={(event) => update("rack", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="node-shelf">Shelf</Label>
              <Input id="node-shelf" value={form.shelf} onChange={(event) => update("shelf", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="node-bin">Bin</Label>
              <Input id="node-bin" value={form.bin} onChange={(event) => update("bin", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="node-grid-row">Grid row</Label>
              <Input id="node-grid-row" value={form.gridRow} onChange={(event) => update("gridRow", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="node-grid-column">Grid column</Label>
              <Input id="node-grid-column" value={form.gridColumn} onChange={(event) => update("gridColumn", event.target.value)} />
            </div>
          </div>

          <div className="sm:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label>Weight bands</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setBands((prev) => [...prev, { minGrams: 0, maxGrams: null }])}
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add band
              </Button>
            </div>
            {bands.map((band, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  type="number"
                  value={band.minGrams}
                  onChange={(event) =>
                    setBands((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, minGrams: Number(event.target.value) } : item
                      )
                    )
                  }
                  placeholder="min g"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="number"
                  value={band.maxGrams ?? ""}
                  onChange={(event) =>
                    setBands((prev) =>
                      prev.map((item, i) =>
                        i === index
                          ? { ...item, maxGrams: event.target.value === "" ? null : Number(event.target.value) }
                          : item
                      )
                    )
                  }
                  placeholder="max g (blank = +)"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setBands((prev) => prev.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label className="text-sm">Sellable online</Label>
              <p className="text-xs text-muted-foreground">Storefront can sell stock held here.</p>
            </div>
            <Switch checked={form.sellableOnline} onCheckedChange={(value) => update("sellableOnline", value)} />
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label className="text-sm">Holds stock</Label>
              <p className="text-xs text-muted-foreground">Only stock-holding nodes can be movement endpoints.</p>
            </div>
            <Switch checked={form.holdsStock} onCheckedChange={(value) => update("holdsStock", value)} />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="node-notes">Notes</Label>
            <Textarea
              id="node-notes"
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              rows={2}
            />
          </div>

          {form.type === "BOX" && (
            <div className="sm:col-span-2 flex items-center gap-2 rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">
              <Badge variant="outline">{form.metalScope}</Badge>
              <span>Box code is immutable once stock exists. Capacity is derived at runtime.</span>
            </div>
          )}
        </div>

        <DialogFooter>
          {missingRequired ? (
            <p id="node-save-hint" className="self-center text-xs text-muted-foreground sm:mr-auto">
              Enter {missingRequired} to continue
            </p>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={createNode.isPending || updateNode.isPending || Boolean(missingRequired)}
            aria-describedby={missingRequired ? "node-save-hint" : undefined}
          >
            {isEdit ? "Save changes" : form.type === "BOX" ? "Create box" : "Create node"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default NodeFormDialog;
