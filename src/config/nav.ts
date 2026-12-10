import {
  BarChart3,
  Box,
  Coins,
  Cpu,
  FileKey2,
  FileSpreadsheet,
  GalleryVertical,
  History,
  Layers,
  PackageSearch,
  Palette,
  PenBox,
  Receipt,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
  ShoppingCart,
  TicketIcon,
  TrendingUp,
  UserCog,
  Users,
  UsersRound,
  ArrowLeftRight,
  ClipboardCheck,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  permission?: string;
  icon?: LucideIcon;
  superAdminOnly?: boolean;
};

export type NavGroup = {
  label: string;
  icon?: LucideIcon;
  items: NavItem[];
};

/**
 * Sidebar navigation is data-driven. Every item names the permission that
 * makes it visible; the backend remains the source of truth for enforcement.
 *
 * `href` values are relative to `/dashboard`.
 */
export const navGroups: NavGroup[] = [
  {
    label: "Dashboard",
    icon: BarChart3,
    items: [
      { label: "Overview", href: "/", permission: "dashboard.view", icon: TrendingUp },
      { label: "KPIs & Alerts", href: "/analytics/kpis", permission: "dashboard.view", icon: BarChart3 },
      { label: "Orders & Revenue", href: "/analytics/orders", permission: "dashboard.view", icon: ShoppingCart },
      { label: "Customers", href: "/analytics/customers", permission: "dashboard.view", icon: UsersRound },
      { label: "Inventory", href: "/analytics/inventory", permission: "inventory.view", icon: PackageSearch },
      { label: "Financial", href: "/analytics/financial", permission: "dashboard.view_financial", icon: Receipt },
    ],
  },
  {
    label: "Catalog & Pricing",
    icon: Box,
    items: [
      { label: "Products", href: "/products/list", permission: "products.view", icon: Box },
      { label: "Categories", href: "/catalog/categories", permission: "catalog.view", icon: Layers },
      { label: "Colors", href: "/colors/list", permission: "catalog.view", icon: Palette },
      { label: "Price Components", href: "/catalog/price-components", permission: "pricing.view", icon: Coins },
      { label: "Pricing Configurator", href: "/pricing/configurator", permission: "pricing.view", icon: SlidersHorizontal },
      { label: "Hot-Swap Policies", href: "/pricing/hot-swap", permission: "pricing.view", icon: Zap },
      { label: "Metal Pricing", href: "/pricing/metals", permission: "pricing.view", icon: Coins },
      { label: "Price History", href: "/pricing/metal-price-history", permission: "pricing.view", icon: History },
      { label: "Banners", href: "/banners/list", permission: "catalog.edit", icon: GalleryVertical },
      { label: "Coupons", href: "/coupons/list", permission: "catalog.edit", icon: TicketIcon },
      { label: "Blog", href: "/blogs/list", permission: "catalog.edit", icon: PenBox },
    ],
  },
  {
    label: "Sales & Compliance",
    icon: Receipt,
    items: [
      { label: "Orders", href: "/orders/list", permission: "orders.view", icon: ShoppingCart },
      { label: "GST Invoices", href: "/invoices", permission: "invoices.view", icon: Receipt },
      { label: "Customers", href: "/users/list", permission: "customers.view", icon: Users },
      { label: "GST Report", href: "/reports/gst", permission: "reports.gst", icon: FileSpreadsheet },
      { label: "Loyalty", href: "/loyalty/users", permission: "customers.view", icon: UsersRound },
    ],
  },
  {
    label: "Administration",
    icon: ShieldCheck,
    items: [
      { label: "Employees", href: "/employees", icon: UserCog, superAdminOnly: true },
      { label: "Roles & Permissions", href: "/roles", icon: ShieldCheck, superAdminOnly: true },
      { label: "Hardware Diagnostics", href: "/hardware", permission: "hardware.view", icon: Cpu },
      { label: "Security Settings", href: "/settings/security", permission: "settings.view", icon: ShieldCheck },
      { label: "GST Settings", href: "/settings/gst", permission: "invoices.configure", icon: Receipt },
      { label: "Access Settings", href: "/settings/access", permission: "settings.view", icon: Layers },
      { label: "Web Settings", href: "/settings/web", permission: "settings.edit", icon: Settings2 },
      { label: "KYC Retention", href: "/settings/kyc-retention", permission: "settings.edit_security", icon: FileKey2 },
      { label: "Notifications", href: "/notifications", permission: "dashboard.view", icon: Receipt },
    ],
  },
  {
    label: "Warehouse",
    icon: Box,
    items: [
      { label: "Overview", href: "/warehouse", permission: "inventory.view", icon: BarChart3 },
      { label: "Warehouse Tree", href: "/warehouse/tree", permission: "inventory.view", icon: Layers },
      { label: "Boxes", href: "/warehouse/boxes", permission: "inventory.view", icon: Box },
      { label: "Movements", href: "/warehouse/movements", permission: "inventory.view", icon: History },
      { label: "Transfers", href: "/warehouse/transfers", permission: "inventory.view", icon: ArrowLeftRight },
      { label: "Gate Passes", href: "/warehouse/gate-passes", permission: "gatepass.view", icon: ClipboardCheck },
      { label: "Gate-pass SLA", href: "/settings/gate-pass-sla", permission: "gatepass.configure_sla", icon: ShieldCheck },
      { label: "Daily Audits", href: "/warehouse/audits", permission: "inventory.audit_run", icon: ClipboardCheck },
      { label: "Lot Pouches", href: "/warehouse/pouches", permission: "inventory.view", icon: Box },
      { label: "Audit Settings", href: "/settings/audit", permission: "inventory.audit_configure", icon: Settings2 },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((group) => group.items);

export function navItemPath(item: NavItem): string {
  return `/dashboard${item.href === "/" ? "" : item.href}`;
}

/**
 * Landing route = first item the employee is allowed to open.
 * Super admins can open everything.
 */
export function getFirstAllowedPath(
  isSuperAdmin: boolean,
  permissionKeys: Iterable<string>
): string {
  const keys = new Set(permissionKeys);

  for (const item of allNavItems) {
    if (!item.permission) return navItemPath(item);
    if (isSuperAdmin || keys.has(item.permission) || keys.has("*")) {
      return navItemPath(item);
    }
  }

  return "/dashboard/forbidden";
}

export function canAccessNavItem(
  item: NavItem,
  isSuperAdmin: boolean,
  permissionKeys: Iterable<string>
): boolean {
  if (item.superAdminOnly && !isSuperAdmin) return false;
  if (!item.permission) return true;
  if (isSuperAdmin) return true;

  const keys = new Set(permissionKeys);
  return keys.has(item.permission) || keys.has("*");
}
