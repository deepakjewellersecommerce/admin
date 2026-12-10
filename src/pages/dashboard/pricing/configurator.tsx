/**
 * Unified Pricing Configurator
 * /dashboard/pricing/configurator
 *
 * Configures dynamic metal rate, weight-band slabs, and fixed MRP for a
 * sub-category, product, or variant scope with inheritance, preview, impact,
 * and a confirmation checklist.
 */

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Layers3,
  ListChecks,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { useCan } from "@/hooks/use-can";
import {
  useConfirmPricingDefaults,
  useFreezePricingComponent,
  useGetPricingConfig,
  useGetPricingImpact,
  useSavePricingConfig,
  useUnfreezePricingComponent,
} from "@/lib/react-query/pricing-configurator-query";
import type {
  ConfirmedDefaults,
  PricingComponentConfig,
  PricingImpactResult,
  PricingMode,
  PricingScopeType,
  RatePolicy,
  RoundingPolicy,
  WeightBand,
} from "@/lib/axios/pricing-configurator-API";
import { ScopeSelector } from "./components/scope-selector";
import { InheritanceBanner } from "./components/inheritance-banner";
import { UnconfirmedDefaultsBanner } from "./components/unconfirmed-defaults-banner";
import { PricingModeCards } from "./components/pricing-mode-cards";
import { RatePolicyCard } from "./components/rate-policy-card";
import { WeightBandTable, validateWeightBands } from "./components/weight-band-table";
import { ComponentsTab } from "./components/components-tab";
import { ReviewImpactTab } from "./components/review-impact-tab";
import { ImpactPreviewDialog } from "./components/impact-preview-dialog";

const DEFAULT_RATE_POLICY: RatePolicy = {
  source: "AUTO",
  manualRatePerGram: null,
  rateLockMinutes: 0,
};

const DEFAULT_ROUNDING: RoundingPolicy = {
  mode: "NEAREST_RUPEE",
  confirmed: false,
};

function isScopeType(value: string | null): value is PricingScopeType {
  return value === "SUBCATEGORY" || value === "PRODUCT" || value === "VARIANT";
}

export default function PricingConfiguratorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useCan();

  const scopeTypeParam = searchParams.get("scopeType");
  const scopeType: PricingScopeType = isScopeType(scopeTypeParam)
    ? scopeTypeParam
    : "SUBCATEGORY";
  const scopeId = searchParams.get("scopeId") ?? "";
  const scope = useMemo(() => ({ scopeType, scopeId }), [scopeType, scopeId]);

  const canEditComponents = can("pricing.edit_components");
  const canEditRates = can("pricing.edit_rates");
  const canEditWeightBands = can("pricing.edit_weight_bands");
  const canFreeze = can("pricing.freeze");
  const canCustomize = canEditComponents;

  const {
    data: config,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useGetPricingConfig(scope, Boolean(scopeId));

  const saveConfig = useSavePricingConfig();
  const impactMutation = useGetPricingImpact();
  const confirmDefaultsMutation = useConfirmPricingDefaults();
  const freezeMutation = useFreezePricingComponent();
  const unfreezeMutation = useUnfreezePricingComponent();

  const [pricingMode, setPricingMode] = useState<PricingMode>("SUBCATEGORY_DYNAMIC");
  const [fixedMrp, setFixedMrp] = useState<number>(0);
  const [ratePolicy, setRatePolicy] = useState<RatePolicy>(DEFAULT_RATE_POLICY);
  const [weightBands, setWeightBands] = useState<WeightBand[]>([]);
  const [rounding, setRounding] = useState<RoundingPolicy>(DEFAULT_ROUNDING);
  const [components, setComponents] = useState<PricingComponentConfig[]>([]);
  const [confirmedDefaults, setConfirmedDefaults] = useState<ConfirmedDefaults>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState("mode");
  const [impactDialogOpen, setImpactDialogOpen] = useState(false);
  const [impactResult, setImpactResult] = useState<PricingImpactResult | null>(null);
  const [isPreparingImpact, setIsPreparingImpact] = useState(false);

  useEffect(() => {
    if (!config) return;
    setPricingMode(config.pricingMode);
    setFixedMrp(config.fixedMrp ?? 0);
    setRatePolicy({ ...DEFAULT_RATE_POLICY, ...config.ratePolicy });
    setWeightBands(config.weightBands);
    setRounding({ ...DEFAULT_ROUNDING, ...config.rounding });
    setComponents(config.components);
    setConfirmedDefaults(config.confirmedDefaults ?? {});
    setHasUnsavedChanges(false);
  }, [config]);

  const handleScopeChange = (nextType: PricingScopeType, nextId: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("scopeType", nextType);
    if (nextId) {
      params.set("scopeId", nextId);
    } else {
      params.delete("scopeId");
    }
    setSearchParams(params, { replace: true });
    setHasUnsavedChanges(false);
    setImpactResult(null);
  };

  const markDirty = () => setHasUnsavedChanges(true);

  const handleModeChange = (mode: PricingMode) => {
    setPricingMode(mode);
    markDirty();
  };

  const handleCustomize = () => {
    setPricingMode("CUSTOM_DYNAMIC");
    markDirty();
    toast.success("Parent configuration cloned. Save to create a custom override.");
  };

  const handleRateChange = (patch: Partial<RatePolicy>) => {
    setRatePolicy((current) => ({ ...current, ...patch }));
    markDirty();
  };

  const handleWeightBandsChange = (bands: WeightBand[]) => {
    setWeightBands(bands);
    markDirty();
  };

  const handleComponentsChange = (next: PricingComponentConfig[]) => {
    setComponents(next);
    markDirty();
  };

  const handleFreeze = (componentKey: string) => {
    freezeMutation.mutate(
      { ...scope, componentKey },
      { onSuccess: () => refetch() }
    );
  };

  const handleUnfreeze = (componentKey: string) => {
    unfreezeMutation.mutate(
      { ...scope, componentKey },
      { onSuccess: () => refetch() }
    );
  };

  const runImpact = () => {
    impactMutation.mutate(
      { ...scope, pricingMode, fixedMrp },
      { onSuccess: (result) => setImpactResult(result) }
    );
  };

  const requestSave = async () => {
    const bandErrors = validateWeightBands(weightBands);
    if (pricingMode === "WEIGHT_BAND_SLAB" && bandErrors.length > 0) {
      toast.error("Fix the weight-band validation errors before saving.");
      return;
    }

    setImpactDialogOpen(true);
    setIsPreparingImpact(true);
    try {
      const result = await impactMutation.mutateAsync({
        ...scope,
        pricingMode,
        fixedMrp,
      });
      setImpactResult(result);
    } catch {
      setImpactResult(null);
    } finally {
      setIsPreparingImpact(false);
    }
  };

  const confirmSave = () => {
    saveConfig.mutate(
      {
        ...scope,
        pricingMode: pricingMode === "CUSTOM_DYNAMIC" ? "CUSTOM_DYNAMIC" : pricingMode,
        fixedMrp,
        rounding,
        ratePolicy,
        weightBands,
        components,
        confirmedDefaults,
      },
      {
        onSuccess: () => {
          setImpactDialogOpen(false);
          setHasUnsavedChanges(false);
          refetch();
        },
      }
    );
  };

  const handleConfirmDefaults = () => {
    confirmDefaultsMutation.mutate(
      {
        ...scope,
        confirmedDefaults: {
          ...confirmedDefaults,
          confirmedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          refetch();
        },
      }
    );
  };

  const isProductScope = scope.scopeType !== "SUBCATEGORY";
  const isInherited =
    config?.isInherited ?? (isProductScope && pricingMode === "SUBCATEGORY_DYNAMIC");
  const componentsEditable =
    canEditComponents &&
    (!isProductScope || pricingMode === "CUSTOM_DYNAMIC" || pricingMode === "WEIGHT_BAND_SLAB");

  const rateSourceConfirmed = Boolean(confirmedDefaults.rateSource);
  const scopeLabel = config?.scopeName;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <SlidersHorizontal className="h-6 w-6" />
            Pricing Configurator
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure pricing modes, metal rate policy, weight bands, components, and impact in
            one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={!scopeId || isFetching}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={requestSave} disabled={!scopeId || !canEditComponents || saveConfig.isPending}>
            <Save className="mr-2 h-4 w-4" />
            {saveConfig.isPending ? "Saving..." : "Save configuration"}
          </Button>
        </div>
      </div>

      <ScopeSelector
        scopeType={scopeType}
        scopeId={scopeId}
        onScopeChange={handleScopeChange}
        scopeLabel={scopeLabel}
      />

      {!scopeId ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Layers3 className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">Select a scope to begin</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Pick a sub-category, product, or variant above. Child scopes inherit the parent
              configuration until a custom override is created.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <InheritanceBanner
            config={config ?? null}
            scopeLabel={scopeLabel}
            canCustomize={isProductScope && isInherited && canCustomize}
            isCustomizing={false}
            onCustomize={handleCustomize}
          />

          <UnconfirmedDefaultsBanner
            confirmedDefaults={confirmedDefaults}
            onReview={() => setActiveTab("review")}
          />

          {isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Could not load configuration</AlertTitle>
              <AlertDescription>
                The pricing configuration for this scope could not be loaded. You can still
                prepare the form; saving will retry the API.
              </AlertDescription>
            </Alert>
          )}

          {hasUnsavedChanges && (
            <div className="flex items-center gap-2 text-sm text-amber-600">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Unsaved changes
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="mode">
                  <Coins className="mr-2 h-4 w-4" />
                  Mode
                </TabsTrigger>
                <TabsTrigger value="rate">
                  <Tag className="mr-2 h-4 w-4" />
                  Metal rate
                </TabsTrigger>
                <TabsTrigger value="bands">
                  <Layers3 className="mr-2 h-4 w-4" />
                  Weight bands
                  {weightBands.length > 0 && (
                    <Badge variant="secondary" className="ml-2 text-[10px]">
                      {weightBands.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="components">
                  <ListChecks className="mr-2 h-4 w-4" />
                  Components
                </TabsTrigger>
                <TabsTrigger value="review">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Review & impact
                </TabsTrigger>
              </TabsList>

              <TabsContent value="mode" className="space-y-4">
                <PricingModeCards
                  value={pricingMode}
                  onChange={handleModeChange}
                  disabled={!canEditComponents}
                />

                {pricingMode === "STATIC_PRICE" && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Fixed MRP</CardTitle>
                      <CardDescription>
                        The fixed selling price used when the mode is STATIC_PRICE.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Label>MRP (₹)</Label>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={fixedMrp}
                        onChange={(e) => {
                          setFixedMrp(Number(e.target.value) || 0);
                          markDirty();
                        }}
                        disabled={!canEditComponents}
                        className="mt-2 max-w-[220px]"
                      />
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle>Rounding rule</CardTitle>
                    <CardDescription>
                      Applied to the final computed selling price.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="max-w-[260px] space-y-2">
                      <Label>Mode</Label>
                      <Select
                        value={rounding.mode}
                        onValueChange={(value) => {
                          setRounding({ ...rounding, mode: value as RoundingPolicy["mode"] });
                          markDirty();
                        }}
                        disabled={!canEditComponents}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NEAREST_RUPEE">Nearest rupee</SelectItem>
                          <SelectItem value="UP_TO_RUPEE">Round up to rupee</SelectItem>
                          <SelectItem value="NONE">No rounding</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="rate">
                <RatePolicyCard
                  ratePolicy={ratePolicy}
                  onChange={handleRateChange}
                  sourceConfirmed={rateSourceConfirmed}
                  disabled={!canEditRates}
                />
              </TabsContent>

              <TabsContent value="bands">
                <WeightBandTable
                  bands={weightBands}
                  onChange={handleWeightBandsChange}
                  rounding={rounding}
                  metalRatePerGram={ratePolicy.currentRatePerGram ?? undefined}
                  disabled={!canEditWeightBands}
                />
              </TabsContent>

              <TabsContent value="components">
                <ComponentsTab
                  components={components}
                  onChange={handleComponentsChange}
                  canEdit={componentsEditable}
                  isInherited={isInherited}
                  onFreeze={canFreeze ? handleFreeze : undefined}
                  onUnfreeze={canFreeze ? handleUnfreeze : undefined}
                  isBusy={freezeMutation.isPending || unfreezeMutation.isPending}
                />
              </TabsContent>

              <TabsContent value="review">
                <ReviewImpactTab
                  affectedProductsCount={config?.affectedProductsCount}
                  impact={impactResult}
                  isImpactLoading={impactMutation.isPending}
                  onRunImpact={runImpact}
                  confirmedDefaults={confirmedDefaults}
                  onConfirmedDefaultsChange={(value) => {
                    setConfirmedDefaults(value);
                    markDirty();
                  }}
                  onConfirmDefaults={handleConfirmDefaults}
                  isConfirming={confirmDefaultsMutation.isPending}
                  disabled={!canEditComponents}
                />
              </TabsContent>
            </Tabs>
          )}
        </>
      )}

      <ImpactPreviewDialog
        open={impactDialogOpen}
        onOpenChange={setImpactDialogOpen}
        impact={impactResult}
        isLoading={isPreparingImpact}
        isSaving={saveConfig.isPending}
        onConfirm={confirmSave}
      />
    </div>
  );
}
