import instance from "./instance";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type HardwareDeviceType =
  | "SCALE"
  | "RFID_READER"
  | "COUNTER_PAD"
  | "ENCODER"
  | "PRINTER";

export type HardwareDeviceStatus =
  | "ONLINE"
  | "OFFLINE"
  | "DEGRADED"
  | "UNPAIRED";

export type HardwareConnection =
  | "USB"
  | "RS232"
  | "TCP"
  | "WEBSERIAL"
  | "BRIDGE";

export type WeightUnit = "g" | "mg";

export type DeviceTestType =
  | "SCALE_ACCURACY"
  | "SCALE_STABILITY"
  | "RFID_READ"
  | "RFID_KNOWN_TAG"
  | "COUNTER_PAD_SCAN"
  | "COUNTER_PAD_HOLD"
  | "COUNTER_PAD_EXTEND"
  | "COUNTER_PAD_RELEASE"
  | "GENERIC";

export type TestResult = "PASS" | "FAIL" | "ERROR" | "PENDING";

export interface HardwareLocationRef {
  _id: string;
  name?: string;
  code?: string;
  type?: string;
  pathLabel?: string;
}

export interface HardwareCalibration {
  lastCalibratedAt?: string | null;
  certificateNo?: string | null;
  toleranceMg?: number | null;
  nextDueAt?: string | null;
  calibratedBy?: string | { _id: string; name?: string; email?: string } | null;
  notes?: string | null;
}

export interface HardwarePairing {
  pairedAt?: string | null;
  pairedBy?: string | { _id: string; name?: string; email?: string } | null;
  codeHash?: string | null;
}

export interface HardwareDeviceSettings {
  minGrams?: number;
  maxGrams?: number;
  stabilityWindowMs?: number;
  stabilityToleranceGrams?: number;
  unit?: WeightUnit;
  antenna?: string;
  [key: string]: unknown;
}

export interface HardwareReading {
  valueGrams: number;
  unit?: WeightUnit;
  stable?: boolean;
  raw?: string | null;
  capturedAt?: string;
  captureId?: string;
  [key: string]: unknown;
}

export interface HardwareDevice {
  _id: string;
  name?: string;
  type: HardwareDeviceType;
  vendor?: string;
  model?: string;
  serial: string;
  connection?: HardwareConnection;
  location?: string | HardwareLocationRef | null;
  status: HardwareDeviceStatus;
  pairing?: HardwarePairing | null;
  calibration?: HardwareCalibration | null;
  lastHeartbeatAt?: string | null;
  firmware?: string | null;
  settings?: HardwareDeviceSettings | null;
  isActive?: boolean;
  lastReading?: HardwareReading | null;
  liveReading?: HardwareReading | null;
  recentReadings?: HardwareReading[];
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeightCapture {
  _id: string;
  device?: string | HardwareDevice | null;
  valueGrams: number;
  unit?: WeightUnit;
  stable?: boolean;
  raw?: string | null;
  capturedAt?: string;
  operator?: string | { _id: string; name?: string; email?: string } | null;
  nonce?: string;
  signature?: string;
  usedFor?: { entityType?: string; entityId?: string } | null;
  consumedAt?: string | null;
  manualOverride?: boolean;
  overrideReason?: string | null;
  createdAt?: string;
}

export interface DeviceTestRun {
  _id: string;
  device?: string | HardwareDevice | null;
  testType?: DeviceTestType | string;
  expected?: Record<string, unknown> | null;
  observed?: Record<string, unknown> | null;
  samples?: Array<Record<string, unknown>>;
  result?: TestResult | string;
  passed?: boolean;
  error?: string | null;
  deltaMg?: number | null;
  toleranceMg?: number | null;
  operator?: string | { _id: string; name?: string; email?: string } | null;
  startedAt?: string;
  finishedAt?: string | null;
  durationMs?: number | null;
  createdAt?: string;
  [key: string]: unknown;
}

export interface HardwareHealthSummary {
  online?: number;
  offline?: number;
  degraded?: number;
  unpaired?: number;
  total?: number;
  calibrationDue?: number;
  calibrationDueSoon?: number;
  lastHeartbeatAt?: string | null;
  devices?: HardwareDevice[];
  [key: string]: unknown;
}

export interface HardwarePagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface HardwareDeviceFilters {
  type?: HardwareDeviceType | string;
  status?: HardwareDeviceStatus | string;
  location?: string;
  search?: string;
  includeInactive?: boolean;
  page?: number;
  limit?: number;
  [key: string]: unknown;
}

export interface DeviceTestRunFilters {
  device?: string;
  type?: string;
  result?: string;
  operator?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  [key: string]: unknown;
}

export interface HardwareDeviceInput {
  name?: string;
  type: HardwareDeviceType;
  vendor?: string;
  model?: string;
  serial: string;
  connection?: HardwareConnection;
  location?: string | null;
  settings?: HardwareDeviceSettings;
  calibration?: Partial<HardwareCalibration>;
  firmware?: string;
  notes?: string;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface DeviceTestInput {
  testType: DeviceTestType | string;
  expected?: Record<string, unknown>;
  observed?: Record<string, unknown>;
  samples?: Array<Record<string, unknown>>;
  testTag?: { epc?: string; tid?: string };
  nominalGrams?: number;
  notes?: string;
  [key: string]: unknown;
}

export interface CalibrationInput {
  certificateNo?: string;
  toleranceMg?: number;
  calibratedAt?: string;
  nextDueAt?: string;
  notes?: string;
  [key: string]: unknown;
}

export interface WeightCaptureInput {
  device: string;
  valueGrams: number;
  unit?: WeightUnit;
  stable?: boolean;
  raw?: string;
  capturedAt?: string;
  nonce?: string;
  signature?: string;
  usedFor?: { entityType?: string; entityId?: string };
  [key: string]: unknown;
}

export interface ManualOverrideInput {
  device?: string;
  valueGrams: number;
  unit?: WeightUnit;
  reason: string;
  usedFor?: { entityType?: string; entityId?: string };
  entityType?: string;
  entityId?: string;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export const hardwareAPI = {
  // Devices ---------------------------------------------------------------
  getDevices: async (params: HardwareDeviceFilters = {}) => {
    return instance.get("/api/admin/hardware/devices", { params });
  },

  createDevice: async (payload: HardwareDeviceInput) => {
    return instance.post("/api/admin/hardware/devices", payload);
  },

  getDevice: async (id: string) => {
    return instance.get(`/api/admin/hardware/devices/${id}`);
  },

  updateDevice: async (id: string, payload: Partial<HardwareDeviceInput>) => {
    return instance.patch(`/api/admin/hardware/devices/${id}`, payload);
  },

  disableDevice: async (id: string, reason?: string) => {
    return instance.patch(`/api/admin/hardware/devices/${id}`, {
      isActive: false,
      reason,
    });
  },

  pairDevice: async (id: string, payload: { regenerate?: boolean } = {}) => {
    return instance.post(`/api/admin/hardware/devices/${id}/pair`, payload);
  },

  testDevice: async (id: string, payload: DeviceTestInput) => {
    return instance.post(`/api/admin/hardware/devices/${id}/test`, payload);
  },

  calibrateDevice: async (id: string, payload: CalibrationInput) => {
    return instance.post(`/api/admin/hardware/devices/${id}/calibrate`, payload);
  },

  getDeviceTestRuns: async (id: string, params: DeviceTestRunFilters = {}) => {
    return instance.get(`/api/admin/hardware/devices/${id}/test-runs`, { params });
  },

  // Feature not built: the backend has no tare/zero routes (device commands are intentionally unbuilt).
  tareDevice: async (id: string, payload: { reason?: string } = {}) => {
    return instance.post(`/api/admin/hardware/devices/${id}/tare`, payload);
  },

  zeroDevice: async (id: string, payload: { reason?: string } = {}) => {
    return instance.post(`/api/admin/hardware/devices/${id}/zero`, payload);
  },

  // Health / diagnostics --------------------------------------------------
  getHealth: async () => {
    return instance.get("/api/admin/hardware/health");
  },

  // No cross-device list route exists; the backend only serves runs per device.
  getTestRuns: async ({ device, ...params }: DeviceTestRunFilters = {}) => {
    if (!device) throw new Error("Select a device to view its test runs");
    return instance.get(`/api/admin/hardware/devices/${device}/test-runs`, { params });
  },

  // Weight captures -------------------------------------------------------
  createWeightCapture: async (payload: WeightCaptureInput) => {
    return instance.post("/api/admin/hardware/weight-captures", payload);
  },

  getWeightCapture: async (id: string) => {
    return instance.get(`/api/admin/hardware/weight-captures/${id}`);
  },

  overrideWeightCapture: async (payload: ManualOverrideInput) => {
    return instance.post("/api/admin/hardware/weight-captures/override", payload);
  },
};

export default hardwareAPI;
