/**
 * Pricing Configurator & Hot-Swap React Query Hooks
 * Provides data-access hooks for the unified pricing configurator and the
 * hot-swap policy console.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import pricingConfiguratorAPI, {
  type ConfirmDefaultsPayload,
  type FreezeComponentPayload,
  type HotSwapEventListParams,
  type HotSwapPolicy,
  type HotSwapPolicyListParams,
  type HotSwapPolicyPayload,
  type HotSwapSimulationInput,
  type PricingConfig,
  type PricingImpactResult,
  type PricingPreviewInput,
  type PricingPreviewResult,
  type PricingMode,
  type PricingScope,
  type RatePolicy,
  type SavePricingConfigPayload,
  type WeightBand,
} from "../axios/pricing-configurator-API";

const errorMessage = (error: any, fallback: string) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

/** Unwrap the common `{ status, data }` envelope used by the backend. */
export const unwrapPricingPayload = (response: any) => {
  return response?.data?.data ?? response?.data ?? response;
};

const normalizeWeightBands = (bands: unknown): WeightBand[] => {
  if (!Array.isArray(bands)) return [];
  return bands.map((band: any) => ({
    minGrams: Number(band?.minGrams ?? 0),
    maxGrams: band?.maxGrams == null ? null : Number(band.maxGrams),
    ratePerGram: Number(band?.ratePerGram ?? 0),
    makingChargeMode: band?.makingChargeMode ?? "PERCENT_OF_METAL",
    makingChargeValue: Number(band?.makingChargeValue ?? 0),
    wastagePercent: Number(band?.wastagePercent ?? 0),
    flatAddOn: Number(band?.flatAddOn ?? 0),
    label: band?.label ?? "",
  }));
};

export const normalizePricingConfig = (
  response: any,
  fallbackScope: PricingScope
): PricingConfig | null => {
  const raw = unwrapPricingPayload(response)?.config ?? unwrapPricingPayload(response);
  if (!raw || typeof raw !== "object") return null;

  return {
    scopeType: raw.scopeType ?? fallbackScope.scopeType,
    scopeId: raw.scopeId ?? fallbackScope.scopeId,
    scopeName: raw.scopeName,
    pricingMode: raw.pricingMode ?? "SUBCATEGORY_DYNAMIC",
    isInherited: Boolean(raw.isInherited ?? raw.inherited),
    isOverride: Boolean(raw.isOverride ?? raw.isCustomOverride),
    parent: raw.parent ?? null,
    ratePolicy: {
      source: raw.ratePolicy?.source ?? "AUTO",
      manualRatePerGram: raw.ratePolicy?.manualRatePerGram ?? null,
      rateLockMinutes: raw.ratePolicy?.rateLockMinutes ?? 0,
      confirmedBy: raw.ratePolicy?.confirmedBy ?? null,
      confirmedAt: raw.ratePolicy?.confirmedAt ?? null,
      lastUpdated: raw.ratePolicy?.lastUpdated ?? null,
      currentRatePerGram: raw.ratePolicy?.currentRatePerGram ?? null,
      currentRateSource: raw.ratePolicy?.currentRateSource ?? null,
      historyHref: raw.ratePolicy?.historyHref,
    },
    fixedMrp: raw.fixedMrp ?? null,
    weightBands: normalizeWeightBands(raw.weightBands),
    rounding: {
      mode: raw.rounding?.mode ?? "NEAREST_RUPEE",
      confirmed: Boolean(raw.rounding?.confirmed),
    },
    components: Array.isArray(raw.components) ? raw.components : [],
    affectedProductsCount: raw.affectedProductsCount,
    confirmedDefaults: raw.confirmedDefaults ?? {},
    unconfirmedDefaults: Array.isArray(raw.unconfirmedDefaults)
      ? raw.unconfirmedDefaults
      : [],
    updatedAt: raw.updatedAt ?? null,
    updatedBy: raw.updatedBy ?? null,
  };
};

export const normalizePolicyList = (response: any): HotSwapPolicy[] => {
  const raw = unwrapPricingPayload(response);
  const list = Array.isArray(raw)
    ? raw
    : raw?.items ?? raw?.policies ?? raw?.results ?? [];
  return Array.isArray(list) ? list : [];
};

export const normalizeEventList = (response: any): any[] => {
  const raw = unwrapPricingPayload(response);
  const list = Array.isArray(raw)
    ? raw
    : raw?.items ?? raw?.events ?? raw?.results ?? [];
  return Array.isArray(list) ? list : [];
};

const invalidateConfigurator = (
  queryClient: ReturnType<typeof useQueryClient>
) => {
  queryClient.invalidateQueries({ queryKey: ["pricingConfigurator"] });
  queryClient.invalidateQueries({ queryKey: ["productPricing"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
};

// ---------------------------------------------------------------------------
// Pricing config
// ---------------------------------------------------------------------------

export const useGetPricingConfig = (scope: PricingScope, enabled = true) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "config", scope.scopeType, scope.scopeId],
    queryFn: async () =>
      normalizePricingConfig(
        await pricingConfiguratorAPI.getPricingConfig(scope),
        scope
      ),
    enabled: enabled && Boolean(scope.scopeId),
    staleTime: 60 * 1000,
    retry: false,
  });
};

export const useSavePricingConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SavePricingConfigPayload) =>
      pricingConfiguratorAPI.savePricingConfig(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Pricing configuration saved");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to save pricing configuration")),
  });
};

export const useGetWeightBands = (scope: PricingScope, enabled = true) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "weightBands", scope.scopeType, scope.scopeId],
    queryFn: async () => {
      const response = await pricingConfiguratorAPI.getWeightBands(scope);
      const raw = unwrapPricingPayload(response);
      return normalizeWeightBands(raw?.weightBands ?? raw?.bands ?? raw);
    },
    enabled: enabled && Boolean(scope.scopeId),
    staleTime: 60 * 1000,
    retry: false,
  });
};

export const useSaveWeightBands = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PricingScope & { weightBands: WeightBand[] }) =>
      pricingConfiguratorAPI.saveWeightBands(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Weight bands saved");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to save weight bands")),
  });
};

export const useGetRatePolicy = (scope: PricingScope, enabled = true) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "ratePolicy", scope.scopeType, scope.scopeId],
    queryFn: async () => {
      const response = await pricingConfiguratorAPI.getRatePolicy(scope);
      const raw = unwrapPricingPayload(response);
      return (raw?.ratePolicy ?? raw ?? {}) as RatePolicy;
    },
    enabled: enabled && Boolean(scope.scopeId),
    staleTime: 60 * 1000,
    retry: false,
  });
};

export const useSaveRatePolicy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PricingScope & { ratePolicy: RatePolicy }) =>
      pricingConfiguratorAPI.saveRatePolicy(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Metal rate policy saved");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to save metal rate policy")),
  });
};

export const usePreviewPricing = () => {
  return useMutation({
    mutationFn: async (payload: PricingPreviewInput) => {
      const response = await pricingConfiguratorAPI.previewPricing(payload);
      const raw = unwrapPricingPayload(response);
      return (raw?.preview ?? raw) as PricingPreviewResult;
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to compute price preview")),
  });
};

export const useGetPricingImpact = () => {
  return useMutation({
    mutationFn: async (
      payload: PricingScope & { pricingMode?: PricingMode; fixedMrp?: number | null }
    ) => {
      const response = await pricingConfiguratorAPI.getPricingImpact(payload);
      const raw = unwrapPricingPayload(response);
      return (raw?.impact ?? raw) as PricingImpactResult;
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to load pricing impact")),
  });
};

export const useConfirmPricingDefaults = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ConfirmDefaultsPayload) =>
      pricingConfiguratorAPI.confirmPricingDefaults(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Default pricing values recorded as confirmed");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to confirm defaults")),
  });
};

export const useGetFreezeHistory = (
  scope: PricingScope,
  enabled = true
) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "freezeHistory", scope.scopeType, scope.scopeId],
    queryFn: async () => {
      const response = await pricingConfiguratorAPI.getFreezeHistory(scope);
      const raw = unwrapPricingPayload(response);
      return (raw?.freezeHistory ?? raw?.items ?? raw ?? []) as any[];
    },
    enabled: enabled && Boolean(scope.scopeId),
    staleTime: 30 * 1000,
    retry: false,
  });
};

export const useFreezePricingComponent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: FreezeComponentPayload) =>
      pricingConfiguratorAPI.freezePricingComponent(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Component frozen at the current value");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to freeze component")),
  });
};

export const useUnfreezePricingComponent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PricingScope & { componentKey: string; reason?: string }) =>
      pricingConfiguratorAPI.unfreezePricingComponent(payload),
    onSuccess: () => {
      invalidateConfigurator(queryClient);
      toast.success("Component unfrozen");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to unfreeze component")),
  });
};

// ---------------------------------------------------------------------------
// Hot-swap policies
// ---------------------------------------------------------------------------

export const useGetHotSwapPolicies = (
  params: HotSwapPolicyListParams = {},
  enabled = true
) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "hotSwapPolicies", params],
    queryFn: async () =>
      normalizePolicyList(await pricingConfiguratorAPI.getHotSwapPolicies(params)),
    enabled,
    staleTime: 30 * 1000,
    retry: false,
  });
};

export const useCreateHotSwapPolicy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: HotSwapPolicyPayload) =>
      pricingConfiguratorAPI.createHotSwapPolicy(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricingConfigurator", "hotSwapPolicies"] });
      toast.success("Hot-swap policy created");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to create hot-swap policy")),
  });
};

export const useUpdateHotSwapPolicy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<HotSwapPolicyPayload> }) =>
      pricingConfiguratorAPI.updateHotSwapPolicy(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricingConfigurator", "hotSwapPolicies"] });
      toast.success("Hot-swap policy updated");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to update hot-swap policy")),
  });
};

export const useDeleteHotSwapPolicy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pricingConfiguratorAPI.deleteHotSwapPolicy(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pricingConfigurator", "hotSwapPolicies"] });
      toast.success("Hot-swap policy deactivated");
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to deactivate hot-swap policy")),
  });
};

export const useSimulateHotSwap = () => {
  return useMutation({
    mutationFn: async (payload: HotSwapSimulationInput) => {
      const response = await pricingConfiguratorAPI.simulateHotSwap(payload);
      const raw = unwrapPricingPayload(response);
      return (raw?.simulation ?? raw) as import("../axios/pricing-configurator-API").HotSwapSimulationResult;
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Failed to simulate hot-swap")),
  });
};

export const useGetHotSwapEvents = (
  params: HotSwapEventListParams = {},
  enabled = true
) => {
  return useQuery({
    queryKey: ["pricingConfigurator", "hotSwapEvents", params],
    queryFn: async () =>
      normalizeEventList(await pricingConfiguratorAPI.getHotSwapEvents(params)),
    enabled,
    staleTime: 30 * 1000,
    retry: false,
  });
};
