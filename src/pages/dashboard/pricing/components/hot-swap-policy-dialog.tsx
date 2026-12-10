import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ComboboxSelect } from "@/components/ui/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGetAllCategories, useGetAllItems } from "@/lib/react-query/category-hierarchy-query";
import { useGetProducts } from "@/lib/react-query/product-query";
import type {
  HotSwapPolicy,
  HotSwapPolicyPayload,
  HotSwapScope,
} from "@/lib/axios/pricing-configurator-API";

type HotSwapPolicyDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policy: HotSwapPolicy | null;
  isSubmitting?: boolean;
  onSubmit: (payload: HotSwapPolicyPayload) => void;
};

type FormState = {
  scope: HotSwapScope;
  scopeId: string;
  tolerancePercent: number;
  toleranceMg: number;
  maxWeightDeltaG: number;
  heavierAction: HotSwapPolicyPayload["heavierAction"];
  lighterAction: HotSwapPolicyPayload["lighterAction"];
  refundMode: HotSwapPolicyPayload["refundMode"];
  maxRefundAmount: number;
  requiresApproval: boolean;
  isActive: boolean;
  effectiveFrom: string;
};

const EMPTY_FORM: FormState = {
  scope: "GLOBAL",
  scopeId: "",
  tolerancePercent: 2,
  toleranceMg: 100,
  maxWeightDeltaG: 0,
  heavierAction: "DISPATCH_NO_CHARGE",
  lighterAction: "REFUND_DELTA",
  refundMode: "GATEWAY",
  maxRefundAmount: 0,
  requiresApproval: false,
  isActive: true,
  effectiveFrom: "",
};

export function HotSwapPolicyDialog({
  open,
  onOpenChange,
  policy,
  isSubmitting,
  onSubmit,
}: HotSwapPolicyDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const { data: itemRaw } = useGetAllItems({ includeInactive: false });
  const { data: categoryRaw } = useGetAllCategories({ includeInactive: false });
  const { data: productRaw } = useGetProducts({ pageIndex: 0, pageSize: 200 });

  useEffect(() => {
    if (!open) return;
    if (policy) {
      setForm({
        scope: policy.scope,
        scopeId: policy.scopeId ?? "",
        tolerancePercent: policy.tolerancePercent ?? 2,
        toleranceMg: policy.toleranceMg ?? 100,
        maxWeightDeltaG: policy.maxWeightDeltaG ?? 0,
        heavierAction: policy.heavierAction ?? "DISPATCH_NO_CHARGE",
        lighterAction: policy.lighterAction ?? "REFUND_DELTA",
        refundMode: policy.refundMode ?? "GATEWAY",
        maxRefundAmount: policy.maxRefundAmount ?? 0,
        requiresApproval: Boolean(policy.requiresApproval),
        isActive: policy.isActive ?? true,
        effectiveFrom: policy.effectiveFrom ? policy.effectiveFrom.slice(0, 10) : "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, policy]);

  const itemOptions = useMemo(() => {
    const list = itemRaw?.data?.items ?? itemRaw?.data?.data?.items ?? [];
    return list.map((item: any) => ({ value: item._id, label: item.name }));
  }, [itemRaw]);

  const categoryOptions = useMemo(() => {
    const list = categoryRaw?.data?.categories ?? categoryRaw?.data?.data?.categories ?? [];
    return list.map((category: any) => ({ value: category._id, label: category.name }));
  }, [categoryRaw]);

  const productOptions = useMemo(() => {
    const list = productRaw?.data?.data?.products ?? productRaw?.data?.products ?? [];
    return list.map((product: any) => ({
      value: product._id,
      label: `${product.title ?? product.productTitle ?? "Product"}${
        product.skuNo ? ` · ${product.skuNo}` : ""
      }`,
    }));
  }, [productRaw]);

  const update = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));

  const targetOptions =
    form.scope === "ITEM"
      ? itemOptions
      : form.scope === "CATEGORY"
      ? categoryOptions
      : form.scope === "PRODUCT"
      ? productOptions
      : [];

  const requiresTarget = form.scope !== "GLOBAL";
  const canSubmit = !requiresTarget || Boolean(form.scopeId);

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      scope: form.scope,
      scopeId: form.scope === "GLOBAL" ? null : form.scopeId,
      tolerancePercent: Number(form.tolerancePercent) || 0,
      toleranceMg: Number(form.toleranceMg) || 0,
      maxWeightDeltaG: Number(form.maxWeightDeltaG) || 0,
      heavierAction: form.heavierAction,
      lighterAction: form.lighterAction,
      refundMode: form.refundMode,
      maxRefundAmount: Number(form.maxRefundAmount) || 0,
      requiresApproval: form.requiresApproval,
      isActive: form.isActive,
      effectiveFrom: form.effectiveFrom || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{policy ? "Edit hot-swap policy" : "New hot-swap policy"}</DialogTitle>
          <DialogDescription>
            Define tolerance and the heavier/lighter actions used when an order line is swapped
            to a sibling piece.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto py-2 pr-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Scope</Label>
              <Select
                value={form.scope}
                onValueChange={(value) =>
                  update({ scope: value as HotSwapScope, scopeId: "" })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GLOBAL">Global</SelectItem>
                  <SelectItem value="ITEM">Item</SelectItem>
                  <SelectItem value="CATEGORY">Category</SelectItem>
                  <SelectItem value="PRODUCT">Product</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {requiresTarget && (
              <div className="space-y-2">
                <Label>Target</Label>
                <ComboboxSelect
                  className="w-full"
                  value={form.scopeId}
                  options={targetOptions}
                  onValueChange={(value) => update({ scopeId: value })}
                />
                {!form.scopeId && (
                  <p className="text-xs text-amber-600">
                    Select a {form.scope.toLowerCase()} target.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Tolerance percent (%)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={form.tolerancePercent}
                onChange={(e) => update({ tolerancePercent: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <Label>Tolerance (mg)</Label>
              <Input
                type="number"
                min={0}
                step="1"
                value={form.toleranceMg}
                onChange={(e) => update({ toleranceMg: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <Label>Max weight delta (g)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={form.maxWeightDeltaG}
                onChange={(e) => update({ maxWeightDeltaG: Number(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Heavier sibling action</Label>
              <Select
                value={form.heavierAction}
                onValueChange={(value) =>
                  update({ heavierAction: value as FormState["heavierAction"] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISPATCH_NO_CHARGE">Dispatch at no charge</SelectItem>
                  <SelectItem value="REQUIRE_APPROVAL">Require approval</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Lighter sibling action</Label>
              <Select
                value={form.lighterAction}
                onValueChange={(value) =>
                  update({ lighterAction: value as FormState["lighterAction"] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="REFUND_DELTA">Refund exact delta</SelectItem>
                  <SelectItem value="FULL_REFUND">Full refund</SelectItem>
                  <SelectItem value="REQUIRE_APPROVAL">Require approval</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Refund mode</Label>
              <Select
                value={form.refundMode}
                onValueChange={(value) =>
                  update({ refundMode: value as FormState["refundMode"] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GATEWAY">Payment gateway</SelectItem>
                  <SelectItem value="STORE_CREDIT">Store credit</SelectItem>
                  <SelectItem value="MANUAL">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Max refund amount (₹)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={form.maxRefundAmount}
                onChange={(e) => update({ maxRefundAmount: Number(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Effective from</Label>
              <Input
                type="date"
                value={form.effectiveFrom}
                onChange={(e) => update({ effectiveFrom: e.target.value })}
              />
            </div>
            <div className="flex flex-col justify-end gap-3 rounded-md border p-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="requiresApproval">Requires approval</Label>
                <Switch
                  id="requiresApproval"
                  checked={form.requiresApproval}
                  onCheckedChange={(checked) => update({ requiresApproval: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="isActive">Active</Label>
                <Switch
                  id="isActive"
                  checked={form.isActive}
                  onCheckedChange={(checked) => update({ isActive: checked })}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !canSubmit}>
            {isSubmitting ? "Saving..." : policy ? "Update policy" : "Create policy"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default HotSwapPolicyDialog;
