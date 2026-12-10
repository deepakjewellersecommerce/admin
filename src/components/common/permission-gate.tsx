import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { useCan } from "@/hooks/use-can";
import { cn } from "@/lib/utils";

type PermissionGateProps = {
  perm: string;
  children: ReactNode;
  fallback?: ReactNode;
  /** "hide" removes the action; "disable" renders it muted and inert. */
  mode?: "hide" | "disable";
};

/**
 * Hides or disables an action when the current employee lacks `perm`.
 * The backend still enforces the permission on the API call.
 */
export function PermissionGate({
  perm,
  children,
  fallback = null,
  mode = "hide",
}: PermissionGateProps) {
  const { can } = useCan();

  if (can(perm)) return <>{children}</>;
  if (mode === "hide") return <>{fallback}</>;

  if (isValidElement(children)) {
    const element = children as ReactElement<any>;
    return cloneElement(element, {
      disabled: true,
      "aria-disabled": true,
      title: `Requires ${perm}`,
      className: cn(element.props?.className, "pointer-events-none opacity-50"),
    });
  }

  return <>{fallback}</>;
}

export default PermissionGate;
