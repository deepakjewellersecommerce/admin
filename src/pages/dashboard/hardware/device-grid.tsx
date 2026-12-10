import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Loader2,
  KeyRound,
  Plus,
  PowerOff,
  BadgeCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermissionGate } from "@/components/common/permission-gate";
import {
  useDisableHardwareDevice,
  useHardwareDevices,
  useTestHardwareDevice,
  unwrapHardwarePayload,
} from "@/lib/react-query/hardware-query";
import type {
  HardwareDevice,
  HardwareDeviceStatus,
} from "@/lib/axios/hardware-API";
import { AddDeviceDialog } from "./add-device-dialog";
import { PairDeviceDialog } from "./pair-device-dialog";
import { CalibrateDeviceDialog } from "./calibrate-device-dialog";
import {
  HARDWARE_TYPES,
  calibrationDue,
  deviceLabel,
  fmtDateTime,
  locationLabel,
  relativeTime,
  statusOrder,
  statusVariant,
  typeLabel,
} from "./hardware-helpers";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const testTypeForDevice = (device: HardwareDevice) => {
  switch (device.type) {
    case "SCALE":
      return "SCALE_STABILITY";
    case "RFID_READER":
      return "RFID_READ";
    case "COUNTER_PAD":
      return "COUNTER_PAD_SCAN";
    default:
      return "GENERIC";
  }
};

export function DeviceGrid() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [pairDevice, setPairDevice] = useState<HardwareDevice | null>(null);
  const [calibrateTarget, setCalibrateTarget] = useState<HardwareDevice | null>(null);

  const devicesQuery = useHardwareDevices(
    {
      type: type || undefined,
      status: status || undefined,
      search: search.trim() || undefined,
      includeInactive: true,
    },
    { refetchInterval: 15000 }
  );
  const testDevice = useTestHardwareDevice();
  const disableDevice = useDisableHardwareDevice();

  const devices = useMemo(() => {
    const list = [...(devicesQuery.data ?? [])];
    return list.sort((a, b) => {
      const order = statusOrder(a.status) - statusOrder(b.status);
      if (order !== 0) return order;
      return deviceLabel(a).localeCompare(deviceLabel(b));
    });
  }, [devicesQuery.data]);

  const runTest = async (device: HardwareDevice) => {
    try {
      const response = await testDevice.mutateAsync({
        id: device._id,
        payload: {
          testType: testTypeForDevice(device),
          expected: { mode: "QUICK_CHECK" },
        },
      });
      const payload: any = unwrapHardwarePayload(response) ?? {};
      const run = payload.testRun ?? payload.run ?? payload;
      const result = run.result ?? (run.passed === true ? "PASS" : run.passed === false ? "FAIL" : "DONE");
      const message = `${typeLabel(device.type)} test ${String(result).toLowerCase()}`;
      if (result === "PASS") toast.success(message);
      else if (result === "FAIL") toast.error(message);
      else toast.message(message);
    } catch {
      // The mutation hook already surfaces the error toast.
    }
  };

  const disable = (device: HardwareDevice) => {
    if (!window.confirm(`Disable ${deviceLabel(device)}? Active work on this device will be blocked.`)) {
      return;
    }
    disableDevice.mutate({ id: device._id, reason: "Disabled from hardware console" });
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Device registry
          </CardTitle>
          <CardDescription>
            Offline and degraded devices are listed first. Tests never move stock.
          </CardDescription>
        </div>
        <PermissionGate perm="hardware.manage">
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add device
          </Button>
        </PermissionGate>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            placeholder="Search name, serial, vendor…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select className={selectClass} value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All types</option>
            {HARDWARE_TYPES.map((item) => (
              <option key={item} value={item}>
                {typeLabel(item)}
              </option>
            ))}
          </select>
          <select className={selectClass} value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {(["ONLINE", "OFFLINE", "DEGRADED", "UNPAIRED"] as HardwareDeviceStatus[]).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {devicesQuery.isLoading ? (
          <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading devices…
          </div>
        ) : devicesQuery.isError ? (
          <p className="py-8 text-center text-sm text-red-600">Could not load hardware devices.</p>
        ) : devices.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No devices registered. Add a scale, reader or counter pad to begin.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last heartbeat</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Calibration</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devices.map((device) => {
                const due = calibrationDue(device.calibration);
                return (
                  <TableRow key={device._id}>
                    <TableCell>
                      <div className="font-medium">{deviceLabel(device)}</div>
                      <div className="text-xs text-muted-foreground">
                        {typeLabel(device.type)} · {device.serial}
                        {device.vendor ? ` · ${device.vendor}` : ""}
                        {device.isActive === false ? " · disabled" : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant={statusVariant(device.status)}>{device.status}</Badge>
                        {device.isActive === false && (
                          <Badge variant="outline">DISABLED</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{relativeTime(device.lastHeartbeatAt)}</div>
                      <div className="text-xs text-muted-foreground">
                        {fmtDateTime(device.lastHeartbeatAt)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{locationLabel(device.location)}</TableCell>
                    <TableCell>
                      {!device.calibration?.lastCalibratedAt && !device.calibration?.nextDueAt ? (
                        <Badge variant="outline">Not recorded</Badge>
                      ) : due.due ? (
                        <div className="flex items-center gap-1 text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span className="text-xs font-medium">
                            Due {due.days != null ? `${Math.abs(due.days)}d ago` : "now"}
                          </span>
                        </div>
                      ) : due.soon ? (
                        <Badge variant="yellow">
                          Due in {due.days}d
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {device.calibration?.certificateNo || "Calibrated"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <PermissionGate perm="hardware.manage">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Pair device"
                            onClick={() => setPairDevice(device)}
                          >
                            <KeyRound className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="hardware.test">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Run diagnostic"
                            disabled={testDevice.isPending || device.isActive === false}
                            onClick={() => runTest(device)}
                          >
                            <Activity className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="hardware.calibrate">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Record calibration"
                            onClick={() => setCalibrateTarget(device)}
                          >
                            <BadgeCheck className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="hardware.manage">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Disable device"
                            disabled={device.isActive === false || disableDevice.isPending}
                            onClick={() => disable(device)}
                          >
                            <PowerOff className="h-4 w-4 text-red-600" />
                          </Button>
                        </PermissionGate>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <AddDeviceDialog open={addOpen} onOpenChange={setAddOpen} />
      <PairDeviceDialog
        open={Boolean(pairDevice)}
        onOpenChange={(open) => !open && setPairDevice(null)}
        device={pairDevice}
      />
      <CalibrateDeviceDialog
        open={Boolean(calibrateTarget)}
        onOpenChange={(open) => !open && setCalibrateTarget(null)}
        device={calibrateTarget}
      />
    </Card>
  );
}

export default DeviceGrid;
