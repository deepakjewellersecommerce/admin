import type { ConfirmedDefaults } from "@/lib/axios/pricing-configurator-API";

export type DefaultConfirmationKey =
  | "makingCharges"
  | "wastage"
  | "gst"
  | "rounding"
  | "rateSource"
  | "weightBands"
  | "meltValueFloor";

export type DefaultConfirmationItem = {
  key: DefaultConfirmationKey;
  label: string;
  detail: string;
};

export const DEFAULT_CONFIRMATION_ITEMS: DefaultConfirmationItem[] = [
  {
    key: "makingCharges",
    label: "Making charges",
    detail: "Seed value is 15% of metal cost, but the meeting notes mention 50%.",
  },
  {
    key: "wastage",
    label: "Wastage",
    detail: "Currently seeded at 5% of metal cost.",
  },
  {
    key: "gst",
    label: "GST",
    detail: "Currently seeded at 3%.",
  },
  {
    key: "rounding",
    label: "Rounding rule",
    detail: "Default is nearest rupee; confirm before invoicing.",
  },
  {
    key: "rateSource",
    label: "Metal rate source",
    detail: "AUTO (MCX/API) versus MANUAL admin-entered rate.",
  },
  {
    key: "weightBands",
    label: "Weight-band boundaries",
    detail: "Confirm the gram boundaries and slab rates.",
  },
  {
    key: "meltValueFloor",
    label: "Melt-value floor / minimum sale price",
    detail: "Confirm the minimum acceptable resale value.",
  },
];

export function getUnconfirmedDefaults(
  confirmed?: ConfirmedDefaults | null
): DefaultConfirmationItem[] {
  return DEFAULT_CONFIRMATION_ITEMS.filter((item) => !confirmed?.[item.key]);
}
