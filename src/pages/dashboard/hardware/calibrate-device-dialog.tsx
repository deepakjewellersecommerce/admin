import { useEffect, useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";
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
import { useCalibrateHardwareDevice } from "@/lib/react-query/hardware-query";
import type { HardwareDevice } from "@/lib/axios/hardware-API";
import { deviceLabel, typeLabel } from "./hardware-helpers";

interface CalibrateDeviceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  device: HardwareDevice | null;
}

const toDateInput = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

export function CalibrateDeviceDialog({
  open,
  onOpenChange,
  device,
}: CalibrateDeviceDialogProps) {
  const calibrate = useCalibrateHardwareDevice();
  const [certificateNo, setCertificateNo] = useState("");
  const [toleranceMg, setToleranceMg] = useState("2");
  const [calibratedAt, setCalibratedAt] = useState(toDateInput(new Date().toISOString()));
  const [nextDueAt, setNextDueAt] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCertificateNo(device?.calibration?.certificateNo ?? "");
    setToleranceMg(String(device?.calibration?.toleranceMg ?? 2));
    setCalibratedAt(toDateInput(new Date().toISOString()));
    setNextDueAt(toDateInput(device?.calibration?.nextDueAt));
    setNotes("");
    setError(null);
  }, [open, device?._id]);

  const submit = async () => {
    if (!device) return;
    if (!certificateNo.trim()) {
      setError("Certificate number is required.");
      return;
    }
    try {
      await calibrate.mutateAsync({
        id: device._id,
        payload: {
          certificateNo: certificateNo.trim(),
          toleranceMg: Number(toleranceMg) || undefined,
          calibratedAt: calibratedAt || undefined,
          nextDueAt: nextDueAt || undefined,
          notes: notes.trim() || undefined,
        },
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          "Could not record calibration."
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5" />
            Record calibration
          </DialogTitle>
          <DialogDescription>
            Store the certificate, tolerance and next-due date for this device.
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>
                Certificate no. <span className="text-red-500">*</span>
              </Label>
              <Input
                value={certificateNo}
                onChange={(event) => setCertificateNo(event.target.value)}
                placeholder="CAL-2026-0042"
              />
            </div>
            <div>
              <Label>Tolerance (mg)</Label>
              <Input
                type="number"
                min="0"
                value={toleranceMg}
                onChange={(event) => setToleranceMg(event.target.value)}
              />
            </div>
            <div>
              <Label>Calibrated on</Label>
              <Input
                type="date"
                value={calibratedAt}
                onChange={(event) => setCalibratedAt(event.target.value)}
              />
            </div>
            <div>
              <Label>Next due</Label>
              <Input
                type="date"
                value={nextDueAt}
                onChange={(event) => setNextDueAt(event.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Notes</Label>
            <Input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Reference weight set, technician, etc."
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={calibrate.isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={calibrate.isPending}>
            {calibrate.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save calibration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CalibrateDeviceDialog;
