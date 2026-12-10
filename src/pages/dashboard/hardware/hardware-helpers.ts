import type {
  HardwareCalibration,
  HardwareDevice,
  HardwareDeviceStatus,
  HardwareDeviceType,
  HardwareLocationRef,
} from "@/lib/axios/hardware-API";

export const HARDWARE_TYPES: HardwareDeviceType[] = [
  "SCALE",
  "RFID_READER",
  "COUNTER_PAD",
  "ENCODER",
  "PRINTER",
];

export const typeLabel = (type?: HardwareDeviceType | string): string => {
  switch (type) {
    case "SCALE":
      return "Scale";
    case "RFID_READER":
      return "RFID reader";
    case "COUNTER_PAD":
      return "Counter pad";
    case "ENCODER":
      return "Encoder";
    case "PRINTER":
      return "Printer";
    default:
      return type || "Device";
  }
};

export const locationLabel = (
  location?: string | HardwareLocationRef | null
): string => {
  if (!location) return "Unassigned";
  if (typeof location === "string") return location;
  return location.pathLabel || location.code || location.name || location._id;
};

export const deviceLabel = (device?: HardwareDevice | null): string => {
  if (!device) return "—";
  return device.name || device.model || device.serial || device._id;
};

export const statusVariant = (
  status?: HardwareDeviceStatus | string
): "green" | "yellow" | "orange" | "red" | "secondary" => {
  switch (status) {
    case "ONLINE":
      return "green";
    case "DEGRADED":
      return "yellow";
    case "UNPAIRED":
      return "orange";
    case "OFFLINE":
      return "red";
    default:
      return "secondary";
  }
};

export const statusOrder = (status?: HardwareDeviceStatus | string): number => {
  switch (status) {
    case "OFFLINE":
      return 0;
    case "DEGRADED":
      return 1;
    case "UNPAIRED":
      return 2;
    case "ONLINE":
      return 3;
    default:
      return 4;
  }
};

export const fmtDateTime = (value?: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const fmtTime = (value?: string | null): string => {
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

export const relativeTime = (value?: string | null): string => {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Never";
  const diff = Date.now() - date.getTime();
  if (diff < 0) return "Just now";
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

export const fmtWeight = (value?: number | null): string => {
  if (value == null || Number.isNaN(Number(value))) return "—";
  return `${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 3 })} g`;
};

export const calibrationDue = (
  calibration?: HardwareCalibration | null
): { due: boolean; soon: boolean; days: number | null } => {
  if (!calibration?.nextDueAt) return { due: false, soon: false, days: null };
  const next = new Date(calibration.nextDueAt).getTime();
  if (Number.isNaN(next)) return { due: false, soon: false, days: null };
  const diff = next - Date.now();
  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  return { due: diff <= 0, soon: diff > 0 && days <= 14, days };
};

export const testResultVariant = (
  result?: string | null,
  passed?: boolean
): "green" | "red" | "yellow" | "secondary" => {
  if (passed === true || result === "PASS") return "green";
  if (result === "FAIL") return "red";
  if (result === "ERROR") return "red";
  if (result === "PENDING") return "yellow";
  return "secondary";
};

export const testResultLabel = (
  result?: string | null,
  passed?: boolean
): string => {
  if (passed === true) return "PASS";
  if (passed === false) return "FAIL";
  return result || "—";
};

export const downloadCsv = (
  filename: string,
  header: string[],
  rows: Array<Array<string | number | null | undefined>>
) => {
  const escapeCell = (cell: string | number | null | undefined) => {
    const value = cell == null ? "" : String(cell);
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };
  const csv = [header, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};
