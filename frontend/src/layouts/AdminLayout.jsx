import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopbar from "../components/admin/AdminTopbar";
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const AdminLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { language } = useAppSettings();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/admin" || path === "/admin/")
      return t("nav", "adminDashboard", language);
    if (path.includes("destinations"))
      return t("nav", "adminDestinations", language);
    if (path.includes("qrcodes")) return t("nav", "adminQRCodes", language);
    if (path.includes("facilities"))
      return t("nav", "adminFacilities", language);
    if (path.includes("visits")) return t("nav", "adminVisits", language);
    if (path.includes("map")) return t("nav", "adminMap", language);
    if (path.includes("messages")) return t("nav", "adminMessages", language);
    if (path.includes("analytics")) return t("nav", "adminAnalytics", language);
    if (path.includes("predictions"))
      return t("nav", "adminPredictions", language);
    if (path.includes("recommendations"))
      return t("nav", "adminRecommendations", language);
    if (path.includes("sustainability"))
      return t("nav", "adminSustainability", language);
    if (path.includes("reports")) return t("nav", "adminReports", language);
    if (path.includes("content")) return t("nav", "adminContent", language);
    if (path.includes("guidelines"))
      return t("adminGuidelines", "title", language);
    if (path.includes("settings")) return t("nav", "adminSettings", language);
    return t("nav", "adminPanel", language);
  };

  return (
    <div className="min-h-screen bg-admin-bg dark:bg-gray-900 flex font-body transition-colors duration-300">
      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed(!isCollapsed)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminTopbar
          onMenuClick={() => setMobileOpen(true)}
          title={getPageTitle()}
        />
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
