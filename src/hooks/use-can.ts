import { useMemo } from "react";
import { isAxiosError } from "axios";
import { useAdminMe } from "@/lib/react-query/admin-rbac-query";
import { getFirstAllowedPath } from "@/config/nav";
import type { MeAdmin, RoleSummary } from "@/lib/axios/admin-rbac-API";

export type CanContext = {
  me: MeAdmin | null;
  role: RoleSummary | null;
  isSuperAdmin: boolean;
  permissions: { key: string; scope?: "ASSIGNED" | "ALL" }[];
  can: (permission?: string | null) => boolean;
  landingPath: string;
  isLoading: boolean;
  isError: boolean;
  /** HTTP status of the failed /admin/me request (undefined for network errors). */
  errorStatus: number | undefined;
  refetch: () => void;
};

/**
 * Single source of truth for effective permissions in the UI.
 * Data comes from GET /api/admin/me and is cached by React Query.
 */
export function useCan(): CanContext {
  const query = useAdminMe();
  const data = query.data;

  return useMemo(() => {
    const isSuperAdmin = Boolean(data?.isSuperAdmin);
    const permissions = data?.permissions ?? [];
    const keys = new Set(permissions.map((permission) => permission.key));

    const can = (permission?: string | null) => {
      if (!permission) return true;
      if (isSuperAdmin) return true;
      return keys.has("*") || keys.has(permission);
    };

    return {
      me: data?.admin ?? null,
      role: data?.role ?? null,
      isSuperAdmin,
      permissions,
      can,
      landingPath:
        data?.landingRoute ??
        getFirstAllowedPath(isSuperAdmin, keys),
      isLoading: query.isLoading,
      isError: query.isError,
      errorStatus: isAxiosError(query.error)
        ? query.error.response?.status
        : undefined,
      refetch: () => void query.refetch(),
    };
  }, [data, query.isLoading, query.isError, query.error, query.refetch]);
}

export default useCan;
