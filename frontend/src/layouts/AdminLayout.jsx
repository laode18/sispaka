import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopbar from "../components/admin/AdminTopbar";

const AdminLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/admin" || path === "/admin/") return "Dashboard";
    if (path.includes("destinations")) return "Data Destinasi";
    if (path.includes("qrcodes")) return "Manajemen QR Code";
    if (path.includes("facilities")) return "Data Fasilitas";
    if (path.includes("visits")) return "Monitoring Kunjungan";
    if (path.includes("map")) return "Peta Persebaran";
    if (path.includes("messages")) return "Pesan Masuk";
    if (path.includes("visitors")) return "Data Pengunjung";
    if (path.includes("analytics")) return "Analisis Kunjungan";
    if (path.includes("predictions")) return "Prediksi AI";
    if (path.includes("recommendations")) return "Rekomendasi AI";
    if (path.includes("sustainability")) return "Pariwisata Berkelanjutan";
    if (path.includes("reports")) return "Laporan";
    if (path.includes("content")) return "Manajemen Konten";
    if (path.includes("settings")) return "Pengaturan Sistem";
    return "Admin Panel";
  };

  return (
    <div className="min-h-screen bg-admin-bg flex font-body">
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
