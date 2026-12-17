import type { ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PublicLayout } from "@/layouts/public-layout";
import { PortalLayout } from "@/layouts/portal-layout";
import { AdminLayout } from "@/layouts/admin-layout";
import { useAuthStore } from "@/stores/auth";
import { HomePage } from "@/pages/public/home-page";
import { SolutionsPage, SolutionPage } from "@/pages/public/solutions-page";
import { ProjectsPage, ProjectDetailPage } from "@/pages/public/projects-page";
import { AboutPage } from "@/pages/public/about-page";
import { ContactPage } from "@/pages/public/contact-page";
import { FaqPage } from "@/pages/public/faq-page";
import { CalculatorPage } from "@/pages/public/calculator-page";
import { QuotePage } from "@/pages/public/quote-page";
import { NotFoundPage, PrivacyPage, TermsPage } from "@/pages/public/legal-pages";
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from "@/pages/auth/auth-pages";
import { PortalOverviewPage } from "@/pages/portal/overview-page";
import { AdminCalculatorPage, PortalCalculatorPage } from "@/pages/dashboard/calculator-page";
import { PortalEnquiriesPage, PortalProjectDetailPage, PortalProjectsPage, PortalQuotationDetailPage, PortalQuotationsPage } from "@/pages/portal/sales-pages";
import { PortalInvoicesPage, PortalPaymentsPage } from "@/pages/portal/finance-pages";
import { PortalMaintenancePage, PortalSupportPage, PortalWarrantiesPage } from "@/pages/portal/service-pages";
import { PortalNotificationsPage, PortalProfilePage } from "@/pages/portal/account-pages";
import { PortalMarketplacePage } from "@/pages/portal/marketplace-page";
import { PortalMarketplaceCheckoutPage } from "@/pages/portal/marketplace-checkout-page";
import { PortalMarketplaceProductPage } from "@/pages/portal/marketplace-product-page";
import { PortalReviewsPage } from "@/pages/portal/reviews-page";
import { AdminDashboardPage } from "@/pages/admin/dashboard-page";
import { AdminEnquiriesPage, AdminEnquiryDetailPage } from "@/pages/admin/enquiries-pages";
import { AdminQuotationsPage, AdminQuotationBuilderPage, AdminQuotationDetailPage } from "@/pages/admin/quotations-pages";
import { AdminInspectionsPage } from "@/pages/admin/inspections-page";
import { AdminCustomersPage, AdminStaffPage } from "@/pages/admin/customers-pages";
import { AdminProjectsPage, AdminProjectDetailPage } from "@/pages/admin/projects-pages";
import { AdminInvoicesPage, AdminPaymentsPage } from "@/pages/admin/billing-pages";
import { AdminInventoryPage, AdminMaintenancePage, AdminProductsPage, AdminReviewsPage, AdminSupportPage, AdminWarrantiesPage } from "@/pages/admin/operations-pages";
import { AdminOrdersPage } from "@/pages/admin/orders-page";
import { AdminNotificationsPage, AdminReportsPage, AdminSettingsPage } from "@/pages/admin/settings-pages";

function Protected({ roles, children }: { roles: Array<"ADMIN" | "STAFF" | "CUSTOMER">; children: ReactNode }) {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  if (!token || !user) {
    return <Navigate to={`/login?from=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to={user.role === "CUSTOMER" ? "/portal" : "/admin"} replace />;
  }
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="solutions" element={<SolutionsPage />} />
        <Route path="solutions/:slug" element={<SolutionPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/quote/:token" element={<QuotePage />} />

      <Route
        path="/portal"
        element={
          <Protected roles={["CUSTOMER"]}>
            <PortalLayout />
          </Protected>
        }
      >
        <Route index element={<PortalOverviewPage />} />
        <Route path="calculator" element={<PortalCalculatorPage />} />
        <Route path="enquiries" element={<PortalEnquiriesPage />} />
        <Route path="quotations" element={<PortalQuotationsPage />} />
        <Route path="quotations/:id" element={<PortalQuotationDetailPage />} />
        <Route path="projects" element={<PortalProjectsPage />} />
        <Route path="projects/:id" element={<PortalProjectDetailPage />} />
        <Route path="payments" element={<PortalPaymentsPage />} />
        <Route path="invoices" element={<PortalInvoicesPage />} />
        <Route path="support" element={<PortalSupportPage />} />
        <Route path="maintenance" element={<PortalMaintenancePage />} />
        <Route path="warranties" element={<PortalWarrantiesPage />} />
        <Route path="marketplace" element={<PortalMarketplacePage />} />
        <Route path="marketplace/checkout" element={<PortalMarketplaceCheckoutPage />} />
        <Route path="marketplace/:id" element={<PortalMarketplaceProductPage />} />
        <Route path="reviews" element={<PortalReviewsPage />} />
        <Route path="notifications" element={<PortalNotificationsPage />} />
        <Route path="profile" element={<PortalProfilePage />} />
        <Route path="*" element={<Navigate to="/portal" replace />} />
      </Route>

      <Route
        path="/admin"
        element={
          <Protected roles={["ADMIN", "STAFF"]}>
            <AdminLayout />
          </Protected>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="calculator" element={<AdminCalculatorPage />} />
        <Route path="enquiries" element={<AdminEnquiriesPage />} />
        <Route path="enquiries/:id" element={<AdminEnquiryDetailPage />} />
        <Route path="quotations" element={<AdminQuotationsPage />} />
        <Route path="quotations/new" element={<AdminQuotationBuilderPage />} />
        <Route path="quotations/:id" element={<AdminQuotationDetailPage />} />
        <Route path="quotations/:id/edit" element={<AdminQuotationBuilderPage />} />
        <Route path="inspections" element={<AdminInspectionsPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="customers/staff" element={<AdminStaffPage />} />
        <Route path="staff" element={<AdminStaffPage />} />
        <Route path="projects" element={<AdminProjectsPage />} />
        <Route path="projects/:id" element={<AdminProjectDetailPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="invoices" element={<AdminInvoicesPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="support" element={<AdminSupportPage />} />
        <Route path="maintenance" element={<AdminMaintenancePage />} />
        <Route path="warranties" element={<AdminWarrantiesPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
