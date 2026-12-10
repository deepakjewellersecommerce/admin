import { useEffect, useState } from "react";
import { Clock, Hand, Loader2, Play, ScanLine, Square } from "lucide-react";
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
import { deviceLabel, fmtTime, testResultLabel, testResultVariant } from "./hardware-helpers";

type PadAction = "SCAN" | "HOLD" | "EXTEND" | "RELEASE";

const actionTestType: Record<PadAction, string> = {
  SCAN: "COUNTER_PAD_SCAN",
  HOLD: "COUNTER_PAD_HOLD",
  EXTEND: "COUNTER_PAD_EXTEND",
  RELEASE: "COUNTER_PAD_RELEASE",
};

export function CounterPadTest() {
  const padsQuery = useHardwareDevices(
    { type: "COUNTER_PAD", includeInactive: false },
    { refetchInterval: 10000 }
  );
  const pads = padsQuery.data ?? [];
  const [deviceId, setDeviceId] = useState("");
  const [pieceCode, setPieceCode] = useState("");
  const [holdExpiresAt, setHoldExpiresAt] = useState<string | null>(null);
  const [run, setRun] = useState<DeviceTestRun | null>(null);
  const [lastAction, setLastAction] = useState<PadAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const testDevice = useTestHardwareDevice();

  useEffect(() => {
    if (!deviceId && pads.length > 0) setDeviceId(pads[0]._id);
  }, [pads, deviceId]);

  useEffect(() => {
    setRun(null);
    setHoldExpiresAt(null);
    setLastAction(null);
    setError(null);
  }, [deviceId]);

  const runAction = async (action: PadAction) => {
    if (!deviceId) {
      setError("Select a counter pad first.");
      return;
    }
    if (!pieceCode.trim()) {
      setError("Enter or scan a piece code first.");
      return;
    }
    setError(null);
    try {
      const response = await testDevice.mutateAsync({
        id: deviceId,
        payload: {
          testType: actionTestType[action],
          expected: {
            pieceCode: pieceCode.trim(),
            holdMinutes: action === "EXTEND" ? 15 : undefined,
          },
          observed: {
            pieceCode: pieceCode.trim(),
            action,
          },
        },
      });
      const saved = normalizeDeviceTestRun(response);
      setRun(saved);
      setLastAction(action);
      if (action === "HOLD" || action === "EXTEND") {
        const expires =
          (saved?.observed?.holdExpiresAt as string | undefined) ??
          new Date(Date.now() + 15 * 60 * 1000).toISOString();
        setHoldExpiresAt(expires);
      }
      if (action === "RELEASE") {
        setHoldExpiresAt(null);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          "Could not record the counter pad test."
      );
    }
  };

  const pending = testDevice.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Hand className="h-5 w-5" />
          Counter pad test
        </CardTitle>
        <CardDescription>
          Scan a piece, confirm the hold event, extend by 15 minutes and release.
          This validates the storefront hold integration only.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Counter pad</Label>
            <Select value={deviceId} onValueChange={setDeviceId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a counter pad" />
              </SelectTrigger>
              <SelectContent>
                {pads.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    No counter pads registered
                  </SelectItem>
                ) : (
                  pads.map((item) => (
                    <SelectItem key={item._id} value={item._id}>
                      {deviceLabel(item)} · {item.serial}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Piece code / EPC</Label>
            <Input
              value={pieceCode}
              onChange={(event) => setPieceCode(event.target.value)}
              placeholder="Scan or type a test piece code"
              className="font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Last action</p>
            <p className="font-medium">{lastAction ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Hold expires</p>
            <p className="font-medium">{holdExpiresAt ? fmtTime(holdExpiresAt) : "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Device status</p>
            <p className="font-medium">
              {pads.find((item) => item._id === deviceId)?.status ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last result</p>
            <p className="font-medium">{run ? testResultLabel(run.result, run.passed) : "—"}</p>
          </div>
        </div>

        {run && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <Badge variant={testResultVariant(run.result, run.passed)}>
              {testResultLabel(run.result, run.passed)}
            </Badge>
            <span className="text-sm">{run.error ? run.error : `${lastAction} event recorded.`}</span>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <PermissionGate perm="hardware.test">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => runAction("SCAN")} disabled={pending}>
              <ScanLine className="mr-2 h-4 w-4" />
              Scan piece
            </Button>
            <Button variant="outline" onClick={() => runAction("HOLD")} disabled={pending}>
              <Clock className="mr-2 h-4 w-4" />
              Confirm hold
            </Button>
            <Button variant="outline" onClick={() => runAction("EXTEND")} disabled={pending || !holdExpiresAt}>
              <Play className="mr-2 h-4 w-4" />
              Extend 15 min
            </Button>
            <Button variant="outline" onClick={() => runAction("RELEASE")} disabled={pending || !holdExpiresAt}>
              <Square className="mr-2 h-4 w-4" />
              Release
            </Button>
            {pending && <Loader2 className="mt-2 h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
        </PermissionGate>
      </CardContent>
    </Card>
  );
}

export default CounterPadTest;
