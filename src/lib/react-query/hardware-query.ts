import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import hardwareAPI, {
  type CalibrationInput,
  type DeviceTestInput,
  type DeviceTestRun,
  type DeviceTestRunFilters,
  type HardwareDevice,
  type HardwareDeviceFilters,
  type HardwareDeviceInput,
  type HardwareHealthSummary,
  type ManualOverrideInput,
  type WeightCapture,
  type WeightCaptureInput,
} from "../axios/hardware-API";

export const hardwareErrorMessage = (error: any, fallback: string): string =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

/** Unwrap the common `{ status, data }` envelope used by the backend. */
export const unwrapHardwarePayload = (response: any) => {
  const body = response?.data ?? response;
  if (body && typeof body === "object" && "data" in body) return body.data;
  return body;
};

const listFrom = <T = any>(raw: any, keys: string[]): T[] => {
  const payload = unwrapHardwarePayload(raw);
  if (Array.isArray(payload)) return payload as T[];
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key] as T[];
  }
  return [];
};

export const normalizeHardwareDevices = (raw: any): HardwareDevice[] =>
  listFrom<HardwareDevice>(raw, ["devices", "items", "results"]);

export const normalizeHardwareDevice = (raw: any): HardwareDevice | null => {
  const payload = unwrapHardwarePayload(raw);
  if (!payload) return null;
  return (payload.device ?? payload) as HardwareDevice;
};

export const normalizeHardwareHealth = (raw: any): HardwareHealthSummary => {
  const payload = unwrapHardwarePayload(raw);
  return (payload?.health ?? payload ?? {}) as HardwareHealthSummary;
};

export const normalizeDeviceTestRuns = (raw: any): DeviceTestRun[] =>
  listFrom<DeviceTestRun>(raw, ["testRuns", "runs", "items", "results"]);

export const normalizeDeviceTestRun = (raw: any): DeviceTestRun | null => {
  const payload = unwrapHardwarePayload(raw);
  if (!payload) return null;
  return (payload.testRun ?? payload.run ?? payload) as DeviceTestRun;
};

export const normalizeWeightCapture = (raw: any): WeightCapture | null => {
  const payload = unwrapHardwarePayload(raw);
  if (!payload) return null;
  return (payload.capture ?? payload.weightCapture ?? payload) as WeightCapture;
};


export const normalizePagination = (raw: any) => {
  const payload = unwrapHardwarePayload(raw);
  return (payload?.pagination ?? payload?.meta ?? {}) as Record<string, unknown>;
};

const invalidateHardware = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["hardware"] });
  queryClient.invalidateQueries({ queryKey: ["hardware-health"] });
  queryClient.invalidateQueries({ queryKey: ["hardware-devices"] });
  queryClient.invalidateQueries({ queryKey: ["hardware-test-runs"] });
  queryClient.invalidateQueries({ queryKey: ["hardware-device"] });
};

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export const useHardwareDevices = (
  params: HardwareDeviceFilters = {},
  options: { refetchInterval?: number; enabled?: boolean } = {}
) =>
  useQuery({
    queryKey: ["hardware-devices", params],
    queryFn: async () => normalizeHardwareDevices(await hardwareAPI.getDevices(params)),
    staleTime: 15 * 1000,
    refetchInterval: options.refetchInterval,
    enabled: options.enabled ?? true,
  });

export const useHardwareDevice = (
  id?: string,
  options: { refetchInterval?: number; enabled?: boolean } = {}
) =>
  useQuery({
    queryKey: ["hardware-device", id],
    queryFn: async () => normalizeHardwareDevice(await hardwareAPI.getDevice(id as string)),
    enabled: Boolean(id) && (options.enabled ?? true),
    staleTime: 5 * 1000,
    refetchInterval: options.refetchInterval,
  });

export const useHardwareHealth = (options: { refetchInterval?: number } = {}) =>
  useQuery({
    queryKey: ["hardware-health"],
    queryFn: async () => normalizeHardwareHealth(await hardwareAPI.getHealth()),
    staleTime: 15 * 1000,
    refetchInterval: options.refetchInterval ?? 30 * 1000,
  });

// Backend serves runs per device only; type/result/date filters are applied here.
export const useHardwareTestRuns = (params: DeviceTestRunFilters = {}) =>
  useQuery({
    queryKey: ["hardware-test-runs", params],
    queryFn: async () => {
      const runs = normalizeDeviceTestRuns(await hardwareAPI.getTestRuns(params));
      const start = params.startDate ? new Date(params.startDate).getTime() : -Infinity;
      const end = params.endDate ? new Date(params.endDate).getTime() + 86_400_000 : Infinity;
      return runs.filter((run) => {
        const at = new Date(run.createdAt ?? 0).getTime();
        return (!params.type || run.testType === params.type)
          && (!params.result || run.result === params.result)
          && at >= start && at < end;
      });
    },
    enabled: Boolean(params.device),
    staleTime: 15 * 1000,
  });

export const useDeviceTestRuns = (id?: string, params: DeviceTestRunFilters = {}) =>
  useQuery({
    queryKey: ["hardware-test-runs", "device", id, params],
    queryFn: async () => normalizeDeviceTestRuns(await hardwareAPI.getDeviceTestRuns(id as string, params)),
    enabled: Boolean(id),
    staleTime: 15 * 1000,
  });

export const useWeightCapture = (id?: string) =>
  useQuery({
    queryKey: ["hardware-weight-capture", id],
    queryFn: async () => normalizeWeightCapture(await hardwareAPI.getWeightCapture(id as string)),
    enabled: Boolean(id),
  });

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export const useCreateHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: HardwareDeviceInput) => hardwareAPI.createDevice(payload),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Hardware device registered");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Failed to register device")),
  });
};

export const useUpdateHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<HardwareDeviceInput> }) =>
      hardwareAPI.updateDevice(id, payload),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Device updated");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Failed to update device")),
  });
};

export const useDisableHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      hardwareAPI.disableDevice(id, reason),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Device disabled");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Failed to disable device")),
  });
};

export const usePairHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, regenerate }: { id: string; regenerate?: boolean }) =>
      hardwareAPI.pairDevice(id, { regenerate }),
    onSuccess: () => {
      invalidateHardware(queryClient);
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Failed to create pairing code")),
  });
};

export const useTestHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: DeviceTestInput }) =>
      hardwareAPI.testDevice(id, payload),
    onSuccess: () => {
      invalidateHardware(queryClient);
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Diagnostic run failed")),
  });
};

export const useCalibrateHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CalibrationInput }) =>
      hardwareAPI.calibrateDevice(id, payload),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Calibration recorded");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Failed to record calibration")),
  });
};

export const useCreateWeightCapture = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WeightCaptureInput) => hardwareAPI.createWeightCapture(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hardware-weight-capture"] });
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Weight capture rejected")),
  });
};

export const useOverrideWeightCapture = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ManualOverrideInput) => hardwareAPI.overrideWeightCapture(payload),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Break-glass weight override recorded in the audit trail");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Override rejected")),
  });
};

export const useTareHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hardwareAPI.tareDevice(id),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Scale tared");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Tare failed")),
  });
};

export const useZeroHardwareDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hardwareAPI.zeroDevice(id),
    onSuccess: () => {
      invalidateHardware(queryClient);
      toast.success("Scale zeroed");
    },
    onError: (error: any) => toast.error(hardwareErrorMessage(error, "Zero failed")),
  });
};
