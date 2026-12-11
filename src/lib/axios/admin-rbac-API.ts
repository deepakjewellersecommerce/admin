import instance from "./instance";

// ---------------------------------------------------------------------------
// Shared response helpers
// ---------------------------------------------------------------------------

/** Backend wraps payloads as `{ status, data }`. Be tolerant of raw bodies. */
export function apiData<T = unknown>(response: unknown): T {
  const body: any = (response as any)?.data ?? response;
  if (body && typeof body === "object" && "data" in body) {
    return body.data as T;
  }
  return body as T;
}

export function extractList<T>(value: unknown, keys: string[]): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") {
    for (const key of keys) {
      const candidate = (value as any)[key];
      if (Array.isArray(candidate)) return candidate as T[];
    }
  }
  return [];
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PermissionScope = "ASSIGNED" | "ALL";
export type ZoneAccessLevel = "READ" | "WRITE";

export interface MeAdmin {
  _id: string;
  name: string;
  email: string;
  isActive?: boolean;
  lastLoginAt?: string | null;
  totpEnabled?: boolean;
  createdAt?: string;
}

export interface RoleSummary {
  _id: string;
  name: string;
  requireTotp?: boolean;
  zoneAccessMode?: "ALL" | "GRANTED";
  isActive?: boolean;
  isSystem?: boolean;
}

export interface MeResponse {
  admin: MeAdmin;
  isSuperAdmin: boolean;
  role: RoleSummary | null;
  permissions: { key: string; scope?: PermissionScope }[];
  landingRoute?: string;
}

export interface PermissionDefinition {
  key: string;
  module: string;
  group: string;
  label: string;
  description?: string;
  locationBased?: boolean;
  zoneBased?: boolean;
}

export interface RolePermission {
  key: string;
  scope?: PermissionScope;
}

export interface ZoneGrant {
  zone: string;
  level: ZoneAccessLevel;
}

export interface Role {
  _id: string;
  name: string;
  description?: string;
  permissions: RolePermission[];
  requireTotp: boolean;
  zoneAccessMode: "ALL" | "GRANTED";
  zoneGrants: ZoneGrant[];
  employeeCount?: number;
  isActive?: boolean;
  isSystem?: boolean;
}

export interface Employee {
  _id: string;
  name: string;
  email: string;
  role?: Role | RoleSummary | string | null;
  workLocations?: Array<{ _id: string; name?: string; code?: string }> | string[];
  isActive?: boolean;
  isSuperAdmin?: boolean;
  totpEnabled?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  mustChangePassword?: boolean;
}

export interface EmployeeInput {
  name: string;
  email: string;
  password?: string;
  role?: string | null;
  workLocations?: string[];
  isActive?: boolean;
  forceTotp?: boolean;
  requirePasswordChange?: boolean;
}

export interface LocationOption {
  _id: string;
  name: string;
  code?: string;
  type?: string;
  metalScope?: string;
  children?: LocationOption[];
}

export interface ZoneOption {
  _id: string;
  name: string;
  code?: string;
  metalScope?: string;
  boxCount?: number;
  access?: string;
}

export interface SecuritySettings {
  session: {
    idleMinutes: number;
    absoluteHours: number;
  };
  rateLimit: {
    perIpPerMinute: number;
    perUserPerMinute: number;
    authPer15Minutes: number;
    enabled: boolean;
  };
  totp: {
    requireForAll: boolean;
    allowRecoveryCodes: boolean;
  };
}

export interface AccessSettings {
  locations: Array<LocationOption & { allowed?: boolean; access?: string }>;
  zones: ZoneOption[];
  unassignedEmployees: number;
}

export interface TotpSetupResult {
  secret?: string;
  otpauthUrl?: string;
  qrCodeDataUrl?: string;
}

// ---------------------------------------------------------------------------
// Normalizers
// ---------------------------------------------------------------------------

export function normalizeMe(response: unknown): MeResponse {
  const root = apiData<any>(response) ?? {};
  const data = root.me ?? root;
  const admin = data.admin ?? data.user ?? data;
  const rawPermissions = data.permissions ?? admin.permissions ?? [];
  const permissions = Array.isArray(rawPermissions)
    ? rawPermissions.map((permission: any) =>
        typeof permission === "string"
          ? { key: permission }
          : { key: permission.key, scope: permission.scope }
      )
    : [];

  return {
    admin,
    isSuperAdmin: Boolean(data.isSuperAdmin ?? admin.isSuperAdmin),
    role: data.role ?? admin.role ?? null,
    permissions,
    landingRoute: data.landingRoute,
  };
}

export function normalizeRoles(response: unknown): Role[] {
  return extractList<Role>(apiData(response), ["roles", "items", "results"]);
}

export function normalizeEmployees(response: unknown): Employee[] {
  return extractList<Employee>(apiData(response), ["employees", "items", "results"]);
}

export function normalizeCatalog(response: unknown): PermissionDefinition[] {
  const data = apiData<any>(response);
  return extractList<PermissionDefinition>(data, [
    "catalog",
    "permissions",
    "items",
  ]);
}

export function normalizeLocations(response: unknown): LocationOption[] {
  return extractList<LocationOption>(apiData(response), [
    "nodes",
    "locations",
    "items",
    "results",
  ]);
}

export function normalizeTotpSetup(response: unknown): TotpSetupResult {
  const data = apiData<any>(response) ?? {};
  return {
    secret: data.secret ?? data.base32,
    otpauthUrl: data.otpauthUrl ?? data.otpauthUri ?? data.uri,
    qrCodeDataUrl:
      data.qrCodeDataUrl ?? data.qrCode ?? data.qr ?? data.dataUrl,
  };
}

export function normalizeRecoveryCodes(response: unknown): string[] {
  const data = apiData<any>(response) ?? {};
  const codes = data.recoveryCodes ?? data.codes ?? data.recovery_codes;
  return Array.isArray(codes) ? codes : [];
}

// ---------------------------------------------------------------------------
// Settings normalizers — tolerate nested and flattened SystemSetting keys.
// ---------------------------------------------------------------------------

export function normalizeSecuritySettings(response: unknown): SecuritySettings {
  const root: any = apiData<any>(response) ?? {};
  const d: any = root.settings ?? root;
  const session = d.session ?? {};
  const rateLimit = d.rateLimit ?? d.rateLimitSettings ?? {};
  const totp = d.totp ?? d.totpPolicy ?? {};

  const pick = (...values: any[]) =>
    values.find((value) => value !== undefined && value !== null);

  return {
    session: {
      idleMinutes: Number(
        pick(session.idleMinutes, d["session.idleMinutes"], d.idleMinutes, 15)
      ),
      absoluteHours: Number(
        pick(session.absoluteHours, d["session.absoluteHours"], d.absoluteHours, 12)
      ),
    },
    rateLimit: {
      perIpPerMinute: Number(
        pick(
          rateLimit.perIpPerMinute,
          rateLimit.perIpPerMin,
          d["rateLimit.perIpPerMinute"],
          d["rateLimit.perIpPerMin"],
          d.perIpPerMinute,
          30
        )
      ),
      perUserPerMinute: Number(
        pick(
          rateLimit.perUserPerMinute,
          rateLimit.perUserPerMin,
          rateLimit.perAdminPerMin,
          d["rateLimit.perUserPerMinute"],
          d["rateLimit.perAdminPerMin"],
          d.perUserPerMinute,
          120
        )
      ),
      authPer15Minutes: Number(
        pick(
          rateLimit.authPer15Minutes,
          d["rateLimit.authPer15Minutes"],
          d.authPer15Minutes,
          5
        )
      ),
      enabled: Boolean(
        pick(rateLimit.enabled, d["rateLimit.enabled"], d.enabled, true)
      ),
    },
    totp: {
      requireForAll: Boolean(
        pick(
          totp.requireForAll,
          totp.requiredForAll,
          d["totp.requireForAll"],
          d.requireTotp,
          false
        )
      ),
      allowRecoveryCodes: Boolean(
        pick(
          totp.allowRecoveryCodes,
          d["totp.allowRecoveryCodes"],
          true
        )
      ),
    },
  };
}

export function normalizeAccessSettings(response: unknown): AccessSettings {
  const root: any = apiData<any>(response) ?? {};
  const d: any = root.settings ?? root;
  const locations = extractList<LocationOption & { allowed?: boolean; access?: string }>(
    d.locations ?? d.nodes ?? d,
    ["locations", "nodes", "items", "results"]
  );
  const zones = extractList<ZoneOption>(
    d.zones ?? d.zoneAccess ?? d,
    ["zones", "items", "results"]
  );

  return {
    locations,
    zones,
    unassignedEmployees: Number(
      d.unassignedEmployees ?? d.unassigned ?? d.unassignedCount ?? 0
    ),
  };
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

export const adminRbacAPI = {
  // Auth -------------------------------------------------------------------
  signin: (payload: { email: string; password: string }) =>
    instance.post("/admin/signin", payload, {
      headers: { Authorization: undefined },
    }),
  verifyLoginTotp: (payload: { mfaToken: string; code: string }) =>
    instance.post("/api/admin/auth/totp/verify", payload, {
      headers: { Authorization: undefined },
    }),
  getMe: () => instance.get("/admin/me"),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    instance.post("/api/admin/me/change-password", payload),
  logoutAll: () => instance.post("/api/admin/me/logout-all"),

  // Self-service TOTP ------------------------------------------------------
  setupTotp: () => instance.post("/api/admin/me/totp/setup"),
  verifyTotpSetup: (payload: { code: string }) =>
    instance.post("/api/admin/me/totp/verify", payload),
  disableTotp: (payload: { code: string }) =>
    instance.post("/api/admin/me/totp/disable", payload),

  // Roles ------------------------------------------------------------------
  getPermissionCatalog: () => instance.get("/api/admin/permissions/catalog"),
  getRoles: () => instance.get("/api/admin/roles"),
  getRole: (id: string) => instance.get(`/api/admin/roles/${id}`),
  createRole: (payload: Partial<Role>) => instance.post("/api/admin/roles", payload),
  updateRole: (id: string, payload: Partial<Role>) =>
    instance.patch(`/api/admin/roles/${id}`, payload),
  deleteRole: (id: string) => instance.delete(`/api/admin/roles/${id}`),

  // Employees --------------------------------------------------------------
  getEmployees: (params?: Record<string, unknown>) =>
    instance.get("/api/admin/employees", { params }),
  getEmployee: (id: string) => instance.get(`/api/admin/employees/${id}`),
  createEmployee: (payload: EmployeeInput) =>
    instance.post("/api/admin/employees", payload),
  updateEmployee: (id: string, payload: Partial<EmployeeInput>) =>
    instance.patch(`/api/admin/employees/${id}`, payload),
  resetEmployeePassword: (id: string) =>
    instance.post(`/api/admin/employees/${id}/reset-password`),
  resetEmployeeTotp: (id: string) =>
    instance.post(`/api/admin/employees/${id}/reset-totp`),
  disableEmployee: (id: string) =>
    instance.post(`/api/admin/employees/${id}/disable`),
  enableEmployee: (id: string) => instance.post(`/api/admin/employees/${id}/enable`),

  // Settings ---------------------------------------------------------------
  getSecuritySettings: () => instance.get("/api/admin/settings/security"),
  updateSecuritySettings: (payload: Partial<SecuritySettings>) =>
    instance.patch("/api/admin/settings/security", payload),
  getAccessSettings: () => instance.get("/api/admin/settings/access"),
  updateAccessSettings: (payload: unknown) =>
    instance.patch("/api/admin/settings/access", payload),

  // Location/zone options used by the employee and role editors ------------
  getLocations: async (params?: Record<string, unknown>) => {
    try {
      const response = await instance.get("/api/admin/inventory/nodes", {
        params: { limit: 500, ...params },
      });
      return normalizeLocations(response);
    } catch {
      try {
        const response = await instance.get("/api/admin/settings/access");
        return normalizeAccessSettings(response).locations;
      } catch {
        return [];
      }
    }
  },
  getZones: async () => {
    try {
      const response = await instance.get("/api/admin/inventory/nodes", {
        params: { type: "ZONE", limit: 500 },
      });
      return normalizeLocations(response) as unknown as ZoneOption[];
    } catch {
      try {
        const response = await instance.get("/api/admin/settings/access");
        return normalizeAccessSettings(response).zones;
      } catch {
        return [];
      }
    }
  },
};
