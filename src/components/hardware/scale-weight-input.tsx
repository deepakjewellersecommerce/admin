import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Scale,
  ShieldAlert,
  Unlock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCan } from "@/hooks/use-can";
import {
  normalizeWeightCapture,
  useHardwareDevices,
  useOverrideWeightCapture,
} from "@/lib/react-query/hardware-query";
import type {
  HardwareDevice,
  HardwareDeviceStatus,
  HardwareReading,
  WeightUnit,
} from "@/lib/axios/hardware-API";

const HEARTBEAT_STALE_MS = 90 * 1000;
const CAPTURE_STALE_MS = 2 * 60 * 1000;

export interface ScaleWeightCaptureMeta {
  captureId: string;
  deviceId?: string;
  deviceName?: string;
  valueGrams: number;
  unit?: WeightUnit;
  stable: boolean;
  capturedAt: string;
  manualOverride?: boolean;
}

export interface ScaleWeightStatus {
  ready: boolean;
  reason?: string;
  deviceId?: string;
  deviceName?: string;
  online: boolean;
  stale: boolean;
  stable: boolean;
  captureId?: string;
  capturedAt?: string;
  manualOverride?: boolean;
}

interface ScaleWeightInputProps {
  label: string;
  value: string;
  onChange: (value: string, capture?: ScaleWeightCaptureMeta) => void;
  onStatusChange?: (status: ScaleWeightStatus) => void;
  deviceId?: string;
  entityType?: string;
  entityId?: string;
  disabled?: boolean;
  required?: boolean;
  helperText?: string;
  className?: string;
}

const fmtTimestamp = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const fmtGrams = (value?: number | null) => {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return `${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 3 })} g`;
};

const statusTone = (status?: HardwareDeviceStatus) => {
  switch (status) {
    case "ONLINE":
      return "green" as const;
    case "DEGRADED":
      return "yellow" as const;
    case "UNPAIRED":
      return "orange" as const;
    default:
      return "red" as const;
  }
};

export function ScaleWeightInput({
  label,
  value,
  onChange,
  onStatusChange,
  deviceId,
  entityType,
  entityId,
  disabled,
  required,
  helperText,
  className,
}: ScaleWeightInputProps) {
  const { isSuperAdmin } = useCan();
  const devicesQuery = useHardwareDevices(
    { type: "SCALE", includeInactive: false },
    { refetchInterval: 5000 }
  );
  const overrideCapture = useOverrideWeightCapture();

  const [capture, setCapture] = useState<ScaleWeightCaptureMeta | null>(null);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideValue, setOverrideValue] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const lastCaptureId = useRef<string | null>(null);

  const scales = devicesQuery.data ?? [];

  const device: HardwareDevice | undefined = useMemo(() => {
    if (deviceId) return scales.find((item) => item._id === deviceId);
    return (
      scales.find((item) => item.status === "ONLINE") ??
      scales.find((item) => item.status === "DEGRADED") ??
      scales[0]
    );
  }, [scales, deviceId]);

  const reading: HardwareReading | null = useMemo(
    () => device?.liveReading ?? device?.lastReading ?? null,
    [device]
  );

  const lastHeartbeat = device?.lastHeartbeatAt ? new Date(device.lastHeartbeatAt).getTime() : null;
  const heartbeatStale =
    !lastHeartbeat || Date.now() - lastHeartbeat > HEARTBEAT_STALE_MS;
  const linkStatus = (device?.status ?? "UNPAIRED") as HardwareDeviceStatus;
  const bridgeOnline =
    Boolean(device) &&
    !heartbeatStale &&
    linkStatus !== "OFFLINE" &&
    linkStatus !== "UNPAIRED";

  const captureTime = capture?.capturedAt ? new Date(capture.capturedAt).getTime() : null;
  const captureStale =
    !captureTime || Date.now() - captureTime > CAPTURE_STALE_MS;

  useEffect(() => {
    if (!reading || capture?.manualOverride) return;
    if (reading.stable !== true || !reading.captureId) return;
    if (lastCaptureId.current === reading.captureId) return;

    lastCaptureId.current = reading.captureId;
    const meta: ScaleWeightCaptureMeta = {
      captureId: reading.captureId,
      deviceId: device?._id,
      deviceName: device?.name || device?.model || device?.serial,
      valueGrams: Number(reading.valueGrams),
      unit: reading.unit ?? "g",
      stable: true,
      capturedAt: reading.capturedAt ?? new Date().toISOString(),
    };
    setCapture(meta);
    onChange(
      Number(reading.valueGrams).toFixed(3).replace(/\.?0+$/, ""),
      meta
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading?.captureId, reading?.valueGrams, reading?.stable, device?._id]);

  const reason = useMemo(() => {
    if (!device) return "No scale registered. Register and pair a scale to capture weights.";
    if (linkStatus === "UNPAIRED") return "This scale is not paired. Complete pairing in the hardware console.";
    if (linkStatus === "OFFLINE") return "The scale is offline. Reconnect it before saving.";
    if (heartbeatStale) return "The scale heartbeat is stale. Check the bridge connection.";
    if (!capture) return "Waiting for a stable, signed reading from the scale.";
    if (captureStale && !capture.manualOverride)
      return "The last weight capture expired. Place the item on the scale again.";
    return undefined;
  }, [device, linkStatus, heartbeatStale, capture, captureStale]);

  const ready = Boolean(capture?.captureId) && (capture?.manualOverride || (!captureStale && bridgeOnline));

  const status: ScaleWeightStatus = useMemo(
    () => ({
      ready,
      reason,
      deviceId: device?._id,
      deviceName: device?.name || device?.model || device?.serial,
      online: bridgeOnline,
      stale: heartbeatStale,
      stable: Boolean(capture?.stable ?? reading?.stable),
      captureId: capture?.captureId,
      capturedAt: capture?.capturedAt,
      manualOverride: capture?.manualOverride,
    }),
    [ready, reason, device, bridgeOnline, heartbeatStale, capture, reading?.stable]
  );

  useEffect(() => {
    onStatusChange?.(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.ready, status.reason, status.deviceId, status.online, status.stale, status.captureId]);

  const openOverride = () => {
    setOverrideValue(value || capture?.valueGrams?.toString() || "");
    setOverrideReason("");
    setOverrideError(null);
    setOverrideOpen(true);
  };

  const submitOverride = async () => {
    if (!overrideReason.trim()) {
      setOverrideError("A reason is required for a break-glass manual weight.");
      return;
    }
    const numeric = Number(overrideValue);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setOverrideError("Enter a valid weight in grams.");
      return;
    }

    try {
      const response = await overrideCapture.mutateAsync({
        device: device?._id,
        valueGrams: numeric,
        unit: "g",
        reason: overrideReason.trim(),
        usedFor: entityType || entityId ? { entityType, entityId } : undefined,
        entityType,
        entityId,
      });
      const saved = normalizeWeightCapture(response);
      if (!saved?._id) {
        setOverrideError("The override was saved but no capture id was returned. Refresh and try again.");
        return;
      }
      const meta: ScaleWeightCaptureMeta = {
        captureId: saved._id,
        deviceId: device?._id,
        deviceName: device?.name || device?.model || device?.serial,
        valueGrams: numeric,
        unit: "g",
        stable: true,
        capturedAt: saved.capturedAt ?? new Date().toISOString(),
        manualOverride: true,
      };
      lastCaptureId.current = saved._id;
      setCapture(meta);
      onChange(String(numeric), meta);
      setOverrideOpen(false);
    } catch (error: any) {
      setOverrideError(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          error?.message ||
          "Override rejected"
      );
    }
  };

  const statusLabel = !device
    ? "NO SCALE"
    : linkStatus === "UNPAIRED"
    ? "UNPAIRED"
    : linkStatus === "OFFLINE"
    ? "OFFLINE"
    : heartbeatStale
    ? "STALE"
    : "ONLINE";

  const displayValue = value || (capture ? String(capture.valueGrams) : "");

  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <Label className="flex items-center gap-1 text-sm font-medium">
          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
          {label}
          {required && <span className="text-red-500">*</span>}
        </Label>
        <div className="flex items-center gap-1">
          <Badge variant={statusTone(linkStatus)}>{statusLabel}</Badge>
          <Badge variant={capture?.stable ? "green" : "secondary"}>
            {capture?.stable ? "STABLE" : "UNSTABLE"}
          </Badge>
        </div>
      </div>

      <div className="relative">
        <Scale className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          readOnly
          disabled={disabled}
          value={displayValue}
          placeholder="Waiting for scale…"
          aria-readonly="true"
          className="cursor-not-allowed bg-muted/40 pl-9 pr-24 font-mono"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          {capture?.manualOverride ? (
            <Badge variant="orange" className="gap-1">
              <Unlock className="h-3 w-3" /> OVERRIDE
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1">
              <Lock className="h-3 w-3" /> LOCKED
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Scale className="h-3 w-3" />
          {device ? device.name || device.model || device.serial : "No device selected"}
        </span>
        <span className={bridgeOnline ? "text-emerald-600" : "text-red-600"}>
          {devicesQuery.isLoading
            ? "Checking bridge…"
            : bridgeOnline
            ? "Bridge live"
            : "Bridge offline"}
        </span>
        <span>Captured {fmtTimestamp(capture?.capturedAt)}</span>
        {reading && (
          <span>
            Live {fmtGrams(reading.valueGrams)} · {reading.stable ? "stable" : "unstable"}
          </span>
        )}
      </div>

      {helperText && <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>}

      {reason ? (
        <div className="mt-2 flex flex-wrap items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">
            {reason}{" "}
            <Link
              to="/dashboard/hardware"
              className="inline-flex items-center gap-0.5 font-medium underline"
            >
              Open diagnostics <ExternalLink className="h-3 w-3" />
            </Link>
          </span>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-1 text-xs text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Weight is locked to a signed scale capture.
        </div>
      )}

      {isSuperAdmin && (
        <div className="mt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-amber-700 hover:text-amber-900"
            onClick={openOverride}
            disabled={overrideCapture.isPending}
          >
            <ShieldAlert className="mr-1 h-3.5 w-3.5" />
            Break-glass manual override
          </Button>
        </div>
      )}

      <Dialog open={overrideOpen} onOpenChange={setOverrideOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Break-glass manual weight
            </DialogTitle>
            <DialogDescription>
              This bypasses the live scale. It is recorded as a super-admin manual
              override and will appear in audit reports. Use only when the scale
              cannot be restored.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="override-weight">Weight (grams)</Label>
              <Input
                id="override-weight"
                type="number"
                min="0"
                step="0.001"
                value={overrideValue}
                onChange={(event) => setOverrideValue(event.target.value)}
                placeholder="e.g. 4.812"
              />
            </div>
            <div>
              <Label htmlFor="override-reason">
                Reason <span className="text-red-500">*</span>
              </Label>
              <Input
                id="override-reason"
                value={overrideReason}
                onChange={(event) => setOverrideReason(event.target.value)}
                placeholder="Why can this weight not come from the scale?"
              />
            </div>
            {overrideError && (
              <p className="text-sm text-red-600">{overrideError}</p>
            )}
            <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
              Device: {device?.name || device?.serial || "Unassigned"} · Entity:{" "}
              {entityType || "—"} {entityId ? `(${entityId})` : ""}
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOverrideOpen(false)}
              disabled={overrideCapture.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={submitOverride}
              disabled={overrideCapture.isPending}
            >
              {overrideCapture.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Record override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ScaleWeightInput;
