import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FlaskConical, Loader2, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { PermissionGate } from "@/components/common/permission-gate";
import {
  normalizeDeviceTestRun,
  useHardwareDevice,
  useHardwareDevices,
  useTestHardwareDevice,
} from "@/lib/react-query/hardware-query";
import type { DeviceTestRun } from "@/lib/axios/hardware-API";
import { CalibrateDeviceDialog } from "./calibrate-device-dialog";
import {
  deviceLabel,
  fmtWeight,
  testResultLabel,
  testResultVariant,
} from "./hardware-helpers";

const PRESETS = [10, 50, 100];

export function ScaleAccuracyTest() {
  const scalesQuery = useHardwareDevices(
    { type: "SCALE", includeInactive: false },
    { refetchInterval: 10000 }
  );
  const scales = scalesQuery.data ?? [];
  const [deviceId, setDeviceId] = useState("");
  const [nominal, setNominal] = useState("10");
  const [observed, setObserved] = useState<string>("");
  const [run, setRun] = useState<DeviceTestRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calibrateOpen, setCalibrateOpen] = useState(false);

  const deviceQuery = useHardwareDevice(deviceId, { refetchInterval: 1500, enabled: Boolean(deviceId) });
  const device = deviceQuery.data ?? scales.find((item) => item._id === deviceId) ?? null;
  const testDevice = useTestHardwareDevice();

  useEffect(() => {
    if (!deviceId && scales.length > 0) setDeviceId(scales[0]._id);
  }, [scales, deviceId]);

  useEffect(() => {
    setRun(null);
    setObserved("");
    setError(null);
  }, [deviceId]);

  const reading = device?.liveReading ?? device?.lastReading ?? null;
  const toleranceMg = Number(device?.calibration?.toleranceMg ?? 0);
  const nominalNumber = Number(nominal);
  const observedNumber = Number(observed);

  const deltaMg = useMemo(() => {
    if (!Number.isFinite(nominalNumber) || !Number.isFinite(observedNumber)) return null;
    if (!nominalNumber || !observed) return null;
    return Math.round((observedNumber - nominalNumber) * 1000);
  }, [nominalNumber, observedNumber, observed]);

  const locallyPassed =
    deltaMg != null && toleranceMg > 0 ? Math.abs(deltaMg) <= toleranceMg : deltaMg == null ? null : undefined;

  const captureReading = () => {
    if (!reading) {
      setError("The scale has not produced a reading yet.");
      return;
    }
    setObserved(String(reading.valueGrams));
    setError(null);
  };

  const runTest = async () => {
    if (!device) {
      setError("Select a scale first.");
      return;
    }
    if (!nominalNumber || !observed) {
      setError("Enter the nominal weight and capture a reading.");
      return;
    }
    setError(null);
    try {
      const response = await testDevice.mutateAsync({
        id: device._id,
        payload: {
          testType: "SCALE_ACCURACY",
          nominalGrams: nominalNumber,
          expected: { nominalGrams: nominalNumber, toleranceMg },
          observed: {
            valueGrams: observedNumber,
            deltaMg,
            stable: reading?.stable ?? false,
            capturedAt: reading?.capturedAt,
          },
        },
      });
      setRun(normalizeDeviceTestRun(response));
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          "Could not record the accuracy test."
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ruler className="h-5 w-5" />
          Scale accuracy test
        </CardTitle>
        <CardDescription>
          Place a known test weight on the scale, capture the reading and compare
          the delta against the device tolerance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Scale</Label>
            <Select value={deviceId} onValueChange={setDeviceId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a scale" />
              </SelectTrigger>
              <SelectContent>
                {scales.map((item) => (
                  <SelectItem key={item._id} value={item._id}>
                    {deviceLabel(item)} · {item.serial}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Nominal test weight (g)</Label>
            <Input
              type="number"
              min="0"
              step="0.001"
              value={nominal}
              onChange={(event) => setNominal(event.target.value)}
            />
            <div className="mt-2 flex gap-1">
              {PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant={nominal === String(preset) ? "default" : "outline"}
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => setNominal(String(preset))}
                >
                  {preset} g
                </Button>
              ))}
            </div>
          </div>
          <div>
            <Label>Observed reading (g)</Label>
            <div className="flex gap-2">
              <Input readOnly value={observed} placeholder="Capture from scale" className="bg-muted/40" />
              <Button type="button" variant="outline" onClick={captureReading}>
                Capture
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Live: {reading ? `${fmtWeight(reading.valueGrams)} · ${reading.stable ? "stable" : "unstable"}` : "no reading"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Delta</p>
            <p className="font-mono font-medium">{deltaMg != null ? `${deltaMg} mg` : "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Tolerance</p>
            <p className="font-mono font-medium">{toleranceMg > 0 ? `±${toleranceMg} mg` : "Not set"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Local check</p>
            <p className="font-medium">
              {locallyPassed === true ? (
                <span className="text-emerald-700">Within tolerance</span>
              ) : locallyPassed === false ? (
                <span className="text-red-600">Outside tolerance</span>
              ) : (
                "—"
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Device</p>
            <p className="font-medium">{device ? device.status : "—"}</p>
          </div>
        </div>

        {run && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <Badge variant={testResultVariant(run.result, run.passed)}>
              {testResultLabel(run.result, run.passed)}
            </Badge>
            <span className="text-sm">
              Recorded {run.deltaMg != null ? `${run.deltaMg} mg delta` : "diagnostic run"}
            </span>
            {run.error && <span className="text-sm text-red-600">{run.error}</span>}
            {(run.result === "FAIL" || run.passed === false) && (
              <PermissionGate perm="hardware.calibrate">
                <Button variant="outline" size="sm" onClick={() => setCalibrateOpen(true)}>
                  <FlaskConical className="mr-2 h-4 w-4" />
                  Recalibrate
                </Button>
              </PermissionGate>
            )}
          </div>
        )}

        {locallyPassed === false && !run && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertTriangle className="h-4 w-4" />
            The captured reading is outside tolerance. Recalibrate before using this scale.
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center gap-2">
          <PermissionGate perm="hardware.test">
            <Button onClick={runTest} disabled={testDevice.isPending || !device || !observed}>
              {testDevice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Run accuracy test
            </Button>
          </PermissionGate>
        </div>
      </CardContent>

      <CalibrateDeviceDialog
        open={calibrateOpen}
        onOpenChange={setCalibrateOpen}
        device={device}
      />
    </Card>
  );
}

export default ScaleAccuracyTest;
