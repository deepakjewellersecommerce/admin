import Logo from "@/components/common/logo";
import { ScrollArea } from "@/components/ui/scroll-area";
import { navGroups, canAccessNavItem, type NavItem } from "@/config/nav";
import { useCan } from "@/hooks/use-can";
import { cn } from "@/lib/utils";
import { PropsWithClassName } from "@/types";
import { Link, useLocation } from "react-router-dom";

const Sidebar = ({ className }: PropsWithClassName) => {
  const location = useLocation();
  const { isSuperAdmin, permissions } = useCan();
  const permissionKeys = permissions.map((permission) => permission.key);

  const isItemActive = (item: NavItem) => {
    const fullPath = `/dashboard${item.href === "/" ? "" : item.href}`;
    if (item.href === "/") {
      return (
        location.pathname === "/dashboard" || location.pathname === "/dashboard/"
      );
    }
    return (
      location.pathname === fullPath ||
      location.pathname.startsWith(`${fullPath}/`)
    );
  };

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        canAccessNavItem(item, isSuperAdmin, permissionKeys)
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside className={cn("bg-white", className)}>
      <ScrollArea className="h-screen py-6">
        <div className="px-6 mb-8">
          <Logo className="text-primary" thickness="thick" />
        </div>

        <div className="space-y-6 px-3">
          {visibleGroups.map((group) => {
            const GroupIcon = group.icon;
            return (
              <div key={group.label}>
                <div className="flex items-center gap-2 px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {GroupIcon ? <GroupIcon size={13} /> : null}
                  <span>{group.label}</span>
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item);
                    return (
                      <Link
                        key={`${group.label}-${item.href}`}
                        to={`/dashboard${item.href === "/" ? "" : item.href}`}
                      >
                        <div
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                            active
                              ? "bg-gray-100 font-medium text-gray-900"
                              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          )}
                        >
                          {Icon ? <Icon size={18} /> : null}
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
};

export default Sidebar;
