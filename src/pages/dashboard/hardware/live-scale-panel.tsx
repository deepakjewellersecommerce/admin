import { useEffect, useMemo, useRef, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Loader2, RotateCcw, Scale, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PermissionGate } from "@/components/common/permission-gate";
import {
  useHardwareDevice,
  useHardwareDevices,
  useTareHardwareDevice,
  useZeroHardwareDevice,
} from "@/lib/react-query/hardware-query";
import {
  deviceLabel,
  fmtTime,
  fmtWeight,
  relativeTime,
  statusVariant,
} from "./hardware-helpers";

interface ReadingPoint {
  t: number;
  value: number;
}

// Backend has no tare/zero routes; keep the buttons disabled until they are built.
const TARE_ZERO_AVAILABLE = false;

export function LiveScalePanel() {
  const scalesQuery = useHardwareDevices(
    { type: "SCALE", includeInactive: false },
    { refetchInterval: 10000 }
  );
  const scales = scalesQuery.data ?? [];
  const [selectedId, setSelectedId] = useState<string>("");

  useEffect(() => {
    if (!selectedId && scales.length > 0) setSelectedId(scales[0]._id);
    if (selectedId && scales.length > 0 && !scales.some((item) => item._id === selectedId)) {
      setSelectedId(scales[0]._id);
    }
  }, [scales, selectedId]);

  const deviceQuery = useHardwareDevice(selectedId, {
    refetchInterval: 1500,
    enabled: Boolean(selectedId),
  });
  const device = deviceQuery.data ?? scales.find((item) => item._id === selectedId) ?? null;
  const tareDevice = useTareHardwareDevice();
  const zeroDevice = useZeroHardwareDevice();

  const [history, setHistory] = useState<ReadingPoint[]>([]);
  const lastKey = useRef<string>("");

  useEffect(() => {
    setHistory([]);
    lastKey.current = "";
  }, [selectedId]);

  const reading = device?.liveReading ?? device?.lastReading ?? null;

  useEffect(() => {
    if (!reading) return;
    const key = `${reading.capturedAt ?? ""}|${reading.valueGrams}|${reading.captureId ?? ""}`;
    if (lastKey.current === key) return;
    lastKey.current = key;
    const value = Number(reading.valueGrams);
    if (!Number.isFinite(value)) return;
    setHistory((prev) => [...prev, { t: Date.now(), value }].slice(-180));
  }, [reading?.capturedAt, reading?.valueGrams, reading?.captureId]);

  const now = Date.now();
  const chartData = useMemo(
    () =>
      history
        .filter((point) => now - point.t <= 30 * 1000)
        .map((point) => ({ ...point, label: fmtTime(new Date(point.t).toISOString()) })),
    [history, now]
  );

  const last10 = useMemo(() => [...history].reverse().slice(0, 10), [history]);
  const minimum = device?.settings?.minGrams;
  const maximum = device?.settings?.maxGrams;
  const observedMin = history.length ? Math.min(...history.map((p) => p.value)) : undefined;
  const observedMax = history.length ? Math.max(...history.map((p) => p.value)) : undefined;
  const online = device?.status === "ONLINE";

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            Live scale
          </CardTitle>
          <CardDescription>
            Read-only stream from the hardware bridge. Tare and zero are diagnostic actions.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {device && <Badge variant={statusVariant(device.status)}>{device.status}</Badge>}
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger className="w-[240px]">
              <SelectValue placeholder="Select a scale" />
            </SelectTrigger>
            <SelectContent>
              {scales.length === 0 ? (
                <SelectItem value="__none" disabled>
                  No scales registered
                </SelectItem>
              ) : (
                scales.map((item) => (
                  <SelectItem key={item._id} value={item._id}>
                    {deviceLabel(item)} · {item.serial}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {!device ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {scalesQuery.isLoading ? "Loading scales…" : "No scale registered. Add a scale in the device registry."}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border p-5 lg:col-span-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Current weight
                    </p>
                    <p className="mt-1 font-mono text-5xl font-bold tabular-nums">
                      {reading ? fmtWeight(reading.valueGrams) : "—"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={reading?.stable ? "green" : "yellow"}>
                      {reading?.stable ? "STABLE" : "UNSTABLE"}
                    </Badge>
                    <Badge variant={online ? "green" : "red"}>
                      {online ? "BRIDGE LIVE" : "BRIDGE OFFLINE"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {reading?.capturedAt ? fmtTime(reading.capturedAt) : "No reading"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div className="rounded-md bg-muted/40 p-2">
                    <p className="text-xs text-muted-foreground">Heartbeat</p>
                    <p className="font-medium">{relativeTime(device.lastHeartbeatAt)}</p>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2">
                    <p className="text-xs text-muted-foreground">Configured min</p>
                    <p className="font-medium">{minimum != null ? fmtWeight(minimum) : "—"}</p>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2">
                    <p className="text-xs text-muted-foreground">Configured max</p>
                    <p className="font-medium">{maximum != null ? fmtWeight(maximum) : "—"}</p>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2">
                    <p className="text-xs text-muted-foreground">Observed range</p>
                    <p className="font-medium">
                      {observedMin != null && observedMax != null
                        ? `${observedMin.toFixed(2)}–${observedMax.toFixed(2)} g`
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <PermissionGate perm="hardware.test">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => tareDevice.mutate(device._id)}
                      disabled={!TARE_ZERO_AVAILABLE || tareDevice.isPending || !online}
                      title={TARE_ZERO_AVAILABLE ? undefined : "Not available yet"}
                    >
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Tare
                    </Button>
                  </PermissionGate>
                  <PermissionGate perm="hardware.test">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => zeroDevice.mutate(device._id)}
                      disabled={!TARE_ZERO_AVAILABLE || zeroDevice.isPending || !online}
                      title={TARE_ZERO_AVAILABLE ? undefined : "Not available yet"}
                    >
                      <SlidersHorizontal className="mr-2 h-4 w-4" />
                      Zero
                    </Button>
                  </PermissionGate>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deviceQuery.refetch()}
                    disabled={deviceQuery.isFetching}
                  >
                    {deviceQuery.isFetching ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Activity className="mr-2 h-4 w-4" />
                    )}
                    Refresh
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border p-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Last 10 readings
                </p>
                {last10.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No readings captured yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {last10.map((point, index) => (
                      <li
                        key={`${point.t}-${index}`}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted-foreground">
                          {fmtTime(new Date(point.t).toISOString())}
                        </span>
                        <span className="font-mono font-medium">{fmtWeight(point.value)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  30-second stability chart
                </p>
                <span className="text-xs text-muted-foreground">
                  {chartData.length} sample{chartData.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="h-56 w-full">
                {chartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Waiting for live readings…
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} minTickGap={24} />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 10 }}
                        width={56}
                        tickFormatter={(value) => `${Number(value).toFixed(2)}g`}
                      />
                      <Tooltip
                        formatter={(value: any) => [fmtWeight(Number(value)), "Weight"]}
                        labelFormatter={(label) => `At ${label}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#7c3aed"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default LiveScalePanel;
