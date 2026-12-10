import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComboboxSelect } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { useGetAllSubcategoriesFlat } from "@/lib/react-query/category-hierarchy-query";
import { useGetProducts, useGetProductVariants } from "@/lib/react-query/product-query";
import type { PricingScopeType } from "@/lib/axios/pricing-configurator-API";

type ScopeSelectorProps = {
  scopeType: PricingScopeType;
  scopeId: string;
  onScopeChange: (scopeType: PricingScopeType, scopeId: string) => void;
  scopeLabel?: string;
  sticky?: boolean;
};

const SCOPE_OPTIONS: { value: PricingScopeType; label: string }[] = [
  { value: "SUBCATEGORY", label: "Sub-category" },
  { value: "PRODUCT", label: "Product" },
  { value: "VARIANT", label: "Variant" },
];

export function ScopeSelector({
  scopeType,
  scopeId,
  onScopeChange,
  scopeLabel,
  sticky = true,
}: ScopeSelectorProps) {
  const [productForVariant, setProductForVariant] = useState("");

  const { data: subcategoryRaw } = useGetAllSubcategoriesFlat();
  const { data: productRaw } = useGetProducts({ pageIndex: 0, pageSize: 200 });
  const { data: variantRaw } = useGetProductVariants(productForVariant);

  const subcategoryOptions = useMemo(() => {
    const list =
      subcategoryRaw?.data?.subcategories ??
      subcategoryRaw?.data?.data?.subcategories ??
      [];
    return list.map((sub: any) => ({
      value: sub._id,
      label: sub.displayLabel || sub.name,
    }));
  }, [subcategoryRaw]);

  const productOptions = useMemo(() => {
    const list =
      productRaw?.data?.data?.products ??
      productRaw?.data?.products ??
      [];
    return list.map((product: any) => ({
      value: product._id,
      label: `${product.title ?? product.productTitle ?? "Product"}${
        product.skuNo ? ` · ${product.skuNo}` : ""
      }`,
    }));
  }, [productRaw]);

  const variantOptions = useMemo(() => {
    const list =
      variantRaw?.data?.data?.variants ??
      variantRaw?.data?.variants ??
      [];
    return list.map((variant: any) => ({
      value: variant._id,
      label: `${variant.size ?? variant.skuNo ?? "Variant"}${
        variant.skuNo ? ` · ${variant.skuNo}` : ""
      }`,
    }));
  }, [variantRaw]);

  const handleTypeChange = (value: string) => {
    onScopeChange(value as PricingScopeType, "");
  };

  return (
    <Card className={sticky ? "sticky top-4 z-10" : undefined}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span>Configuration scope</span>
          {scopeLabel && (
            <Badge variant="outline" className="max-w-[45%] truncate">
              {scopeLabel}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Choose the level to configure. Child scopes inherit unless they override.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Scope level</Label>
            <Select value={scopeType} onValueChange={handleTypeChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCOPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {scopeType === "SUBCATEGORY" && (
            <div className="space-y-2">
              <Label>Sub-category</Label>
              <ComboboxSelect
                className="w-full"
                value={scopeId}
                options={subcategoryOptions}
                onValueChange={(value) => onScopeChange(scopeType, value)}
              />
            </div>
          )}

          {scopeType === "PRODUCT" && (
            <div className="space-y-2">
              <Label>Product</Label>
              <ComboboxSelect
                className="w-full"
                value={scopeId}
                options={productOptions}
                onValueChange={(value) => onScopeChange(scopeType, value)}
              />
            </div>
          )}

          {scopeType === "VARIANT" && (
            <div className="space-y-2">
              <Label>Product</Label>
              <ComboboxSelect
                className="w-full"
                value={productForVariant}
                options={productOptions}
                onValueChange={(value) => {
                  setProductForVariant(value);
                  onScopeChange(scopeType, "");
                }}
              />
            </div>
          )}

          {scopeType === "VARIANT" && (
            <div className="space-y-2 sm:col-span-2">
              <Label>Variant</Label>
              <ComboboxSelect
                className="w-full"
                value={scopeId}
                options={variantOptions}
                onValueChange={(value) => onScopeChange(scopeType, value)}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default ScopeSelector;
