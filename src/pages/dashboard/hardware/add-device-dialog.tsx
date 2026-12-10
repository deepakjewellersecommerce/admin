import { useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateHardwareDevice } from "@/lib/react-query/hardware-query";
import { useGetInventoryNodes } from "@/lib/react-query/warehouse-query";
import { asNodeList, nodeLabel } from "@/components/warehouse/warehouse-helpers";
import type {
  HardwareConnection,
  HardwareDeviceInput,
  HardwareDeviceType,
} from "@/lib/axios/hardware-API";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { HARDWARE_TYPES, typeLabel } from "./hardware-helpers";

interface AddDeviceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CONNECTIONS: HardwareConnection[] = [
  "USB",
  "RS232",
  "TCP",
  "WEBSERIAL",
  "BRIDGE",
];

export function AddDeviceDialog({ open, onOpenChange }: AddDeviceDialogProps) {
  const createDevice = useCreateHardwareDevice();
  const nodesQuery = useGetInventoryNodes({ includeInactive: false });
  const nodes = useMemo(
    () =>
      (asNodeList(nodesQuery.data) as InventoryNode[]).filter(
        (node) =>
          node.type === "WAREHOUSE" ||
          node.type === "ZONE" ||
          node.type === "COUNTER" ||
          node.type === "SHOP" ||
          node.type === "MALL"
      ),
    [nodesQuery.data]
  );

  const [type, setType] = useState<HardwareDeviceType>("SCALE");
  const [name, setName] = useState("");
  const [vendor, setVendor] = useState("");
  const [model, setModel] = useState("");
  const [serial, setSerial] = useState("");
  const [connection, setConnection] = useState<HardwareConnection>("USB");
  const [location, setLocation] = useState("");
  const [firmware, setFirmware] = useState("");
  const [toleranceMg, setToleranceMg] = useState("2");
  const [nextDueAt, setNextDueAt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setType("SCALE");
    setName("");
    setVendor("");
    setModel("");
    setSerial("");
    setConnection("USB");
    setLocation("");
    setFirmware("");
    setToleranceMg("2");
    setNextDueAt("");
    setError(null);
  };

  const submit = async () => {
    if (!serial.trim()) {
      setError("Serial number is required.");
      return;
    }
    const payload: HardwareDeviceInput = {
      name: name.trim() || undefined,
      type,
      vendor: vendor.trim() || undefined,
      model: model.trim() || undefined,
      serial: serial.trim(),
      connection,
      location: location || null,
      firmware: firmware.trim() || undefined,
      calibration: {
        toleranceMg: Number(toleranceMg) || undefined,
        nextDueAt: nextDueAt || undefined,
      },
    };

    try {
      await createDevice.mutateAsync(payload);
      reset();
      onOpenChange(false);
    } catch (error: any) {
      setError(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          "Could not register device."
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Register hardware device
          </DialogTitle>
          <DialogDescription>
            Devices start UNPAIRED. Generate a pairing code after saving to bind
            the bridge.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={(value) => setType(value as HardwareDeviceType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HARDWARE_TYPES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {typeLabel(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Counter scale 1"
            />
          </div>
          <div>
            <Label>Vendor</Label>
            <Input
              value={vendor}
              onChange={(event) => setVendor(event.target.value)}
              placeholder="e.g. Mettler Toledo"
            />
          </div>
          <div>
            <Label>Model</Label>
            <Input
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder="e.g. ICS425"
            />
          </div>
          <div>
            <Label>
              Serial <span className="text-red-500">*</span>
            </Label>
            <Input
              value={serial}
              onChange={(event) => setSerial(event.target.value)}
              placeholder="Manufacturer serial"
            />
          </div>
          <div>
            <Label>Connection</Label>
            <Select
              value={connection}
              onValueChange={(value) => setConnection(value as HardwareConnection)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONNECTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Location</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            >
              <option value="">Unassigned</option>
              {nodes.map((node) => (
                <option key={node._id} value={node._id}>
                  {nodeLabel(node)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Firmware</Label>
            <Input
              value={firmware}
              onChange={(event) => setFirmware(event.target.value)}
              placeholder="e.g. 2.1.4"
            />
          </div>
          <div>
            <Label>Calibration tolerance (mg)</Label>
            <Input
              type="number"
              min="0"
              value={toleranceMg}
              onChange={(event) => setToleranceMg(event.target.value)}
            />
          </div>
          <div>
            <Label>Next calibration due</Label>
            <Input
              type="date"
              value={nextDueAt}
              onChange={(event) => setNextDueAt(event.target.value)}
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createDevice.isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={createDevice.isPending}>
            {createDevice.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Register device
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AddDeviceDialog;
