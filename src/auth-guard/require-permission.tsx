import type { PropsWithChildren } from "react";
import LoadingScreen from "@/components/common/loading-screen";
import ForbiddenPage from "@/pages/dashboard/forbidden";
import { useCan } from "@/hooks/use-can";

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
  const { can, isSuperAdmin, isLoading } = useCan();

  if (isLoading) return <LoadingScreen />;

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
