import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowRight, Clock, History, TrendingUp } from "lucide-react";
import type { RatePolicy } from "@/lib/axios/pricing-configurator-API";

type RatePolicyCardProps = {
  ratePolicy: RatePolicy;
  onChange: (patch: Partial<RatePolicy>) => void;
  sourceConfirmed?: boolean;
  disabled?: boolean;
};

export function RatePolicyCard({
  ratePolicy,
  onChange,
  sourceConfirmed,
  disabled,
}: RatePolicyCardProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Metal rate policy
          </CardTitle>
          <CardDescription>
            Controls whether prices follow the automated MCX/API rate or a manual override.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Rate source</Label>
              <Select
                value={ratePolicy.source}
                onValueChange={(value) =>
                  onChange({
                    source: value as RatePolicy["source"],
                    manualRatePerGram:
                      value === "MANUAL"
                        ? ratePolicy.manualRatePerGram ?? ratePolicy.currentRatePerGram ?? 0
                        : ratePolicy.manualRatePerGram,
                  })
                }
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUTO">AUTO · live MCX/API</SelectItem>
                  <SelectItem value="MANUAL">MANUAL · admin override</SelectItem>
                </SelectContent>
              </Select>
              {!sourceConfirmed && (
                <p className="flex items-center gap-1 text-xs text-amber-600">
                  <AlertTriangle className="h-3 w-3" />
                  Rate source has not been confirmed.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Manual rate per gram (₹)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={ratePolicy.manualRatePerGram ?? ""}
                placeholder={
                  ratePolicy.currentRatePerGram != null
                    ? String(ratePolicy.currentRatePerGram)
                    : "0.00"
                }
                onChange={(e) =>
                  onChange({ manualRatePerGram: Number(e.target.value) || 0 })
                }
                disabled={disabled || ratePolicy.source !== "MANUAL"}
              />
              <p className="text-xs text-muted-foreground">
                Used only when the source is MANUAL.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Rate lock duration (minutes)</Label>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  min={0}
                  step="1"
                  value={ratePolicy.rateLockMinutes ?? 0}
                  onChange={(e) =>
                    onChange({ rateLockMinutes: Number(e.target.value) || 0 })
                  }
                  disabled={disabled}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Locks the applied rate for this many minutes when saving.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Current rate</Label>
              <div className="flex h-10 items-center rounded-md border bg-muted/40 px-3 text-sm">
                {ratePolicy.currentRatePerGram != null ? (
                  <span className="font-medium">
                    ₹{Number(ratePolicy.currentRatePerGram).toFixed(2)}/g
                  </span>
                ) : (
                  <span className="text-muted-foreground">Not available</span>
                )}
                {ratePolicy.currentRateSource && (
                  <Badge variant="outline" className="ml-auto text-[10px]">
                    {ratePolicy.currentRateSource}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
            <span className="text-muted-foreground">
              Last updated:{" "}
              {ratePolicy.lastUpdated
                ? new Date(ratePolicy.lastUpdated).toLocaleString()
                : "Unknown"}
            </span>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/pricing/metal-price-history">
                <History className="mr-1 h-3.5 w-3.5" />
                View rate history
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How the rate is applied</CardTitle>
          <CardDescription>Reference for the selected source.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">AUTO</span> pulls the latest metal
            rate from the pricing scheduler / MCX feed. Products recalculated after a rate
            change pick it up automatically.
          </p>
          <p>
            <span className="font-medium text-foreground">MANUAL</span> pins a rate per gram
            entered here. Use it for rate lock campaigns or offline sales.
          </p>
          <p>
            Frozen components keep their last frozen value until explicitly unfrozen with a
            reason.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default RatePolicyCard;
