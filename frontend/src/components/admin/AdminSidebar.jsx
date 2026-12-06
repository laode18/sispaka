import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  MapPin,
  QrCode,
  Wrench,
  Activity,
  Map,
  BarChart3,
  Brain,
  Sparkles,
  Leaf,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Mail,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const menuGroups = [
  {
    label: "DASHBOARD",
    items: [{ path: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "MASTER DATA",
    items: [
      { path: "/admin/destinations", label: "Data Destinasi", icon: MapPin },
      { path: "/admin/qrcodes", label: "Manajemen QR Code", icon: QrCode },
      { path: "/admin/facilities", label: "Data Fasilitas", icon: Wrench },
    ],
  },
  {
    label: "MONITORING",
    items: [
      { path: "/admin/visits", label: "Monitoring Kunjungan", icon: Activity },
      { path: "/admin/map", label: "Peta Persebaran", icon: Map },
    ],
  },
  {
    label: "ANALISIS & AI",
    items: [
      {
        path: "/admin/analytics",
        label: "Analisis Kunjungan",
        icon: BarChart3,
      },
      { path: "/admin/predictions", label: "Prediksi Kunjungan", icon: Brain },
      {
        path: "/admin/recommendations",
        label: "Rekomendasi AI",
        icon: Sparkles,
      },
      {
        path: "/admin/sustainability",
        label: "Pariwisata Berkelanjutan",
        icon: Leaf,
      },
    ],
  },
  {
    label: "MANAJEMEN",
    items: [
      { path: "/admin/messages", label: "Pesan Masuk", icon: Mail },
      { path: "/admin/reports", label: "Laporan", icon: FileText },
      { path: "/admin/content", label: "Manajemen Konten", icon: Settings },
      { path: "/admin/settings", label: "Pengaturan Sistem", icon: Settings },
    ],
  },
];

const AdminSidebar = ({ isCollapsed, onToggle, mobileOpen, onMobileClose }) => {
  const location = useLocation();

  const isActive = (path) => {
    if (path === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(path);
  };

  const { user } = useAuth();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-forest-deep text-white">
      {/* Logo Area */}
      <div
        className={`h-16 flex items-center ${
          isCollapsed ? "justify-center" : "justify-between"
        } px-4 border-b border-white/10 flex-shrink-0`}
      >
        {!isCollapsed && (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-sand rounded-lg flex items-center justify-center text-forest-deep">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-heading text-base text-sand font-bold leading-none">
                SISPATA
              </h1>
              <p className="text-[9px] text-gray-400 tracking-wider mt-0.5">
                Tourism Management
              </p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="w-8 h-8 bg-sand rounded-lg flex items-center justify-center text-forest-deep">
            <MapPin className="w-4 h-4" />
          </div>
        )}
        <button
          onClick={onToggle}
          className="hidden md:flex w-7 h-7 rounded-md hover:bg-white/10 items-center justify-center text-gray-400 hover:text-white transition-colors"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {menuGroups.map((group) => {
          return (
            <div key={group.label}>
              {!isCollapsed && (
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
                  {group.label}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(item.path);
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        onClick={() => {
                          if (isCollapsed && onMobileClose) {
                            onMobileClose();
                          }
                        }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                          active
                            ? "bg-white text-forest-deep font-semibold shadow-soft"
                            : "text-gray-300 hover:bg-white/5 hover:text-white"
                        } ${isCollapsed ? "justify-center" : ""}`}
                        title={isCollapsed ? item.label : undefined}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        {!isCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* User Profile (Simplified - Logout moved to TopBar) */}
      <div
        className={`p-3 border-t border-white/10 flex-shrink-0 ${
          isCollapsed ? "text-center" : ""
        }`}
      >
        <div
          className={`flex items-center gap-3 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <div className="w-9 h-9 rounded-full bg-sand/20 flex items-center justify-center text-sand font-semibold text-sm flex-shrink-0">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "A"}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user?.full_name
                  ? user.full_name.charAt(0).toUpperCase() +
                    user.full_name.slice(1)
                  : "Administrator"}
              </p>
              <p className="text-[11px] text-gray-400 truncate">
                {user?.email || "admin@sispata.id"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onMobileClose}
            className="fixed inset-0 bg-forest-deep/50 backdrop-blur-sm z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", damping: 25 }}
            className="fixed top-0 left-0 h-full w-[280px] z-50 md:hidden shadow-elevated"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      <aside
        className={`hidden md:flex flex-col h-screen sticky top-0 transition-all duration-300 ${
          isCollapsed ? "w-[72px]" : "w-[260px]"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default AdminSidebar;
