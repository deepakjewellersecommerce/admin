import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  adminRbacAPI,
  normalizeAccessSettings,
  normalizeCatalog,
  normalizeEmployees,
  normalizeMe,
  normalizeRecoveryCodes,
  normalizeRoles,
  normalizeSecuritySettings,
  normalizeTotpSetup,
  type EmployeeInput,
  type Role,
  type SecuritySettings,
  type ZoneOption,
} from "../axios/admin-rbac-API";

function errorMessage(error: any, fallback: string) {
  return (
    error?.response?.data?.error?.message ??
    error?.response?.data?.message ??
    error?.message ??
    fallback
  );
}

// ---------------------------------------------------------------------------
// Current session
// ---------------------------------------------------------------------------

export const useAdminMe = () =>
  useQuery({
    queryKey: ["admin-me"],
    queryFn: async () => normalizeMe(await adminRbacAPI.getMe()),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

// ---------------------------------------------------------------------------
// Roles & permission catalog
// ---------------------------------------------------------------------------

export const usePermissionCatalog = () =>
  useQuery({
    queryKey: ["permission-catalog"],
    queryFn: async () => normalizeCatalog(await adminRbacAPI.getPermissionCatalog()),
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

export const useRoles = () =>
  useQuery({
    queryKey: ["roles"],
    queryFn: async () => normalizeRoles(await adminRbacAPI.getRoles()),
    staleTime: 60 * 1000,
  });

export const useCreateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Role>) => adminRbacAPI.createRole(payload),
    onSuccess: () => {
      toast.success("Role created");
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (error: any) => toast.error(errorMessage(error, "Could not create role")),
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Role> }) =>
      adminRbacAPI.updateRole(id, payload),
    onSuccess: () => {
      toast.success("Role updated");
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["admin-me"] });
    },
    onError: (error: any) => toast.error(errorMessage(error, "Could not update role")),
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminRbacAPI.deleteRole(id),
    onSuccess: () => {
      toast.success("Role deleted");
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (error: any) => toast.error(errorMessage(error, "Could not delete role")),
  });
};

// ---------------------------------------------------------------------------
// Employees
// ---------------------------------------------------------------------------

export const useEmployees = (filters?: Record<string, unknown>) =>
  useQuery({
    queryKey: ["employees", filters],
    queryFn: async () =>
      normalizeEmployees(await adminRbacAPI.getEmployees(filters)),
    staleTime: 30 * 1000,
  });

export const useCreateEmployee = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: EmployeeInput) => adminRbacAPI.createEmployee(payload),
    onSuccess: () => {
      toast.success("Employee created");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not create employee")),
  });
};

export const useUpdateEmployee = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<EmployeeInput> }) =>
      adminRbacAPI.updateEmployee(id, payload),
    onSuccess: () => {
      toast.success("Employee updated");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not update employee")),
  });
};

export const useResetEmployeePassword = () =>
  useMutation({
    mutationFn: (id: string) => adminRbacAPI.resetEmployeePassword(id),
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not reset password")),
  });

export const useResetEmployeeTotp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminRbacAPI.resetEmployeeTotp(id),
    onSuccess: () => {
      toast.success("TOTP enrolment reset");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not reset TOTP")),
  });
};

export const useSetEmployeeStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, enable }: { id: string; enable: boolean }) =>
      enable
        ? adminRbacAPI.enableEmployee(id)
        : adminRbacAPI.disableEmployee(id),
    onSuccess: (_data, variables) => {
      toast.success(variables.enable ? "Employee enabled" : "Employee disabled");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not change employee status")),
  });
};

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const useSecuritySettings = () =>
  useQuery({
    queryKey: ["settings-security"],
    queryFn: async () =>
      normalizeSecuritySettings(await adminRbacAPI.getSecuritySettings()),
  });

export const useUpdateSecuritySettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SecuritySettings) =>
      adminRbacAPI.updateSecuritySettings(payload),
    onSuccess: () => {
      toast.success("Security settings saved");
      queryClient.invalidateQueries({ queryKey: ["settings-security"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not save security settings")),
  });
};

export const useAccessSettings = () =>
  useQuery({
    queryKey: ["settings-access"],
    queryFn: async () =>
      normalizeAccessSettings(await adminRbacAPI.getAccessSettings()),
  });

export const useUpdateAccessSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: unknown) => adminRbacAPI.updateAccessSettings(payload),
    onSuccess: () => {
      toast.success("Access settings saved");
      queryClient.invalidateQueries({ queryKey: ["settings-access"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not save access settings")),
  });
};

// ---------------------------------------------------------------------------
// Location / zone pickers
// ---------------------------------------------------------------------------

export const useLocations = () =>
  useQuery({
    queryKey: ["location-options"],
    queryFn: () => adminRbacAPI.getLocations(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

export const useZones = () =>
  useQuery<ZoneOption[]>({
    queryKey: ["zone-options"],
    queryFn: () => adminRbacAPI.getZones(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

// ---------------------------------------------------------------------------
// Self-service TOTP
// ---------------------------------------------------------------------------

export const useSetupTotp = () =>
  useMutation({
    mutationFn: async () => normalizeTotpSetup(await adminRbacAPI.setupTotp()),
    onSuccess: () => toast.success("Scan the QR code, then confirm the 6-digit code"),
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not start TOTP setup")),
  });

export const useVerifyTotpSetup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) =>
      normalizeRecoveryCodes(await adminRbacAPI.verifyTotpSetup({ code })),
    onSuccess: () => {
      toast.success("Two-factor authentication enabled");
      queryClient.invalidateQueries({ queryKey: ["admin-me"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Invalid authentication code")),
  });
};

export const useDisableTotp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => adminRbacAPI.disableTotp({ code }),
    onSuccess: () => {
      toast.success("Two-factor authentication disabled");
      queryClient.invalidateQueries({ queryKey: ["admin-me"] });
    },
    onError: (error: any) =>
      toast.error(errorMessage(error, "Could not disable TOTP")),
  });
};
