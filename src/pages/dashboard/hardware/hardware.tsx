import { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Gauge,
  HardDrive,
  HeartPulse,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHardwareDevices, useHardwareHealth } from "@/lib/react-query/hardware-query";
import { calibrationDue } from "./hardware-helpers";
import { DeviceGrid } from "./device-grid";
import { LiveScalePanel } from "./live-scale-panel";
import { ScaleAccuracyTest } from "./scale-accuracy-test";
import { RfidReaderTest } from "./rfid-reader-test";
import { CounterPadTest } from "./counter-pad-test";
import { CalibrationLog } from "./calibration-log";
import { TestHistoryTable } from "./test-history-table";

const HealthCard = ({
  title,
  value,
  hint,
  icon: Icon,
  tone = "default",
  loading,
}: {
  title: string;
  value: string | number;
  hint?: string;
  icon: typeof Cpu;
  tone?: "default" | "success" | "warning" | "danger";
  loading?: boolean;
}) => {
  const toneClass = {
    default: "bg-muted text-foreground",
    success: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-700",
    danger: "bg-red-50 text-red-700",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-start justify-between p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {title}
          </p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <p className="mt-1 text-2xl font-bold">{value}</p>
          )}
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={`rounded-lg p-2 ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
};

export default function HardwarePage() {
  const healthQuery = useHardwareHealth({ refetchInterval: 30000 });
  const devicesQuery = useHardwareDevices({ includeInactive: true }, { refetchInterval: 30000 });

  const health = healthQuery.data ?? {};
  const devices = devicesQuery.data ?? [];

  const counts = useMemo(() => {
    const fromHealth = {
      online: health.online,
      offline: health.offline,
      degraded: health.degraded,
      unpaired: health.unpaired,
    };
    if (Object.values(fromHealth).some((value) => value != null)) {
      return {
        online: Number(fromHealth.online ?? 0),
        offline: Number(fromHealth.offline ?? 0),
        degraded: Number(fromHealth.degraded ?? 0),
        unpaired: Number(fromHealth.unpaired ?? 0),
        total: Number(health.total ?? devices.length),
      };
    }
    return {
      online: devices.filter((device) => device.status === "ONLINE").length,
      offline: devices.filter((device) => device.status === "OFFLINE").length,
      degraded: devices.filter((device) => device.status === "DEGRADED").length,
      unpaired: devices.filter((device) => device.status === "UNPAIRED").length,
      total: devices.length,
    };
  }, [health, devices]);

  const calibrationDueCount = useMemo(() => {
    if (health.calibrationDue != null) return Number(health.calibrationDue);
    return devices.filter((device) => calibrationDue(device.calibration).due).length;
  }, [health.calibrationDue, devices]);

  const loading = healthQuery.isLoading || devicesQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold">
            <HardDrive className="h-7 w-7" />
            Hardware diagnostics
          </h1>
          <p className="mt-1 text-muted-foreground">
            Super-admin console for scales, RFID readers and counter pads. Tests are
            non-destructive and never move stock.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <ShieldCheck className="h-3.5 w-3.5" /> hardware.view
          </Badge>
          <Badge variant={counts.offline > 0 ? "red" : "green"} className="gap-1">
            <HeartPulse className="h-3.5 w-3.5" />
            {counts.offline > 0 ? `${counts.offline} offline` : "All reachable"}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <HealthCard
          title="Online"
          value={counts.online}
          hint={`${counts.total} registered`}
          icon={Activity}
          tone="success"
          loading={loading}
        />
        <HealthCard
          title="Offline"
          value={counts.offline}
          hint="Weight capture blocked"
          icon={AlertTriangle}
          tone={counts.offline > 0 ? "danger" : "default"}
          loading={loading}
        />
        <HealthCard
          title="Degraded"
          value={counts.degraded}
          hint="Failed diagnostics"
          icon={Wrench}
          tone={counts.degraded > 0 ? "warning" : "default"}
          loading={loading}
        />
        <HealthCard
          title="Unpaired"
          value={counts.unpaired}
          hint="Awaiting bridge pairing"
          icon={Gauge}
          tone={counts.unpaired > 0 ? "warning" : "default"}
          loading={loading}
        />
        <HealthCard
          title="Calibration due"
          value={calibrationDueCount}
          hint="Recalibrate before use"
          icon={Wrench}
          tone={calibrationDueCount > 0 ? "danger" : "default"}
          loading={loading}
        />
      </div>

      {counts.offline > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Weight-bearing screens are blocked while a scale is offline. Restore the
            bridge or use a super-admin break-glass override with a reason.
          </span>
        </div>
      )}

      <Tabs defaultValue="devices" className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="devices">Devices</TabsTrigger>
          <TabsTrigger value="live">Live scale</TabsTrigger>
          <TabsTrigger value="diagnostics">Diagnostics</TabsTrigger>
          <TabsTrigger value="calibration">Calibration</TabsTrigger>
          <TabsTrigger value="history">Test history</TabsTrigger>
        </TabsList>

        <TabsContent value="devices">
          <DeviceGrid />
        </TabsContent>

        <TabsContent value="live">
          <LiveScalePanel />
        </TabsContent>

        <TabsContent value="diagnostics" className="space-y-4">
          <Tabs defaultValue="scale" className="space-y-4">
            <TabsList className="flex h-auto w-full flex-wrap justify-start">
              <TabsTrigger value="scale">Scale accuracy</TabsTrigger>
              <TabsTrigger value="rfid">RFID reader</TabsTrigger>
              <TabsTrigger value="pad">Counter pad</TabsTrigger>
            </TabsList>
            <TabsContent value="scale">
              <ScaleAccuracyTest />
            </TabsContent>
            <TabsContent value="rfid">
              <RfidReaderTest />
            </TabsContent>
            <TabsContent value="pad">
              <CounterPadTest />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="calibration">
          <CalibrationLog />
        </TabsContent>

        <TabsContent value="history">
          <TestHistoryTable />
        </TabsContent>
      </Tabs>
    </div>
  );
}
