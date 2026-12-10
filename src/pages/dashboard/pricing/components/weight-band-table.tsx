import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowDown, ArrowUp, AlertCircle, Plus, Trash2 } from "lucide-react";
import type {
  MakingChargeMode,
  RoundingPolicy,
  WeightBand,
} from "@/lib/axios/pricing-configurator-API";

type WeightBandTableProps = {
  bands: WeightBand[];
  onChange: (bands: WeightBand[]) => void;
  rounding: RoundingPolicy;
  metalRatePerGram?: number;
  disabled?: boolean;
};

export function validateWeightBands(bands: WeightBand[]): string[] {
  const errors: string[] = [];

  bands.forEach((band, index) => {
    const row = index + 1;
    if (!Number.isFinite(band.minGrams) || band.minGrams < 0) {
      errors.push(`Band ${row}: minimum weight must be zero or greater.`);
    }
    if (band.maxGrams != null && band.maxGrams <= band.minGrams) {
      errors.push(`Band ${row}: maximum weight must be greater than the minimum.`);
    }
    if (!Number.isFinite(band.ratePerGram) || band.ratePerGram <= 0) {
      errors.push(`Band ${row}: rate per gram must be greater than zero.`);
    }
    if (band.wastagePercent < 0) {
      errors.push(`Band ${row}: wastage cannot be negative.`);
    }
    if (band.makingChargeValue < 0) {
      errors.push(`Band ${row}: making charge cannot be negative.`);
    }
  });

  const sorted = [...bands]
    .filter(
      (band) =>
        Number.isFinite(band.minGrams) &&
        (band.maxGrams == null || band.maxGrams > band.minGrams)
    )
    .sort((a, b) => a.minGrams - b.minGrams);

  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1];
    const current = sorted[index];
    if (previous.maxGrams == null || previous.maxGrams > current.minGrams) {
      errors.push(
        `Bands overlap: ${previous.minGrams}${
          previous.maxGrams == null ? "+" : `–${previous.maxGrams}`
        }g and ${current.minGrams}${
          current.maxGrams == null ? "+" : `–${current.maxGrams}`
        }g.`
      );
    }
  }

  return errors;
}

export function validateBandGaps(bands: WeightBand[]): string[] {
  const sorted = [...bands]
    .filter(
      (band) =>
        Number.isFinite(band.minGrams) &&
        (band.maxGrams == null || band.maxGrams > band.minGrams)
    )
    .sort((a, b) => a.minGrams - b.minGrams);

  const gaps: string[] = [];
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1];
    const current = sorted[index];
    if (previous.maxGrams != null && previous.maxGrams < current.minGrams) {
      gaps.push(
        `Gap between ${previous.maxGrams}g and ${current.minGrams}g (allowed only if intentional).`
      );
    }
  }
  return gaps;
}

function applyRounding(value: number, policy: RoundingPolicy): number {
  switch (policy.mode) {
    case "UP_TO_RUPEE":
      return Math.ceil(value);
    case "NONE":
      return Math.round(value * 100) / 100;
    case "NEAREST_RUPEE":
    default:
      return Math.round(value);
  }
}

export function computeWeightBandPrice(
  weightGrams: number,
  bands: WeightBand[],
  rounding: RoundingPolicy,
  fallbackRate = 0
) {
  const band = [...bands]
    .filter((item) => weightGrams >= item.minGrams && (item.maxGrams == null || weightGrams <= item.maxGrams))
    .sort((a, b) => a.minGrams - b.minGrams)[0];

  if (!band) {
    return { band: null, metalCost: 0, making: 0, wastage: 0, flatAddOn: 0, total: 0 };
  }

  const rate = band.ratePerGram || fallbackRate;
  const metalCost = weightGrams * rate;
  const making =
    band.makingChargeMode === "FIXED"
      ? band.makingChargeValue
      : (metalCost * band.makingChargeValue) / 100;
  const wastage = (metalCost * band.wastagePercent) / 100;
  const flatAddOn = band.flatAddOn || 0;
  const total = applyRounding(metalCost + making + wastage + flatAddOn, rounding);

  return { band, metalCost, making, wastage, flatAddOn, total };
}

export function WeightBandTable({
  bands,
  onChange,
  rounding,
  metalRatePerGram,
  disabled,
}: WeightBandTableProps) {
  const [sampleWeight, setSampleWeight] = useState("10");

  const errors = useMemo(() => validateWeightBands(bands), [bands]);
  const gaps = useMemo(() => validateBandGaps(bands), [bands]);
  const sample = useMemo(
    () =>
      computeWeightBandPrice(
        Number(sampleWeight) || 0,
        bands,
        rounding,
        metalRatePerGram
      ),
    [sampleWeight, bands, rounding, metalRatePerGram]
  );

  const updateBand = (index: number, patch: Partial<WeightBand>) => {
    onChange(bands.map((band, i) => (i === index ? { ...band, ...patch } : band)));
  };

  const addBand = () => {
    const last = bands[bands.length - 1];
    const minGrams = last?.maxGrams ?? (last ? last.minGrams + 5 : 0);
    onChange([
      ...bands,
      {
        minGrams,
        maxGrams: minGrams + 5,
        ratePerGram: last?.ratePerGram ?? metalRatePerGram ?? 0,
        makingChargeMode: "PERCENT_OF_METAL",
        makingChargeValue: 15,
        wastagePercent: 5,
        flatAddOn: 0,
        label: "",
      },
    ]);
  };

  const removeBand = (index: number) => {
    onChange(bands.filter((_, i) => i !== index));
  };

  const moveBand = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= bands.length) return;
    const copy = [...bands];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Weight-band slabs</CardTitle>
            <CardDescription>
              Bands are matched by the sample weight. Overlaps are rejected; gaps are allowed
              only when intentional.
            </CardDescription>
          </div>
          <Button onClick={addBand} disabled={disabled} size="sm">
            <Plus className="mr-1 h-4 w-4" />
            Add band
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Weight-band validation</AlertTitle>
              <AlertDescription>
                <ul className="list-disc space-y-1 pl-5">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {gaps.length > 0 && errors.length === 0 && (
            <Alert className="border-amber-300 bg-amber-50 text-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertTitle className="text-amber-800">Intentional gaps</AlertTitle>
              <AlertDescription className="text-amber-800">
                <ul className="list-disc space-y-1 pl-5">
                  {gaps.map((gap) => (
                    <li key={gap}>{gap}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Min g</TableHead>
                  <TableHead className="w-20">Max g</TableHead>
                  <TableHead className="w-28">Rate / g</TableHead>
                  <TableHead className="w-36">Making mode</TableHead>
                  <TableHead className="w-24">Making</TableHead>
                  <TableHead className="w-24">Wastage %</TableHead>
                  <TableHead className="w-24">Flat add-on</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead className="w-28 text-right">Order</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bands.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                      No weight bands yet. Add the first slab to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  bands.map((band, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          value={band.minGrams}
                          onChange={(e) =>
                            updateBand(index, { minGrams: Number(e.target.value) || 0 })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          value={band.maxGrams ?? ""}
                          placeholder="∞"
                          onChange={(e) =>
                            updateBand(index, {
                              maxGrams:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={band.ratePerGram}
                          onChange={(e) =>
                            updateBand(index, { ratePerGram: Number(e.target.value) || 0 })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={band.makingChargeMode}
                          onValueChange={(value) =>
                            updateBand(index, {
                              makingChargeMode: value as MakingChargeMode,
                            })
                          }
                          disabled={disabled}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PERCENT_OF_METAL">% of metal</SelectItem>
                            <SelectItem value="FIXED">Fixed ₹</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={band.makingChargeValue}
                          onChange={(e) =>
                            updateBand(index, {
                              makingChargeValue: Number(e.target.value) || 0,
                            })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={band.wastagePercent}
                          onChange={(e) =>
                            updateBand(index, {
                              wastagePercent: Number(e.target.value) || 0,
                            })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={band.flatAddOn}
                          onChange={(e) =>
                            updateBand(index, { flatAddOn: Number(e.target.value) || 0 })
                          }
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={band.label ?? ""}
                          placeholder="e.g. Light weight"
                          onChange={(e) => updateBand(index, { label: e.target.value })}
                          disabled={disabled}
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => moveBand(index, -1)}
                            disabled={disabled || index === 0}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => moveBand(index, 1)}
                            disabled={disabled || index === bands.length - 1}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeBand(index)}
                            disabled={disabled}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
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

      <Card>
        <CardHeader>
          <CardTitle>Live sample price preview</CardTitle>
          <CardDescription>
            Enter a sample weight to see which slab wins and how the price is built.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Sample weight (g)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={sampleWeight}
                onChange={(e) => setSampleWeight(e.target.value)}
                className="max-w-[180px]"
              />
              <p className="text-xs text-muted-foreground">
                Preview updates as you edit the bands.
              </p>
            </div>

            <div className="rounded-lg border bg-muted/30 p-4">
              {sample.band ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Matched band</span>
                    <Badge variant="outline">
                      {sample.band.label ||
                        `${sample.band.minGrams}g – ${
                          sample.band.maxGrams == null ? "∞" : `${sample.band.maxGrams}g`
                        }`}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Metal cost</span>
                    <span className="font-mono">₹{sample.metalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Making</span>
                    <span className="font-mono">₹{sample.making.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Wastage</span>
                    <span className="font-mono">₹{sample.wastage.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Flat add-on</span>
                    <span className="font-mono">₹{sample.flatAddOn.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-base font-bold">
                    <span>Total</span>
                    <span className="font-mono">₹{sample.total.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Rounded using {rounding.mode.replace(/_/g, " ").toLowerCase()}.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-amber-700">
                  No band matches {sampleWeight || "0"}g. Adjust the boundaries or add a band.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default WeightBandTable;
