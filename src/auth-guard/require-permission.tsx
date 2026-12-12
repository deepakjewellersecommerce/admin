import type { PropsWithChildren } from "react";
import LoadingScreen from "@/components/common/loading-screen";
import ForbiddenPage from "@/pages/dashboard/forbidden";
import { useCan } from "@/hooks/use-can";
import SessionUnverified from "@/auth-guard/session-unverified";

type RequirePermissionProps = PropsWithChildren<{
  permission?: string;
  superAdminOnly?: boolean;
}>;

/**
 * Route-level guard. Renders the 403 page rather than redirecting so the
 * employee can see which permission is missing.
 */
export default function RequirePermission({
  permission,
  superAdminOnly = false,
  children,
}: RequirePermissionProps) {
  const { can, isSuperAdmin, isLoading, isError, errorStatus, refetch } =
    useCan();

  if (isLoading) return <LoadingScreen />;

  // A failed permission lookup is not a missing permission: 401 is handled by AuthGuard's redirect,
  // anything else gets a retry screen instead of a 403.
  if (isError && errorStatus !== 401) {
    return <SessionUnverified onRetry={refetch} />;
  }

  const allowed =
    (!permission || can(permission)) && (!superAdminOnly || isSuperAdmin);

  if (!allowed) {
    return (
      <ForbiddenPage
        requiredPermission={permission}
        superAdminOnly={superAdminOnly}
      />
    );
  }

  return <>{children}</>;
}
