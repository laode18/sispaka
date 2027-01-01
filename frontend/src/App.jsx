import React, { Suspense, lazy } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// 1. Context & Components
import { AuthProvider } from "./context/AuthContext";
import {
  AppSettingsProvider,
  useAppSettings,
} from "./context/AppSettingsContext";
import ProtectedRoute from "./components/ProtectedRoute";
import FloatingSettings from "./components/FloatingSettings";
import { t } from "./locales/translations";

// 2. Layouts
import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

// 3. Public Pages (Normal Import)
import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import DestinationDetail from "./pages/DestinationDetail";
import VisitorCheckin from "./pages/VisitorCheckin";
import CheckoutSummary from "./pages/CheckoutSummary";
import Contact from "./pages/Contact";
import TourismMap from "./pages/TourismMap";

// 4. Admin Login (Normal Import)
import AdminLogin from "./pages/admin/AdminLogin";
import AdminForgotPassword from "./pages/admin/AdminForgotPassword";
import AdminResetPassword from "./pages/admin/AdminResetPassword";

// 5. Admin Pages (Lazy Import)
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminMessages = lazy(() => import("./pages/admin/AdminMessages"));
const AdminDestinations = lazy(() => import("./pages/admin/AdminDestinations"));
const AdminQRCodes = lazy(() => import("./pages/admin/AdminQRCodes"));
const AdminVisits = lazy(() => import("./pages/admin/AdminVisits"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminPredictions = lazy(() => import("./pages/admin/AdminPredictions"));
const AdminRecommendations = lazy(
  () => import("./pages/admin/AdminRecommendations"),
);
const AdminSustainability = lazy(
  () => import("./pages/admin/AdminSustainability"),
);
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminFacilities = lazy(() => import("./pages/admin/AdminFacilities"));
const AdminMap = lazy(() => import("./pages/admin/AdminMap"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent"));
const AdminGuidelines = lazy(() => import("./pages/admin/AdminGuidelines")); // ✅ BARU: Panduan & Prestasi

// ==========================================
// LOADING FALLBACK COMPONENT (Dukungan Dark Mode & Locales)
// ==========================================
const PageLoader = () => {
  const { language } = useAppSettings();
  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-ivory dark:bg-gray-900 transition-colors duration-300">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-forest dark:border-sand border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-text-secondary dark:text-gray-400 font-medium">
          {t("common", "loading", language)}
        </p>
      </div>
    </div>
  );
};

// ==========================================
// TOAST CONTAINER (Dukungan Dark Mode)
// ==========================================
const ThemedToastContainer = () => {
  const { theme } = useAppSettings();
  return (
    <ToastContainer
      position="top-right"
      autoClose={3500}
      limit={5}
      newestOnTop
      stacked
      closeOnClick
      pauseOnHover
      pauseOnFocusLoss
      draggable
      theme={theme === "dark" ? "dark" : "colored"}
      toastClassName="sispaka-toast font-sans text-sm"
    />
  );
};

function App() {
  return (
    // ✅ WRAPPER TERLUAR: AppSettingsProvider
    <AppSettingsProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* ==========================================
                PUBLIC ROUTES
            ========================================== */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<Home />} />
              <Route path="destinations" element={<Destinations />} />
              <Route path="destinations/:id" element={<DestinationDetail />} />
              <Route path="checkin" element={<VisitorCheckin />} />
              <Route path="checkout-summary" element={<CheckoutSummary />} />
              <Route path="contact" element={<Contact />} />
              <Route path="map" element={<TourismMap />} />
            </Route>

            {/* ==========================================
                ADMIN LOGIN (Standalone)
            ========================================== */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/forgot-password"
              element={<AdminForgotPassword />}
            />
            <Route
              path="/admin/reset-password"
              element={<AdminResetPassword />}
            />

            {/* ==========================================
                ADMIN PROTECTED ROUTES
            ========================================== */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />

              <Route
                path="dashboard"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminDashboard />
                  </Suspense>
                }
              />
              <Route
                path="messages"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminMessages />
                  </Suspense>
                }
              />
              <Route
                path="destinations"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminDestinations />
                  </Suspense>
                }
              />
              <Route
                path="qrcodes"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminQRCodes />
                  </Suspense>
                }
              />
              <Route
                path="visits"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminVisits />
                  </Suspense>
                }
              />
              <Route
                path="analytics"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminAnalytics />
                  </Suspense>
                }
              />
              <Route
                path="predictions"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminPredictions />
                  </Suspense>
                }
              />
              <Route
                path="recommendations"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminRecommendations />
                  </Suspense>
                }
              />
              <Route
                path="sustainability"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminSustainability />
                  </Suspense>
                }
              />
              <Route
                path="reports"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminReports />
                  </Suspense>
                }
              />
              <Route
                path="settings"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminSettings />
                  </Suspense>
                }
              />
              <Route
                path="facilities"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminFacilities />
                  </Suspense>
                }
              />
              <Route
                path="map"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminMap />
                  </Suspense>
                }
              />
              <Route
                path="content"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminContent />
                  </Suspense>
                }
              />

              {/* ✅ BARU: Route untuk Panduan & Prestasi */}
              <Route
                path="guidelines"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AdminGuidelines />
                  </Suspense>
                }
              />
            </Route>

            {/* Fallback untuk route yang tidak dikenali */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Global Components (Di luar Routes agar muncul di semua halaman) */}
          <FloatingSettings />
          <ThemedToastContainer />
        </Router>
      </AuthProvider>
    </AppSettingsProvider>
  );
}

export default App;
