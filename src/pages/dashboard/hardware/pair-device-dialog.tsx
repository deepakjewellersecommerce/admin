import { useEffect, useRef, useState } from "react";
import { Copy, KeyRound, Loader2, RefreshCw } from "lucide-react";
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
import { usePairHardwareDevice, unwrapHardwarePayload } from "@/lib/react-query/hardware-query";
import type { HardwareDevice } from "@/lib/axios/hardware-API";
import { deviceLabel, typeLabel } from "./hardware-helpers";

interface PairDeviceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  device: HardwareDevice | null;
}

export function PairDeviceDialog({
  open,
  onOpenChange,
  device,
}: PairDeviceDialogProps) {
  const pairDevice = usePairHardwareDevice();
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestedFor = useRef<string | null>(null);

  const requestCode = async (regenerate = false) => {
    if (!device) return;
    setError(null);
    setCopied(false);
    try {
      const response = await pairDevice.mutateAsync({ id: device._id, regenerate });
      const payload: any = unwrapHardwarePayload(response) ?? {};
      setCode(
        payload.pairingCode ??
          payload.code ??
          payload.pairing?.code ??
          payload.pin ??
          null
      );
      setExpiresAt(
        payload.expiresAt ??
          payload.pairing?.expiresAt ??
          payload.pairingExpiresAt ??
          null
      );
      if (!payload.pairingCode && !payload.code && !payload.pairing?.code && !payload.pin) {
        setError("Pairing code generated but the response did not include it.");
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          "Could not generate a pairing code."
      );
    }
  };

  useEffect(() => {
    if (!open || !device) {
      requestedFor.current = null;
      setCode(null);
      setExpiresAt(null);
      setError(null);
      return;
    }
    if (requestedFor.current === device._id) return;
    requestedFor.current = device._id;
    void requestCode(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, device?._id]);

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Pair device
          </DialogTitle>
          <DialogDescription>
            Enter this one-time code in the local hardware bridge. The code is
            single-use and expires quickly.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">{deviceLabel(device)}</span>
              <Badge variant="outline">
                {typeLabel(device?.type)} · {device?.serial}
              </Badge>
            </div>
          </div>

          <div className="flex min-h-[90px] flex-col items-center justify-center rounded-lg border-2 border-dashed p-4">
            {pairDevice.isPending ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : code ? (
              <>
                <p className="font-mono text-3xl font-bold tracking-[0.35em]">
                  {code}
                </p>
                {expiresAt && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Expires {new Date(expiresAt).toLocaleTimeString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No active pairing code.</p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button variant="outline" onClick={copy} disabled={!code}>
            <Copy className="mr-2 h-4 w-4" />
            {copied ? "Copied" : "Copy code"}
          </Button>
          <Button
            onClick={() => requestCode(true)}
            disabled={pairDevice.isPending}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Regenerate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default PairDeviceDialog;
