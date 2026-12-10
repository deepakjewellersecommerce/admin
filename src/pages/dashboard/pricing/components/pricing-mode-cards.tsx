import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Coins, Layers3, Tag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PricingMode } from "@/lib/axios/pricing-configurator-API";

type PricingModeCardsProps = {
  value: PricingMode;
  onChange: (mode: PricingMode) => void;
  disabled?: boolean;
};

type ModeCard = {
  mode: PricingMode;
  title: string;
  description: string;
  formula: string;
  example: string;
  icon: LucideIcon;
};

const MODE_CARDS: ModeCard[] = [
  {
    mode: "SUBCATEGORY_DYNAMIC",
    title: "Dynamic metal rate",
    description:
      "Price follows the live metal rate with configurable making, wastage and GST components.",
    formula: "(net weight × metal rate) + making + wastage + GST",
    example: "10 g × ₹6,200/g = ₹62,000 → +15% making +5% wastage +3% GST = ₹75,868",
    icon: Coins,
  },
  {
    mode: "WEIGHT_BAND_SLAB",
    title: "Weight-band slabs",
    description:
      "Each gram range has its own rate per gram, making charge and wastage configuration.",
    formula: "matched slab rate × weight + slab making + wastage + flat add-on",
    example: "4.2 g in the 3–5 g slab at ₹650/g = ₹2,730 + making + GST",
    icon: Layers3,
  },
  {
    mode: "STATIC_PRICE",
    title: "Fixed MRP",
    description:
      "A fixed selling price that does not move with the metal rate. Stored as STATIC_PRICE.",
    formula: "fixed MRP (no metal-rate recalculation)",
    example: "₹24,999 stays ₹24,999 regardless of the current gold rate",
    icon: Tag,
  },
];

export function PricingModeCards({ value, onChange, disabled }: PricingModeCardsProps) {
  const isCustomDynamic = value === "CUSTOM_DYNAMIC";
  const selectedMode = isCustomDynamic ? "SUBCATEGORY_DYNAMIC" : value;

  return (
    <div className="space-y-3">
      <div className="grid gap-4 md:grid-cols-3">
        {MODE_CARDS.map((card) => {
          const selected = selectedMode === card.mode;
          const Icon = card.icon;
          return (
            <button
              key={card.mode}
              type="button"
              disabled={disabled}
              onClick={() => onChange(card.mode)}
              className={cn(
                "group relative flex h-full flex-col rounded-lg border p-4 text-left transition-all",
                selected
                  ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary"
                  : "hover:border-primary/50 hover:bg-muted/40",
                disabled && "cursor-not-allowed opacity-60"
              )}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="rounded-md bg-muted p-2 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                {selected ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : (
                  <Badge variant="outline">Select</Badge>
                )}
              </div>
              <p className="font-semibold">{card.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{card.description}</p>
              <div className="mt-3 rounded-md bg-muted/60 p-2 font-mono text-xs">
                {card.formula}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{card.example}</p>
              {card.mode === "STATIC_PRICE" && isCustomDynamic && (
                <p className="mt-2 text-xs font-medium text-amber-600">
                  This scope currently stores a custom dynamic override.
                </p>
              )}
            </button>
          );
        })}
      </div>
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">How modes combine</CardTitle>
          <CardDescription>
            Product or variant scopes may use <span className="font-medium">CUSTOM_DYNAMIC</span>{" "}
            to override an inherited dynamic configuration. The three cards above set the base
            mode for the selected scope.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export default PricingModeCards;
