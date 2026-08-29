import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { CmsShell } from "./components/layout/CmsShell";
import { useAuth } from "./lib/auth";
import { LiffAuthProvider } from "./lib/liff-auth";
import { CmsLoginPage, CmsDashboardPage } from "./pages/cms/LoginDashboardPages";
import { CmsFinancePage } from "./pages/cms/CmsFinancePage";
import { CmsPaymentPage } from "./pages/cms/CmsPaymentPage";
import { CmsContactsPage } from "./pages/cms/CmsContactsPage";
import {
  CmsAnnouncementsPage,
  CmsRepairsPage,
  CmsUsersPage,
} from "./pages/cms/CmsModulesPages";
import { CmsBookingPage } from "./pages/cms/CmsBookingPage";
import { CmsResidentsPage } from "./pages/cms/CmsResidentsPage";
import {
  LiffFinanceBudgetPage,
  LiffFinanceForecastPage,
  LiffFinanceHubPage,
  LiffFinanceOverviewPage,
  LiffFinanceSavingsPage,
  LiffHomePage,
} from "./pages/liff/FinancePages";
import {
  LiffAnnouncementsPage,
  LiffContactPage,
} from "./pages/liff/ContentPages";
import { LiffPaymentPage } from "./pages/liff/LiffPaymentPage";
import { LiffRepairPage } from "./pages/liff/RepairBookingPages";
import { LiffBookingPage } from "./pages/liff/LiffBookingPage";
import { LiffRegisterPage } from "./pages/liff/LiffRegisterPage";

function CmsProtected() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-[var(--color-muted)]">
        กำลังโหลด...
      </div>
    );
  }
  if (!user) return <Navigate to="/cms/login" replace />;
  return (
    <CmsShell>
      <Outlet />
    </CmsShell>
  );
}

function LiffLayout() {
  return (
    <LiffAuthProvider>
      <Outlet />
    </LiffAuthProvider>
  );
}

export function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/liff" replace />} />
      <Route
        path="/cms/login"
        element={
          loading ? null : user ? (
            <Navigate to="/cms/dashboard" replace />
          ) : (
            <CmsLoginPage />
          )
        }
      />
      <Route element={<CmsProtected />}>
        <Route path="/cms/dashboard" element={<CmsDashboardPage />} />
        <Route path="/cms/finance" element={<CmsFinancePage />} />
        <Route path="/cms/announcements" element={<CmsAnnouncementsPage />} />
        <Route path="/cms/repairs" element={<CmsRepairsPage />} />
        <Route path="/cms/booking" element={<CmsBookingPage />} />
        <Route path="/cms/payment" element={<CmsPaymentPage />} />
        <Route path="/cms/contacts" element={<CmsContactsPage />} />
        <Route path="/cms/residents" element={<CmsResidentsPage />} />
        <Route path="/cms/users" element={<CmsUsersPage />} />
      </Route>
      <Route path="/liff" element={<LiffLayout />}>
        <Route index element={<LiffHomePage />} />
        <Route path="finance" element={<LiffFinanceHubPage />} />
        <Route path="finance/overview" element={<LiffFinanceOverviewPage />} />
        <Route path="finance/forecast" element={<LiffFinanceForecastPage />} />
        <Route path="finance/budget-2570" element={<LiffFinanceBudgetPage />} />
        <Route path="finance/savings" element={<LiffFinanceSavingsPage />} />
        <Route path="payment" element={<LiffPaymentPage />} />
        <Route path="announcements" element={<LiffAnnouncementsPage />} />
        <Route path="repairs" element={<LiffRepairPage />} />
        <Route path="booking" element={<LiffBookingPage />} />
        <Route path="contact" element={<LiffContactPage />} />
        <Route path="register" element={<LiffRegisterPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/liff" replace />} />
    </Routes>
  );
}
