import { Suspense, ComponentType, ReactElement, lazy } from 'react';
import LoadingScreen from '@/components/common/loading-screen';

// ----------------------------------------------------------------------

const Loadable = <T extends object>(Component: ComponentType<T>) => {

  const LoadableComponent = (props: T): ReactElement => (
    <Suspense fallback={<LoadingScreen />}>
      <Component {...props} />
    </Suspense>
  );

  return LoadableComponent;
};


// ----------------------------------------------------------------------

export const Page404 = Loadable(lazy(() => import('@/pages/404')));
export const LoginPage = Loadable(lazy(() => import('@/pages/auth/login')));

//Dashboard Pages ------------------------------------------------------------
export const DashboardAppPage = Loadable(lazy(() => import('@/pages/dashboard/app')));
export const AddProductPage = Loadable(lazy(() => import('@/pages/dashboard/add-product')));
export const ProductRatingPage = Loadable(lazy(() => import('@/pages/dashboard/product-rating')));


export const DashboardLayout = Loadable(lazy(() => import("@/layout/dashboard-layout")));
export const CompactLayout = Loadable(lazy(() => import("@/layout/compact-layout")));
export const ProductListPage = Loadable(lazy(() => import("@/pages/dashboard/product-list")));
export const UploadProducts = Loadable(lazy(() => import("@/components/products/upload-products")));
export const AddCategory = Loadable(lazy(() => import("@/pages/dashboard/category/add-category")));
export const CategoryList = Loadable(lazy(() => import("@/components/category/category-list")));
export const UsersList = Loadable(lazy(() => import("@/components/users/users-list")));
export const BlogsList = Loadable(lazy(() => import("@/components/blogs/blog-list")));
export const ColorList = Loadable(lazy(() => import("@/components/colors/color-list")));
export const AddColorForm = Loadable(lazy(() => import("@/components/colors/add-color-form")));
export const EditColorForm = Loadable(lazy(() => import("@/components/colors/edit-color-form")));
export const CategoryPage = Loadable(lazy(() => import("@/components/category/category-page")));
export const EditCategoryForm = Loadable(lazy(() => import("@/components/category/edit-category-form")));
export const ProductVariantList = Loadable(lazy(() => import("@/components/product-variant/product-variant-list")));
export const AddProductVariant = Loadable(lazy(() => import("@/components/product-variant/add-product-variant")));
export const UpdateProductVariant = Loadable(lazy(() => import("@/components/product-variant/update-product-variant")));
export const OrdersList = Loadable(lazy(() => import("@/components/order/order-list")));
export const OrderView = Loadable(lazy(() => import("@/components/order/order-view")));
export const CouponsList = Loadable(lazy(() => import("@/components/coupons/coupon-list")));
export const AddCouponForm = Loadable(lazy(() => import("@/components/coupons/add-coupon")));
export const CartView = Loadable(lazy(() => import("@/components/users/user-cart-view")));
export const UserProfile = Loadable(lazy(() => import("@/components/users/user-profile")));
export const AddBlogForm = Loadable(lazy(() => import("@/components/blogs/add-blog-form")));
export const UpdateProductImage = Loadable(lazy(() => import("@/components/product-variant/update-product-image")));
export const UpdateProductForm = Loadable(lazy(() => import("@/components/products/update-product-form")));
export const UpdateBlogForm = Loadable(lazy(() => import("@/components/blogs/update-blog-form")));
export const BrandsList = Loadable(lazy(() => import("@/components/brand/brand-list")));
export const UpdateBrandForm = Loadable(lazy(() => import("@/components/brand/update-brand-form")));
export const AddBrandForm = Loadable(lazy(() => import("@/components/brand/add-brand-form")));
export const EditCouponForm = Loadable(lazy(() => import("@/components/coupons/edit-coupon")));
export const BannersList = Loadable(lazy(() => import("@/components/banner/banner-list")));
export const AddBannerForm = Loadable(lazy(() => import("@/components/banner/add-banner-form")));
export const UpdateBannerForm = Loadable(lazy(() => import("@/components/banner/update-banner-form")));
export const NoticationPage = Loadable(lazy(() => import("@/components/notifications")));
export const WebSettingsForm = Loadable(lazy(() => import("@/pages/dashboard/web-settings")));

// Loyalty Management
export const LoyaltyUsersList = Loadable(lazy(() => import("@/components/loyalty/loyalty-users-list")));
export const LoyaltyProgramSettings = Loadable(lazy(() => import("@/components/loyalty/loyalty-program-settings")));

// Multi-Metal Pricing & Catalog Management
export const MetalPricingDashboard = Loadable(lazy(() => import("@/pages/dashboard/metal-pricing")));
export const MetalGroupPricingDashboard = Loadable(lazy(() => import("@/pages/dashboard/metal-group-pricing")));
export const MetalPriceDashboard = Loadable(lazy(() => import("@/pages/dashboard/metal-price-dashboard")));
export const CategoryHierarchyPage = Loadable(lazy(() => import("@/pages/dashboard/category-hierarchy")));
export const SubcategoriesPage = Loadable(lazy(() => import("@/pages/dashboard/subcategories")));
export const PriceComponentsPage = Loadable(lazy(() => import("@/pages/dashboard/price-components")));
export const CategoryManagementPage = Loadable(lazy(() => import("@/pages/dashboard/category-management")));
export const SubcategoryListPage = Loadable(lazy(() => import("@/pages/dashboard/subcategory-list")));
export const AddCategoryPage = Loadable(lazy(() => import("@/pages/dashboard/add-category")));
export const AddSubcategoryPage = Loadable(lazy(() => import("@/pages/dashboard/add-subcategory")));
export const ProductPricingPage = Loadable(lazy(() => import("@/pages/dashboard/product-pricing")));
export const MetalPriceHistoryPage = Loadable(lazy(() => import("@/pages/dashboard/metal-price-history")));

// Phase 4 — Pricing Configurator & Hot-Swap Policies
export const PricingConfiguratorPage = Loadable(lazy(() => import("@/pages/dashboard/pricing/configurator")));
export const HotSwapPoliciesPage = Loadable(lazy(() => import("@/pages/dashboard/pricing/hot-swap")));

// Analytics Pages
export const DashboardKPIsPage = Loadable(lazy(() => import("@/pages/dashboard/dashboard-kpis")));
export const AnalyticsInventoryPage = Loadable(lazy(() => import("@/pages/dashboard/analytics-inventory")));
export const AnalyticsCustomersPage = Loadable(lazy(() => import("@/pages/dashboard/analytics-customers")));
export const AnalyticsOrdersPage = Loadable(lazy(() => import("@/pages/dashboard/analytics-orders")));
export const AnalyticsFinancialPage = Loadable(lazy(() => import("@/pages/dashboard/analytics-financial")));

// Reports
export const GstReportPage = Loadable(lazy(() => import("@/pages/dashboard/gst-report")));

// Phase 1 — RBAC, employees, security settings
export const ForbiddenPage = Loadable(lazy(() => import('@/pages/dashboard/forbidden')));
export const RolesPage = Loadable(lazy(() => import('@/pages/dashboard/roles/roles')));
export const EmployeesPage = Loadable(lazy(() => import('@/pages/dashboard/employees/employees')));
export const SecuritySettingsPage = Loadable(lazy(() => import('@/pages/dashboard/settings/security')));
export const AccessSettingsPage = Loadable(lazy(() => import('@/pages/dashboard/settings/access')));
// Hardware (Phase 3)
export const HardwarePage = Loadable(lazy(() => import("@/pages/dashboard/hardware/hardware")));
// Phase 8 — customer KYC vault and retention controls
export const CustomerKycPage = Loadable(lazy(() => import("@/pages/dashboard/customers/kyc")));
export const KycRetentionPage = Loadable(lazy(() => import("@/pages/dashboard/settings/kyc-retention")));
// Warehouse (Phase 2)
export const WarehouseOverviewPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/overview")));
export const WarehouseTreePage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/tree")));
export const WarehouseBoxesPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/boxes")));
export const WarehouseBoxDetailPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/box-detail")));
export const WarehouseMovementsPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/movements")));
export const GatePassesPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/gate-passes")));
export const GatePassDetailPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/gate-pass-detail")));
export const TransfersPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/transfers")));
export const GatePassSlaPage = Loadable(lazy(() => import("@/pages/dashboard/settings/gate-pass-sla")));
// Phase 6 — daily audits, lot pouches and audit policy
export const AuditsPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/audits")));
export const AuditDetailPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/audit-detail")));
export const PouchesPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/pouches")));
export const PouchDetailPage = Loadable(lazy(() => import("@/pages/dashboard/warehouse/pouch-detail")));
export const AuditSettingsPage = Loadable(lazy(() => import("@/pages/dashboard/settings/audit")));

// Phase 7 — GST invoices and settings
export const InvoicesPage = Loadable(lazy(() => import("@/pages/dashboard/invoices/invoices")));
export const InvoiceDetailPage = Loadable(lazy(() => import("@/pages/dashboard/invoices/invoice-detail")));
export const GstSettingsPage = Loadable(lazy(() => import("@/pages/dashboard/settings/gst")));
