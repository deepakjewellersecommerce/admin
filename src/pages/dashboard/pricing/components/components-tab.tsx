import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Eye, EyeOff, Info, Lock, Unlock } from "lucide-react";
import type { PricingComponentConfig } from "@/lib/axios/pricing-configurator-API";

type ComponentsTabProps = {
  components: PricingComponentConfig[];
  onChange: (components: PricingComponentConfig[]) => void;
  canEdit: boolean;
  isInherited?: boolean;
  onFreeze?: (componentKey: string) => void;
  onUnfreeze?: (componentKey: string) => void;
  isBusy?: boolean;
};

export function ComponentsTab({
  components,
  onChange,
  canEdit,
  isInherited,
  onFreeze,
  onUnfreeze,
  isBusy,
}: ComponentsTabProps) {
  const updateComponent = (key: string, patch: Partial<PricingComponentConfig>) => {
    onChange(
      components.map((component) =>
        component.componentKey === key ? { ...component, ...patch } : component
      )
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pricing components</CardTitle>
        <CardDescription>
          {canEdit
            ? "Edit the component values used to build the price. Frozen components keep their current value."
            : "This scope inherits its components. Create a custom override to edit them."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!canEdit && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Read-only components</AlertTitle>
            <AlertDescription>
              {isInherited
                ? "These values come from the parent scope. Use “Customize for this scope” to clone them."
                : "You do not have permission to edit components for this scope."}
            </AlertDescription>
          </Alert>
        )}

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {components.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No components configured for this scope yet.
                  </TableCell>
                </TableRow>
              ) : (
                components.map((component) => (
                  <TableRow key={component.componentKey}>
                    <TableCell>
                      <p className="font-medium">{component.componentName}</p>
                      <p className="text-xs text-muted-foreground">{component.componentKey}</p>
                    </TableCell>
                    <TableCell>
                      {component.componentKey === "metal_cost" ? (
                        <Select
                          value={component.metalPriceMode ?? "AUTO"}
                          onValueChange={(value) =>
                            updateComponent(component.componentKey, {
                              metalPriceMode: value as "AUTO" | "MANUAL",
                            })
                          }
                          disabled={!canEdit}
                        >
                          <SelectTrigger className="w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AUTO">AUTO</SelectItem>
                            <SelectItem value="MANUAL">MANUAL</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            value={component.calculationType}
                            onValueChange={(value) =>
                              updateComponent(component.componentKey, {
                                calculationType: value as PricingComponentConfig["calculationType"],
                              })
                            }
                            disabled={!canEdit}
                          >
                            <SelectTrigger className="w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PER_GRAM">Per gram</SelectItem>
                              <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                              <SelectItem value="FIXED">Fixed ₹</SelectItem>
                            </SelectContent>
                          </Select>
                          {component.calculationType === "PERCENTAGE" && (
                            <Select
                              value={component.percentageOf ?? "metalCost"}
                              onValueChange={(value) =>
                                updateComponent(component.componentKey, {
                                  percentageOf: value as "metalCost" | "subtotal",
                                })
                              }
                              disabled={!canEdit}
                            >
                              <SelectTrigger className="w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="metalCost">Metal</SelectItem>
                                <SelectItem value="subtotal">Subtotal</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {component.componentKey === "metal_cost" &&
                      component.metalPriceMode === "MANUAL" ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={component.manualMetalPrice ?? ""}
                            onChange={(e) =>
                              updateComponent(component.componentKey, {
                                manualMetalPrice: Number(e.target.value) || 0,
                              })
                            }
                            className="w-24"
                            disabled={!canEdit || component.isFrozen}
                          />
                          <span className="text-xs text-muted-foreground">/g</span>
                        </div>
                      ) : component.componentKey === "metal_cost" ? (
                        <span className="text-sm text-muted-foreground">System rate</span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            step="0.01"
                            value={component.value}
                            onChange={(e) =>
                              updateComponent(component.componentKey, {
                                value: Number(e.target.value) || 0,
                              })
                            }
                            className="w-24"
                            disabled={!canEdit || component.isFrozen}
                          />
                          <span className="text-xs text-muted-foreground">
                            {component.calculationType === "PERCENTAGE"
                              ? "%"
                              : component.calculationType === "FIXED"
                              ? "₹"
                              : "/g"}
                          </span>
                        </div>
                      )}
                      {component.isFrozen && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Frozen at ₹{Number(component.frozenValue ?? 0).toFixed(2)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {component.isFrozen && (
                          <Badge variant="secondary" className="text-xs">
                            <Lock className="mr-1 h-3 w-3" /> Frozen
                          </Badge>
                        )}
                        {component.isVisible === false && (
                          <Badge variant="outline" className="text-xs">
                            <EyeOff className="mr-1 h-3 w-3" /> Hidden
                          </Badge>
                        )}
                        <Badge
                          variant={
                            component.isActive === false ? "secondary" : "default"
                          }
                          className="text-xs"
                        >
                          {component.isActive === false ? "Inactive" : "Active"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            updateComponent(component.componentKey, {
                              isVisible: component.isVisible === false,
                            })
                          }
                          disabled={!canEdit}
                          title="Toggle customer visibility"
                        >
                          {component.isVisible === false ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        {component.isFrozen ? (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => onUnfreeze?.(component.componentKey)}
                            disabled={!canEdit || isBusy}
                            title="Unfreeze"
                          >
                            <Unlock className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => onFreeze?.(component.componentKey)}
                            disabled={!canEdit || isBusy}
                            title="Freeze"
                          >
                            <Lock className="h-4 w-4" />
                          </Button>
                        )}
                        <Switch
                          checked={component.isActive !== false}
                          onCheckedChange={(checked) =>
                            updateComponent(component.componentKey, { isActive: checked })
                          }
                          disabled={!canEdit}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

export default ComponentsTab;
