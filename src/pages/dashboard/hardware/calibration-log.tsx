import { useMemo, useState } from "react";
import { BadgeCheck, CalendarClock, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermissionGate } from "@/components/common/permission-gate";
import { useHardwareDevices } from "@/lib/react-query/hardware-query";
import type { HardwareDevice } from "@/lib/axios/hardware-API";
import { CalibrateDeviceDialog } from "./calibrate-device-dialog";
import {
  calibrationDue,
  deviceLabel,
  fmtDateTime,
  typeLabel,
} from "./hardware-helpers";

export function CalibrationLog() {
  const devicesQuery = useHardwareDevices({ includeInactive: true }, { refetchInterval: 30000 });
  const [target, setTarget] = useState<HardwareDevice | null>(null);

  const devices = useMemo(() => {
    const list = [...(devicesQuery.data ?? [])];
    return list.sort((a, b) => {
      const dueA = calibrationDue(a.calibration);
      const dueB = calibrationDue(b.calibration);
      const rank = (due: typeof dueA) => (due.due ? 0 : due.soon ? 1 : 2);
      return rank(dueA) - rank(dueB);
    });
  }, [devicesQuery.data]);

  const dueCount = devices.filter((device) => calibrationDue(device.calibration).due).length;
  const soonCount = devices.filter((device) => calibrationDue(device.calibration).soon).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5" />
          Calibration log
        </CardTitle>
        <CardDescription>
          Certificate history, tolerance and next-due reminders for every device.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant={dueCount > 0 ? "red" : "green"}>{dueCount} due</Badge>
          <Badge variant={soonCount > 0 ? "yellow" : "secondary"}>{soonCount} due within 14 days</Badge>
          <Badge variant="outline">{devices.length} devices</Badge>
        </div>

        {devicesQuery.isLoading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading calibration records…
          </div>
        ) : devices.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No devices registered yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Last calibrated</TableHead>
                <TableHead>Certificate</TableHead>
                <TableHead>Tolerance</TableHead>
                <TableHead>Next due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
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
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {fmtDateTime(device.calibration?.lastCalibratedAt)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {device.calibration?.certificateNo || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {device.calibration?.toleranceMg != null
                        ? `±${device.calibration.toleranceMg} mg`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {device.calibration?.nextDueAt
                        ? fmtDateTime(device.calibration.nextDueAt)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {due.due ? (
                        <Badge variant="red">OVERDUE</Badge>
                      ) : due.soon ? (
                        <Badge variant="yellow">DUE SOON</Badge>
                      ) : device.calibration?.nextDueAt ? (
                        <Badge variant="green">CURRENT</Badge>
                      ) : (
                        <Badge variant="outline">NOT RECORDED</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <PermissionGate perm="hardware.calibrate">
                        <Button variant="outline" size="sm" onClick={() => setTarget(device)}>
                          <BadgeCheck className="mr-2 h-4 w-4" />
                          Record
                        </Button>
                      </PermissionGate>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <CalibrateDeviceDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        device={target}
      />
    </Card>
  );
}

export default CalibrationLog;
