/**
 * Pricing Configurator & Hot-Swap API Service
 * Handles the unified pricing configurator endpoints under /api/admin/pricing/*
 * and the hot-swap policy endpoints under /api/admin/hot-swap*.
 *
 * These mirror the Phase 4 contract in FEATURE_PLAN.md §4.3.4.
 */

import instance from "./instance";

// ---------------------------------------------------------------------------
// Shared enums & primitives
// ---------------------------------------------------------------------------

export type PricingScopeType = "SUBCATEGORY" | "PRODUCT" | "VARIANT";

export type PricingMode =
  | "SUBCATEGORY_DYNAMIC"
  | "CUSTOM_DYNAMIC"
  | "WEIGHT_BAND_SLAB"
  | "STATIC_PRICE";

export type RateSource = "AUTO" | "MANUAL";

export type RoundingMode = "NEAREST_RUPEE" | "UP_TO_RUPEE" | "NONE";

export type MakingChargeMode = "PERCENT_OF_METAL" | "FIXED";

export type HotSwapScope = "GLOBAL" | "ITEM" | "CATEGORY" | "PRODUCT";

export type HeavierAction = "DISPATCH_NO_CHARGE" | "REQUIRE_APPROVAL";

export type LighterAction = "REFUND_DELTA" | "FULL_REFUND" | "REQUIRE_APPROVAL";

export type RefundMode = "GATEWAY" | "STORE_CREDIT" | "MANUAL";

export type PricingCalculationType = "PER_GRAM" | "PERCENTAGE" | "FIXED";

export interface PricingScope {
  scopeType: PricingScopeType;
  scopeId: string;
}

export interface PricingScopeRef {
  scopeType: PricingScopeType | "CATEGORY" | "GLOBAL" | "ITEM";
  scopeId: string | null;
  name?: string;
}

export interface RatePolicy {
  source: RateSource;
  manualRatePerGram?: number | null;
  rateLockMinutes?: number;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
  lastUpdated?: string | null;
  currentRatePerGram?: number | null;
  currentRateSource?: string | null;
  historyHref?: string;
}

export interface WeightBand {
  minGrams: number;
  maxGrams: number | null;
  ratePerGram: number;
  makingChargeMode: MakingChargeMode;
  makingChargeValue: number;
  wastagePercent: number;
  flatAddOn: number;
  label?: string;
}

export interface RoundingPolicy {
  mode: RoundingMode;
  confirmed: boolean;
}

export interface PricingComponentConfig {
  _id?: string;
  componentId?: string;
  componentKey: string;
  componentName: string;
  calculationType: PricingCalculationType;
  value: number;
  percentageOf?: "metalCost" | "subtotal";
  metalPriceMode?: RateSource | null;
  manualMetalPrice?: number | null;
  isActive?: boolean;
  isVisible?: boolean;
  sortOrder?: number;
  isFrozen?: boolean;
  frozenValue?: number | null;
  frozenAt?: string | null;
  metalRateAtFreeze?: number | null;
  freezeReason?: string | null;
  frozenBy?: string | null;
  originalCalculationType?: string | null;
  originalValue?: number | null;
}

export interface ConfirmedDefaults {
  makingCharges?: boolean;
  wastage?: boolean;
  gst?: boolean;
  rounding?: boolean;
  rateSource?: boolean;
  weightBands?: boolean;
  meltValueFloor?: boolean;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
}

export interface PricingConfig {
  scopeType: PricingScopeType;
  scopeId: string;
  scopeName?: string;
  pricingMode: PricingMode;
  isInherited: boolean;
  isOverride: boolean;
  parent?: PricingScopeRef | null;
  ratePolicy: RatePolicy;
  fixedMrp?: number | null;
  weightBands: WeightBand[];
  rounding: RoundingPolicy;
  components: PricingComponentConfig[];
  affectedProductsCount?: number;
  confirmedDefaults?: ConfirmedDefaults;
  unconfirmedDefaults?: string[];
  updatedAt?: string | null;
  updatedBy?: string | null;
}

export interface SavePricingConfigPayload extends PricingScope {
  pricingMode?: PricingMode;
  fixedMrp?: number | null;
  rounding?: RoundingPolicy;
  ratePolicy?: RatePolicy;
  weightBands?: WeightBand[];
  components?: PricingComponentConfig[];
  confirmedDefaults?: ConfirmedDefaults;
}

export interface PricingPreviewInput extends PricingScope {
  sampleWeightGrams: number;
  metalRatePerGram?: number;
  pricingMode?: PricingMode;
  fixedMrp?: number | null;
  weightBands?: WeightBand[];
  components?: PricingComponentConfig[];
  rounding?: RoundingPolicy;
}

export interface PricingPreviewBreakdownRow {
  key: string;
  label: string;
  value: number;
  isFrozen?: boolean;
}

export interface PricingPreviewResult {
  sampleWeightGrams: number;
  metalRatePerGram: number;
  pricingMode: PricingMode;
  matchedBandLabel?: string | null;
  metalCost: number;
  components: PricingPreviewBreakdownRow[];
  subtotal: number;
  total: number;
  currency?: string;
}

export interface PricingImpactSample {
  productId?: string;
  productTitle?: string;
  skuNo?: string;
  beforePrice: number;
  afterPrice: number;
}

export interface PricingImpactResult {
  affectedProductsCount: number;
  unchangedProductsCount?: number;
  samples?: PricingImpactSample[];
}

export interface FreezeHistoryEntry {
  _id?: string;
  componentKey: string;
  action: "freeze" | "unfreeze";
  frozenValue?: number;
  previousValue?: number;
  metalRate?: number;
  reason?: string;
  adminId?: string;
  adminName?: string;
  timestamp: string;
}

export interface FreezeComponentPayload extends PricingScope {
  componentKey: string;
  reason?: string;
  frozenValue?: number | null;
}

export interface ConfirmDefaultsPayload extends PricingScope {
  confirmedDefaults: ConfirmedDefaults;
  note?: string;
}

// ---------------------------------------------------------------------------
// Hot-swap types
// ---------------------------------------------------------------------------

export interface HotSwapPolicy {
  _id: string;
  scope: HotSwapScope;
  scopeId: string | null;
  targetLabel?: string;
  tolerancePercent: number;
  toleranceMg: number;
  maxWeightDeltaG?: number;
  heavierAction: HeavierAction;
  lighterAction: LighterAction;
  refundMode: RefundMode;
  maxRefundAmount?: number;
  requiresApproval: boolean;
  isActive: boolean;
  effectiveFrom?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface HotSwapPolicyPayload {
  scope: HotSwapScope;
  scopeId?: string | null;
  tolerancePercent: number;
  toleranceMg: number;
  maxWeightDeltaG?: number;
  heavierAction: HeavierAction;
  lighterAction: LighterAction;
  refundMode: RefundMode;
  maxRefundAmount?: number;
  requiresApproval: boolean;
  isActive?: boolean;
  effectiveFrom?: string;
}

export interface HotSwapPolicyListParams {
  scope?: HotSwapScope;
  scopeId?: string;
  includeInactive?: boolean;
}

export interface HotSwapSimulationInput {
  originalWeightMg: number;
  siblingWeightMg: number;
  metalRatePerGram?: number;
  itemId?: string;
  categoryId?: string;
  productId?: string;
}

export interface HotSwapSimulationResult {
  originalWeightMg: number;
  siblingWeightMg: number;
  deltaMg: number;
  deltaPercent: number;
  resolvedPolicy: HotSwapPolicy | null;
  withinTolerance: boolean;
  action: HeavierAction | LighterAction | "NONE";
  refundAmount: number;
  requiresApproval: boolean;
  note?: string;
}

export interface HotSwapEvent {
  _id: string;
  originalTag?: string;
  siblingTag?: string;
  orderId?: string;
  orderNumber?: string;
  deltaMg?: number;
  deltaGrams?: number;
  action?: string;
  refundAmount?: number;
  refundMode?: RefundMode;
  approverId?: string;
  approverName?: string;
  status?: string;
  createdAt: string;
}

export interface HotSwapEventListParams {
  page?: number;
  limit?: number;
  scope?: HotSwapScope;
  scopeId?: string;
  productId?: string;
  orderId?: string;
  from?: string;
  to?: string;
}

// ---------------------------------------------------------------------------
// Pricing configurator endpoints
// ---------------------------------------------------------------------------

export const getPricingConfig = async (params: PricingScope) => {
  const response = await instance.get("/api/admin/pricing/config", { params });
  return response.data;
};

export const savePricingConfig = async (payload: SavePricingConfigPayload) => {
  const response = await instance.put("/api/admin/pricing/config", payload);
  return response.data;
};

export const getWeightBands = async (params: PricingScope) => {
  const response = await instance.get("/api/admin/pricing/weight-bands", { params });
  return response.data;
};

export const saveWeightBands = async (
  payload: PricingScope & { weightBands: WeightBand[] }
) => {
  const response = await instance.put("/api/admin/pricing/weight-bands", payload);
  return response.data;
};

export const getRatePolicy = async (params: PricingScope) => {
  const response = await instance.get("/api/admin/pricing/rate-policy", { params });
  return response.data;
};

export const saveRatePolicy = async (
  payload: PricingScope & { ratePolicy: RatePolicy }
) => {
  const response = await instance.put("/api/admin/pricing/rate-policy", payload);
  return response.data;
};

export const previewPricing = async (payload: PricingPreviewInput) => {
  const response = await instance.post("/api/admin/pricing/preview", payload);
  return response.data;
};

export const getPricingImpact = async (
  payload: PricingScope & { pricingMode?: PricingMode; fixedMrp?: number | null }
) => {
  const response = await instance.post("/api/admin/pricing/impact", payload);
  return response.data;
};

export const confirmPricingDefaults = async (payload: ConfirmDefaultsPayload) => {
  const response = await instance.post("/api/admin/pricing/confirm-defaults", payload);
  return response.data;
};

export const getFreezeHistory = async (
  params: PricingScope & { limit?: number }
) => {
  const response = await instance.get("/api/admin/pricing/freeze-history", { params });
  return response.data;
};

export const freezePricingComponent = async (payload: FreezeComponentPayload) => {
  const response = await instance.post("/api/admin/pricing/freeze", payload);
  return response.data;
};

export const unfreezePricingComponent = async (
  payload: PricingScope & { componentKey: string; reason?: string }
) => {
  const response = await instance.post("/api/admin/pricing/unfreeze", payload);
  return response.data;
};

// ---------------------------------------------------------------------------
// Hot-swap endpoints
// ---------------------------------------------------------------------------

export const getHotSwapPolicies = async (params: HotSwapPolicyListParams = {}) => {
  const response = await instance.get("/api/admin/hot-swap-policies", { params });
  return response.data;
};

export const createHotSwapPolicy = async (payload: HotSwapPolicyPayload) => {
  const response = await instance.post("/api/admin/hot-swap-policies", payload);
  return response.data;
};

export const updateHotSwapPolicy = async (
  id: string,
  payload: Partial<HotSwapPolicyPayload>
) => {
  const response = await instance.patch(`/api/admin/hot-swap-policies/${id}`, payload);
  return response.data;
};

export const deleteHotSwapPolicy = async (id: string) => {
  const response = await instance.delete(`/api/admin/hot-swap-policies/${id}`);
  return response.data;
};

export const simulateHotSwap = async (payload: HotSwapSimulationInput) => {
  const response = await instance.post("/api/admin/hot-swap/simulate", payload);
  return response.data;
};

export const getHotSwapEvents = async (params: HotSwapEventListParams = {}) => {
  const response = await instance.get("/api/admin/hot-swap/events", { params });
  return response.data;
};

export default {
  getPricingConfig,
  savePricingConfig,
  getWeightBands,
  saveWeightBands,
  getRatePolicy,
  saveRatePolicy,
  previewPricing,
  getPricingImpact,
  confirmPricingDefaults,
  getFreezeHistory,
  freezePricingComponent,
  unfreezePricingComponent,
  getHotSwapPolicies,
  createHotSwapPolicy,
  updateHotSwapPolicy,
  deleteHotSwapPolicy,
  simulateHotSwap,
  getHotSwapEvents,
};
