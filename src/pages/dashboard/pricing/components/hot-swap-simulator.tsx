import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FlaskConical, Info } from "lucide-react";
import type { HotSwapPolicy } from "@/lib/axios/pricing-configurator-API";

type HotSwapSimulatorProps = {
  policies: HotSwapPolicy[];
  defaultMetalRate?: number;
};

const SCOPE_PRIORITY: Record<string, number> = {
  PRODUCT: 4,
  CATEGORY: 3,
  ITEM: 2,
  GLOBAL: 1,
};

const humanAction = (value: string) => value.replace(/_/g, " ").toLowerCase();

export function HotSwapSimulator({ policies, defaultMetalRate = 0 }: HotSwapSimulatorProps) {
  const activePolicies = useMemo(
    () => policies.filter((policy) => policy.isActive),
    [policies]
  );

  const autoPolicy = useMemo(() => {
    return [...activePolicies].sort(
      (a, b) => (SCOPE_PRIORITY[b.scope] ?? 0) - (SCOPE_PRIORITY[a.scope] ?? 0)
    )[0];
  }, [activePolicies]);

  const [selectedPolicyId, setSelectedPolicyId] = useState("auto");
  const [originalWeight, setOriginalWeight] = useState("10.00");
  const [siblingWeight, setSiblingWeight] = useState("10.05");
  const [metalRate, setMetalRate] = useState(String(defaultMetalRate || 6200));

  const policy =
    selectedPolicyId === "auto"
      ? autoPolicy
      : activePolicies.find((item) => item._id === selectedPolicyId) ?? autoPolicy;

  const result = useMemo(() => {
    if (!policy) return null;
    const original = Number(originalWeight) || 0;
    const sibling = Number(siblingWeight) || 0;
    const rate = Number(metalRate) || 0;

    const originalMg = original * 1000;
    const siblingMg = sibling * 1000;
    const deltaMg = siblingMg - originalMg;
    const absDeltaMg = Math.abs(deltaMg);
    const deltaPercent = originalMg > 0 ? (absDeltaMg / originalMg) * 100 : 0;

    const withinTolerance =
      deltaPercent <= Number(policy.tolerancePercent ?? 0) ||
      absDeltaMg <= Number(policy.toleranceMg ?? 0);

    let action: string;
    let refundAmount = 0;
    let requiresApproval = Boolean(policy.requiresApproval);

    if (Math.abs(deltaMg) < 0.0001) {
      action = "NONE";
    } else if (deltaMg > 0) {
      if (withinTolerance && policy.heavierAction === "DISPATCH_NO_CHARGE") {
        action = "DISPATCH_NO_CHARGE";
      } else {
        action = "REQUIRE_APPROVAL";
        requiresApproval = true;
      }
    } else if (withinTolerance && policy.lighterAction !== "REQUIRE_APPROVAL") {
      action = policy.lighterAction;
      if (policy.lighterAction === "REFUND_DELTA") {
        refundAmount = (absDeltaMg / 1000) * rate;
      } else if (policy.lighterAction === "FULL_REFUND") {
        refundAmount = original * rate;
      }
    } else {
      action = "REQUIRE_APPROVAL";
      requiresApproval = true;
    }

    if (policy.maxRefundAmount && policy.maxRefundAmount > 0) {
      if (refundAmount > policy.maxRefundAmount) {
        refundAmount = policy.maxRefundAmount;
        requiresApproval = true;
      }
    }

    return {
      originalMg,
      siblingMg,
      deltaMg,
      deltaPercent,
      withinTolerance,
      action,
      refundAmount,
      requiresApproval,
    };
  }, [policy, originalWeight, siblingWeight, metalRate]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-primary" />
          Hot-swap simulator
        </CardTitle>
        <CardDescription>
          Preview the resolved policy, action, and refund for a weight delta. This never creates
          a real swap.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2 lg:col-span-2">
            <Label>Simulate against</Label>
            <Select value={selectedPolicyId} onValueChange={setSelectedPolicyId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">
                  Auto · most specific active policy
                </SelectItem>
                {activePolicies.map((item) => (
                  <SelectItem key={item._id} value={item._id}>
                    {item.scope}
                    {item.targetLabel ? ` · ${item.targetLabel}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Original weight (g)</Label>
            <Input
              type="number"
              min={0}
              step="0.001"
              value={originalWeight}
              onChange={(e) => setOriginalWeight(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Sibling weight (g)</Label>
            <Input
              type="number"
              min={0}
              step="0.001"
              value={siblingWeight}
              onChange={(e) => setSiblingWeight(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Metal rate (₹/g)</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={metalRate}
              onChange={(e) => setMetalRate(e.target.value)}
            />
          </div>
        </div>

        {!policy ? (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>No active policy</AlertTitle>
            <AlertDescription>
              Create an active hot-swap policy before simulating a swap.
            </AlertDescription>
          </Alert>
        ) : (
          result && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                <p className="mb-2 font-medium">Resolved policy</p>
                <div className="space-y-1 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Scope</span>
                    <Badge variant="outline">{policy.scope}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Tolerance</span>
                    <span>
                      {Number(policy.tolerancePercent ?? 0)}% /{" "}
                      {Number(policy.toleranceMg ?? 0)} mg
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Heavier action</span>
                    <span>{humanAction(policy.heavierAction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lighter action</span>
                    <span>{humanAction(policy.lighterAction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Refund mode</span>
                    <span>{humanAction(policy.refundMode)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-primary/5 p-4 text-sm">
                <p className="mb-2 font-medium">Simulation result</p>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Weight delta</span>
                    <span className="font-mono">
                      {result.deltaMg > 0 ? "+" : ""}
                      {result.deltaMg.toFixed(0)} mg (
                      {result.deltaPercent.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Within tolerance</span>
                    <Badge variant={result.withinTolerance ? "default" : "secondary"}>
                      {result.withinTolerance ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Action</span>
                    <Badge variant={result.requiresApproval ? "destructive" : "outline"}>
                      {humanAction(result.action)}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Approval required</span>
                    <span>{result.requiresApproval ? "Yes" : "No"}</span>
                  </div>
                  <div className="mt-2 flex justify-between border-t pt-2 text-base font-bold">
                    <span>Refund</span>
                    <span className="font-mono">
                      ₹{result.refundAmount.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
}

export default HotSwapSimulator;
