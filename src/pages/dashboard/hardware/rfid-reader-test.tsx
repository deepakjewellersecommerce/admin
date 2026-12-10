import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Radio, ScanLine } from "lucide-react";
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
  useHardwareDevices,
  useTestHardwareDevice,
} from "@/lib/react-query/hardware-query";
import type { DeviceTestRun } from "@/lib/axios/hardware-API";
import { deviceLabel, testResultLabel, testResultVariant } from "./hardware-helpers";

export function RfidReaderTest() {
  const readersQuery = useHardwareDevices(
    { type: "RFID_READER", includeInactive: false },
    { refetchInterval: 10000 }
  );
  const readers = readersQuery.data ?? [];
  const [deviceId, setDeviceId] = useState("");
  const [epc, setEpc] = useState("");
  const [tid, setTid] = useState("");
  const [tagStatus, setTagStatus] = useState("IDLE_CLEAN");
  const [run, setRun] = useState<DeviceTestRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  const testDevice = useTestHardwareDevice();

  useEffect(() => {
    if (!deviceId && readers.length > 0) setDeviceId(readers[0]._id);
  }, [readers, deviceId]);

  useEffect(() => {
    setRun(null);
    setError(null);
  }, [deviceId]);

  const runTest = async (testType: "RFID_READ" | "RFID_KNOWN_TAG") => {
    if (!deviceId) {
      setError("Select an RFID reader first.");
      return;
    }
    if (testType === "RFID_KNOWN_TAG" && (!epc.trim() || !tid.trim())) {
      setError("Enter both the expected EPC and TID for a known-tag check.");
      return;
    }
    setError(null);
    try {
      const response = await testDevice.mutateAsync({
        id: deviceId,
        payload: {
          testType,
          testTag: epc || tid ? { epc: epc.trim() || undefined, tid: tid.trim() || undefined } : undefined,
          expected:
            testType === "RFID_KNOWN_TAG"
              ? {
                  tagStatus,
                  requireUniqueTid: true,
                  antennaCheck: true,
                }
              : { antennaCheck: true },
          observed: {
            epc: epc.trim() || undefined,
            tid: tid.trim() || undefined,
            tagStatus,
          },
        },
      });
      setRun(normalizeDeviceTestRun(response));
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          "Could not record the RFID test."
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Radio className="h-5 w-5" />
          RFID reader test
        </CardTitle>
        <CardDescription>
          Check the antenna, read a known tag, and reject a TID that already
          exists. Tests use the dedicated test tag pool and never move stock.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Reader</Label>
            <Select value={deviceId} onValueChange={setDeviceId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an RFID reader" />
              </SelectTrigger>
              <SelectContent>
                {readers.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    No RFID readers registered
                  </SelectItem>
                ) : (
                  readers.map((item) => (
                    <SelectItem key={item._id} value={item._id}>
                      {deviceLabel(item)} · {item.serial}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Expected tag status</Label>
            <Select value={tagStatus} onValueChange={setTagStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="IDLE_CLEAN">IDLE_CLEAN</SelectItem>
                <SelectItem value="BOUND">BOUND</SelectItem>
                <SelectItem value="VOID">VOID</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Expected / observed EPC</Label>
            <Input
              value={epc}
              onChange={(event) => setEpc(event.target.value)}
              placeholder="e.g. 300833B2DDD9014000000001"
              className="font-mono"
            />
          </div>
          <div>
            <Label>Expected / observed TID</Label>
            <Input
              value={tid}
              onChange={(event) => setTid(event.target.value)}
              placeholder="e.g. E2801160600002054E4A2A1F"
              className="font-mono"
            />
          </div>
        </div>

        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <ScanLine className="h-4 w-4" />
            Test conditions
          </p>
          <ul className="mt-1 list-inside list-disc text-xs text-muted-foreground">
            <li>Antenna response must be present.</li>
            <li>The tag must be {tagStatus}.</li>
            <li>A TID that already exists on another piece is rejected.</li>
          </ul>
        </div>

        {run && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <Badge variant={testResultVariant(run.result, run.passed)}>
              {testResultLabel(run.result, run.passed)}
            </Badge>
            <span className="text-sm">
              {run.error ? run.error : "RFID diagnostic recorded."}
            </span>
            {run.observed?.epc != null && (
              <span className="font-mono text-xs text-muted-foreground">
                EPC {String(run.observed.epc)}
              </span>
            )}
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex flex-wrap gap-2">
          <PermissionGate perm="hardware.test">
            <Button
              variant="outline"
              onClick={() => runTest("RFID_READ")}
              disabled={testDevice.isPending || !deviceId}
            >
              {testDevice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Radio className="mr-2 h-4 w-4" />
              Test antenna / read
            </Button>
          </PermissionGate>
          <PermissionGate perm="hardware.test">
            <Button
              onClick={() => runTest("RFID_KNOWN_TAG")}
              disabled={testDevice.isPending || !deviceId}
            >
              <BadgeCheck className="mr-2 h-4 w-4" />
              Verify known tag
            </Button>
          </PermissionGate>
        </div>
      </CardContent>
    </Card>
  );
}

export default RfidReaderTest;
