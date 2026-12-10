import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Calculator, Info, RefreshCw } from "lucide-react";
import type {
  ConfirmedDefaults,
  PricingImpactResult,
} from "@/lib/axios/pricing-configurator-API";
import { ConfirmDefaultsChecklist } from "./confirm-defaults-checklist";

type ReviewImpactTabProps = {
  affectedProductsCount?: number;
  impact?: PricingImpactResult | null;
  isImpactLoading?: boolean;
  onRunImpact: () => void;
  confirmedDefaults: ConfirmedDefaults;
  onConfirmedDefaultsChange: (value: ConfirmedDefaults) => void;
  onConfirmDefaults: () => void;
  isConfirming?: boolean;
  disabled?: boolean;
};

const formatCurrency = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })}`;

export function ReviewImpactTab({
  affectedProductsCount,
  impact,
  isImpactLoading,
  onRunImpact,
  confirmedDefaults,
  onConfirmedDefaultsChange,
  onConfirmDefaults,
  isConfirming,
  disabled,
}: ReviewImpactTabProps) {
  const count = impact?.affectedProductsCount ?? affectedProductsCount;
  const samples = impact?.samples ?? [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Affected products</CardDescription>
            <CardTitle className="text-3xl">
              {count != null ? Number(count).toLocaleString("en-IN") : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Products that will be recalculated when this configuration is saved.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unchanged</CardDescription>
            <CardTitle className="text-3xl">
              {impact?.unchangedProductsCount != null
                ? Number(impact.unchangedProductsCount).toLocaleString("en-IN")
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Products whose price is expected to stay the same.
            </p>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardDescription>Impact preview</CardDescription>
            <CardTitle className="text-base">
              {impact ? "Calculated" : "Not calculated yet"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              size="sm"
              onClick={onRunImpact}
              disabled={isImpactLoading || disabled}
            >
              {isImpactLoading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="mr-2 h-4 w-4" />
              )}
              {isImpactLoading ? "Calculating..." : "Calculate impact"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Before / after sample</CardTitle>
          <CardDescription>
            A small sample of products to sanity-check the recalculation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {samples.length === 0 ? (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>No sample loaded</AlertTitle>
              <AlertDescription>
                Run the impact calculation to preview how existing product prices will change.
              </AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead className="text-right">Before</TableHead>
                  <TableHead className="text-right">After</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {samples.map((sample, index) => {
                  const delta = sample.afterPrice - sample.beforePrice;
                  return (
                    <TableRow key={sample.productId ?? `${index}`}>
                      <TableCell>{sample.productTitle ?? "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {sample.skuNo ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(sample.beforePrice)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(sample.afterPrice)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={delta > 0 ? "default" : delta < 0 ? "secondary" : "outline"}
                        >
                          {delta > 0 ? "+" : ""}
                          {formatCurrency(delta)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ConfirmDefaultsChecklist
        value={confirmedDefaults}
        onChange={onConfirmedDefaultsChange}
        onConfirm={onConfirmDefaults}
        isSubmitting={isConfirming}
        disabled={disabled}
      />
    </div>
  );
}

export default ReviewImpactTab;
