import type { InventoryNode, NodeOccupancy, StockBalance, StockMovement } from "@/lib/axios/warehouse-API";
import { unwrapWarehousePayload } from "@/lib/react-query/warehouse-query";

export const nodeId = (value?: string | InventoryNode | null): string => {
  if (!value) return "";
  return typeof value === "string" ? value : value._id;
};

export const nodeLabel = (value?: string | InventoryNode | null): string => {
  if (!value) return "—";
  if (typeof value === "string") return value;
  return value.code || value.name || value._id;
};

export const productLabel = (value?: StockBalance["product"] | StockMovement["product"]): string => {
  if (!value) return "—";
  if (typeof value === "string") return value;
  return value.productTitle || value.skuNo || value._id;
};

export const productSku = (value?: StockBalance["product"] | StockMovement["product"]): string => {
  if (!value || typeof value === "string") return "—";
  return value.skuNo || "—";
};

export const boxCode = (node?: InventoryNode | null): string => {
  if (!node) return "—";
  if (node.code) return node.code;
  if (node.boxNumber) return `BOX${node.boxNumber}`;
  return node.name || node._id;
};

export const boxTitle = (node?: InventoryNode | null): string => {
  if (!node) return "Box";
  if (node.boxNumber) return `BOX${node.boxNumber}`;
  return boxCode(node);
};

export const parentIdOf = (node?: InventoryNode | null): string => {
  if (!node?.parent) return "";
  return typeof node.parent === "string" ? node.parent : node.parent._id;
};

export const pathOf = (node?: InventoryNode | null): string => {
  if (!node) return "";
  if (node.pathLabel) return node.pathLabel;
  if (typeof node.parent !== "string" && node.parent?.pathLabel) {
    return `${node.parent.pathLabel} / ${node.name}`;
  }
  return node.name || node.code || "";
};

export const fmtDate = (value?: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const fmtShortDate = (value?: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const fmtCurrency = (value?: number | null): string => {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
};

export const fmtNumber = (value?: number | null): string => {
  if (value == null || Number.isNaN(Number(value))) return "0";
  return Number(value).toLocaleString("en-IN");
};

export const fmtWeight = (value?: number | null): string => {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return `${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })} g`;
};

export const getOccupancy = (node?: InventoryNode | null): Required<NodeOccupancy> => {
  const occupancy = node?.occupancy ?? node?.rollup?.occupancy ?? {};
  const usedSlots = Number(occupancy.usedSlots ?? node?.rollup?.pieces ?? node?.rollup?.quantity ?? 0);
  const maxSlots = Number(occupancy.maxSlots ?? node?.capacity?.maxSlots ?? 0);
  const usedWeightGrams = Number(
    occupancy.usedWeightGrams ?? node?.rollup?.totalNetWeight ?? node?.rollup?.netWeight ?? 0
  );
  const maxWeightGrams = Number(occupancy.maxWeightGrams ?? node?.capacity?.maxWeightGrams ?? 0);
  const percent =
    occupancy.percent != null
      ? Number(occupancy.percent)
      : maxSlots > 0
        ? Math.min(100, Math.round((usedSlots / maxSlots) * 100))
        : 0;
  return { usedSlots, maxSlots, usedWeightGrams, maxWeightGrams, percent };
};

export const flattenNodes = (nodes: InventoryNode[] = [], depth = 0): Array<InventoryNode & { depth: number }> => {
  return nodes.flatMap((node) => [
    { ...node, depth },
    ...flattenNodes(node.children ?? [], depth + 1),
  ]);
};

export const asNodeList = (raw: any): InventoryNode[] => {
  const payload = unwrapWarehousePayload(raw);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.nodes)) return payload.nodes;
  if (Array.isArray(payload?.tree)) return payload.tree;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export const asBalances = (raw: any): StockBalance[] => {
  const payload = unwrapWarehousePayload(raw);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.balances)) return payload.balances;
  return [];
};

export const asMovements = (raw: any): StockMovement[] => {
  const payload = unwrapWarehousePayload(raw);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.movements)) return payload.movements;
  return [];
};

export const asReport = (raw: any): Record<string, any> => {
  const payload = unwrapWarehousePayload(raw);
  return payload ?? {};
};

export const asPagination = (raw: any) => {
  const payload = unwrapWarehousePayload(raw);
  return payload?.pagination ?? payload?.meta ?? {};
};

export const movementTypeTone = (type?: string): string => {
  switch (type) {
    case "RECEIPT":
    case "INITIAL_PLACEMENT":
    case "RETURN":
    case "GATE_PASS_IN":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "SALE":
    case "GATE_PASS_OUT":
      return "bg-orange-50 text-orange-700 border-orange-200";
    case "ADJUSTMENT":
    case "AUDIT_CORRECTION":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "TRANSFER":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200";
  }
};
