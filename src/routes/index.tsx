import type { ReactNode } from "react";
import { Navigate, useRoutes } from "react-router-dom";
import RequirePermission from "@/auth-guard/require-permission";
import {
  AddBannerForm,
  AddBlogForm,
  AddBrandForm,
  AddCategory,
  AddColorForm,
  AddCouponForm,
  AddProductPage,
  AddProductVariant,
  BannersList,
  BlogsList,
  BrandsList,
  CartView,
  UserProfile,
  CategoryList,
  CategoryPage,
  ColorList,
  CompactLayout,
  CouponsList,
  DashboardAppPage,
  DashboardLayout,
  EditCategoryForm,
  EditColorForm,
  EditCouponForm,
  LoginPage,
  LoyaltyProgramSettings,
  LoyaltyUsersList,
  MetalGroupPricingDashboard,
  MetalPriceDashboard,
  NoticationPage,
  PriceComponentsPage,
  OrderView,
  OrdersList,
  Page404,
  ProductListPage,
  ProductRatingPage,
  ProductVariantList,
  UpdateBannerForm,
  UpdateBlogForm,
  UpdateBrandForm,
  UpdateProductForm,
  UpdateProductImage,
  UpdateProductVariant,
  UploadProducts,
  UsersList,
  WebSettingsForm,
  SubcategoriesPage,
  CategoryManagementPage,
  SubcategoryListPage,
  AddCategoryPage,
  AddSubcategoryPage,
  CategoryHierarchyPage,
  ProductPricingPage,
  MetalPriceHistoryPage,
  PricingConfiguratorPage,
  HotSwapPoliciesPage,
  DashboardKPIsPage,
  AnalyticsInventoryPage,
  AnalyticsCustomersPage,
  AnalyticsOrdersPage,
  AnalyticsFinancialPage,
  GstReportPage,
  ForbiddenPage,
  RolesPage,
  EmployeesPage,
  SecuritySettingsPage,
  AccessSettingsPage,
  WarehouseOverviewPage,
  WarehouseTreePage,
  WarehouseBoxesPage,
  WarehouseBoxDetailPage,
  WarehouseMovementsPage,
  GatePassesPage,
  GatePassDetailPage,
  TransfersPage,
  GatePassSlaPage,
  HardwarePage,
  CustomerKycPage,
  KycRetentionPage,
  AuditsPage,
  AuditDetailPage,
  PouchesPage,
  PouchDetailPage,
  AuditSettingsPage,
  InvoicesPage,
  InvoiceDetailPage,
  GstSettingsPage,
} from "./elements";
import ProductRatingList from "@/components/product-rating/product-rating-list";
import UpdateRatingForm from "@/components/review/update-review-form";
import AddReviewForm from "@/components/review/add-review-form";
import UploadVarients from "@/components/products/upload-varients";

// ----------------------------------------------------------------------

function protect(permission: string, element: ReactNode) {
  return (
    <RequirePermission permission={permission}>{element}</RequirePermission>
  );
}

function protectSuperAdmin(element: ReactNode) {
  return <RequirePermission superAdminOnly>{element}</RequirePermission>;
}

export default function Router() {
  return useRoutes([
    {
      path: "/",
      children: [
        { element: <Navigate to={"/auth/login"} />, index: true },

        {
          element: <CompactLayout />,
          children: [{ path: "404", element: <Page404 /> }],
        },
        { path: "*", element: <Navigate to="/404" replace /> },
      ],
    },
    {
      path: "auth/",
      children: [
        {
          path: "login",
          element: <LoginPage />,
        },
      ],
    },
    {
      path: "dashboard/",
      errorElement: <Page404 />,
      Component: DashboardLayout,
      children: [
        {
          path: "",
          index: true,
          element: protect("dashboard.view", <DashboardAppPage />),
        },

        // Phase 1 — RBAC, employees, security settings
        { path: "roles", element: protectSuperAdmin(<RolesPage />) },
        {
          path: "employees",
          element: protectSuperAdmin(<EmployeesPage />),
        },
        {
          path: "settings/security",
          element: protect("settings.view", <SecuritySettingsPage />),
        },
        {
          path: "settings/access",
          element: protect("settings.view", <AccessSettingsPage />),
        },
        {
          path: "settings/kyc-retention",
          element: protect("settings.edit_security", <KycRetentionPage />),
        },
        {
          path: "customers/:id/kyc",
          element: protect("customers.kyc_view", <CustomerKycPage />),
        },
        { path: "forbidden", element: <ForbiddenPage /> },
        // Phase 7 — GST invoices and provider configuration
        { path: "invoices", element: protect("invoices.view", <InvoicesPage />) },
        { path: "invoices/:id", element: protect("invoices.view", <InvoiceDetailPage />) },
        { path: "settings/gst", element: protect("invoices.configure", <GstSettingsPage />) },

        // Analytics Routes
        {
          path: "analytics/kpis",
          element: protect("dashboard.view", <DashboardKPIsPage />),
        },
        {
          path: "analytics/orders",
          element: protect("dashboard.view", <AnalyticsOrdersPage />),
        },
        {
          path: "analytics/customers",
          element: protect("dashboard.view", <AnalyticsCustomersPage />),
        },
        {
          path: "analytics/inventory",
          element: protect("inventory.view", <AnalyticsInventoryPage />),
        },
        {
          path: "analytics/financial",
          element: protect("dashboard.view_financial", <AnalyticsFinancialPage />),
        },
        {
          path: "reports/gst",
          element: protect("reports.gst", <GstReportPage />),
        },
        // Hardware (Phase 3)
        {
          path: "hardware",
          element: protect("hardware.view", <HardwarePage />),
        },
        // Warehouse routes (Phase 2)
        {
          path: "warehouse",
          element: protect("inventory.view", <WarehouseOverviewPage />),
        },
        {
          path: "warehouse/tree",
          element: protect("inventory.view", <WarehouseTreePage />),
        },
        {
          path: "warehouse/boxes",
          element: protect("inventory.view", <WarehouseBoxesPage />),
        },
        {
          path: "warehouse/boxes/:id",
          element: protect("inventory.view", <WarehouseBoxDetailPage />),
        },
        {
          path: "warehouse/movements",
          element: protect("inventory.view", <WarehouseMovementsPage />),
        },
        { path: "warehouse/transfers", element: protect("inventory.view", <TransfersPage />) },
        { path: "warehouse/gate-passes", element: protect("gatepass.view", <GatePassesPage />) },
        { path: "warehouse/gate-passes/:id", element: protect("gatepass.view", <GatePassDetailPage />) },
        { path: "warehouse/audits", element: protect("inventory.audit_run", <AuditsPage />) },
        { path: "warehouse/audits/:id", element: protect("inventory.audit_run", <AuditDetailPage />) },
        { path: "warehouse/pouches", element: protect("inventory.view", <PouchesPage />) },
        { path: "warehouse/pouches/:id", element: protect("inventory.view", <PouchDetailPage />) },
        { path: "settings/audit", element: protect("inventory.audit_configure", <AuditSettingsPage />) },
        { path: "settings/gate-pass-sla", element: protect("gatepass.configure_sla", <GatePassSlaPage />) },
        {
          path: "coupons/list",
          element: protect("catalog.edit", <CouponsList />),
        },
        {
          path: "coupons/add",
          element: protect("catalog.edit", <AddCouponForm />),
        },
        {
          path: "coupons/edit/:id",
          element: protect("catalog.edit", <EditCouponForm />),
        },
        {
          path: "orders/list",
          element: protect("orders.view", <OrdersList />),
        },
        {
          path: "brands/list",
          element: protect("catalog.edit", <BrandsList />),
        },
        {
          path: "brands/add",
          element: protect("catalog.edit", <AddBrandForm />),
        },
        {
          path: "brands/edit/:id",
          element: protect("catalog.edit", <UpdateBrandForm />),
        },
        {
          path: "banners/list",
          element: protect("catalog.edit", <BannersList />),
        },
        {
          path: "banners/add",
          element: protect("catalog.edit", <AddBannerForm />),
        },
        {
          path: "banners/update/:id",
          element: protect("catalog.edit", <UpdateBannerForm />),
        },
        {
          path: "orders/:id",
          element: protect("orders.view", <OrderView />),
        },
        {
          path: "products/add",
          element: protect("products.edit", <AddProductPage />),
        },
        {
          path: "products/view/:id",
          element: protect("products.view", <ProductVariantList />),
        },
        {
          path: "products/varients",
          element: protect("products.edit", <UploadVarients />),
        },
        {
          path: "products/rating/:productId",
          element: protect("products.view", <ProductRatingList />),
        },
        {
          path: "product_ratings/:id",
          element: protect("products.edit", <UpdateRatingForm />),
        },
        {
          path: "product/add_rating/:id",
          element: protect("products.edit", <AddReviewForm />),
        },
        {
          path: "product-variant/:productVariantId/edit",
          element: protect("products.edit", <UpdateProductVariant />),
        },
        {
          path: "product/images/:productId/:colorId",
          element: protect("products.edit", <UpdateProductImage />),
        },
        {
          path: "product-variant/:id/add",
          element: protect("products.edit", <AddProductVariant />),
        },
        {
          path: "products/list",
          element: protect("products.view", <ProductListPage />),
        },
        {
          path: "products/edit/:id",
          element: protect("products.edit", <UpdateProductForm />),
        },
        {
          path: "products/:id/pricing",
          element: protect("pricing.view", <ProductPricingPage />),
        },
        {
          path: "settings/web",
          element: protect("settings.edit", <WebSettingsForm />),
        },
        {
          path: "notifications",
          element: protect("dashboard.view", <NoticationPage />),
        },
        {
          path: "categories/list",
          element: protect("catalog.view", <CategoryList />),
        },
        {
          path: "categories/hierarchy",
          element: protect("catalog.view", <CategoryHierarchyPage />),
        },
        {
          path: "categories/add",
          element: protect("catalog.edit", <AddCategory />),
        },
        {
          path: "categories/view/:id",
          element: protect("catalog.view", <CategoryPage />),
        },
        {
          path: "categories/edit/:id",
          element: protect("catalog.edit", <EditCategoryForm />),
        },
        {
          path: "products/upload",
          element: protect("products.bulk_upload", <UploadProducts />),
        },
        {
          path: "products/ratings",
          element: protect("products.view", <ProductRatingPage />),
        },
        {
          path: "users/list",
          element: protect("customers.view", <UsersList />),
        },
        {
          path: "users/cart/:id",
          element: protect("customers.view", <CartView />),
        },
        {
          path: "users/:id",
          element: protect("customers.view", <UserProfile />),
        },
        {
          path: "blogs/list",
          element: protect("catalog.edit", <BlogsList />),
        },
        {
          path: "blogs/add",
          element: protect("catalog.edit", <AddBlogForm />),
        },
        {
          path: "blogs/:id",
          element: protect("catalog.edit", <UpdateBlogForm />),
        },
        {
          path: "loyalty/users",
          element: protect("customers.view", <LoyaltyUsersList />),
        },
        {
          path: "loyalty/settings",
          element: protect("customers.edit", <LoyaltyProgramSettings />),
        },
        {
          path: "colors/list",
          element: protect("catalog.view", <ColorList />),
        },
        {
          path: "colors/add",
          element: protect("catalog.edit", <AddColorForm />),
        },
        {
          path: "colors/:id/edit",
          element: protect("catalog.edit", <EditColorForm />),
        },
        // Multi-Metal Pricing & Catalog Routes
        {
          path: "pricing/dashboard",
          element: protect("pricing.view", <MetalPriceDashboard />),
        },
        {
          path: "pricing/metals",
          element: protect("pricing.view", <MetalGroupPricingDashboard />),
        },
        {
          path: "pricing/metal-price-history",
          element: protect("pricing.view", <MetalPriceHistoryPage />),
        },
        {
          path: "catalog/categories",
          element: protect("catalog.view", <CategoryManagementPage />),
        },
        {
          path: "catalog/hierarchy",
          element: protect("catalog.view", <CategoryHierarchyPage />),
        },
        {
          path: "catalog/categories/add",
          element: protect("catalog.edit", <AddCategoryPage />),
        },
        {
          path: "catalog/categories/:categoryId",
          element: protect("catalog.view", <SubcategoryListPage />),
        },
        {
          path: "catalog/categories/:categoryId/add",
          element: protect("catalog.edit", <AddSubcategoryPage />),
        },
        {
          path: "catalog/categories/:categoryId/:subId",
          element: protect("catalog.view", <SubcategoryListPage />),
        },
        {
          path: "catalog/categories/:categoryId/:subId/add",
          element: protect("catalog.edit", <AddSubcategoryPage />),
        },
        {
          path: "catalog/subcategories",
          element: protect("catalog.view", <SubcategoriesPage />),
        },
        {
          path: "catalog/price-components",
          element: protect("pricing.view", <PriceComponentsPage />),
        },
        {
          path: "pricing/configurator",
          element: protect("pricing.view", <PricingConfiguratorPage />),
        },
        {
          path: "pricing/hot-swap",
          element: protect("pricing.view", <HotSwapPoliciesPage />),
        },
      ],
    },
    {
      path: "*",
      element: <Navigate to="/404" replace />,
    },
  ]);
}
