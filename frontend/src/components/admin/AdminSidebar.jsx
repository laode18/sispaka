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
  Award,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminSidebar = ({ isCollapsed, onToggle, mobileOpen, onMobileClose }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { language } = useAppSettings();

  const isActive = (path) => {
    if (path === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(path);
  };

  const menuGroups = [
    {
      label: t("nav", "groupDashboard", language),
      items: [
        {
          path: "/admin",
          label: t("nav", "adminDashboard", language),
          icon: LayoutDashboard,
        },
      ],
    },
    {
      label: t("nav", "groupMaster", language),
      items: [
        {
          path: "/admin/destinations",
          label: t("nav", "adminDestinations", language),
          icon: MapPin,
        },
        {
          path: "/admin/qrcodes",
          label: t("nav", "adminQRCodes", language),
          icon: QrCode,
        },
        {
          path: "/admin/facilities",
          label: t("nav", "adminFacilities", language),
          icon: Wrench,
        },
        {
          path: "/admin/guidelines",
          label: t("adminGuidelines", "title", language),
          icon: Award,
        },
      ],
    },
    {
      label: t("nav", "groupMonitoring", language),
      items: [
        {
          path: "/admin/visits",
          label: t("nav", "adminVisits", language),
          icon: Activity,
        },
        {
          path: "/admin/map",
          label: t("nav", "adminMap", language),
          icon: Map,
        },
      ],
    },
    {
      label: t("nav", "groupAI", language),
      items: [
        {
          path: "/admin/analytics",
          label: t("nav", "adminAnalytics", language),
          icon: BarChart3,
        },
        {
          path: "/admin/predictions",
          label: t("nav", "adminPredictions", language),
          icon: Brain,
        },
        {
          path: "/admin/recommendations",
          label: t("nav", "adminRecommendations", language),
          icon: Sparkles,
        },
        {
          path: "/admin/sustainability",
          label: t("nav", "adminSustainability", language),
          icon: Leaf,
        },
      ],
    },
    {
      label: t("nav", "groupManagement", language),
      items: [
        {
          path: "/admin/messages",
          label: t("nav", "adminMessages", language),
          icon: Mail,
        },
        {
          path: "/admin/reports",
          label: t("nav", "adminReports", language),
          icon: FileText,
        },
        {
          path: "/admin/content",
          label: t("nav", "adminContent", language),
          icon: Settings,
        },
        {
          path: "/admin/settings",
          label: t("nav", "adminSettings", language),
          icon: Settings,
        },
      ],
    },
  ];

  const sidebarContent = (
    // ✅ PERBAIKAN: bg-forest-deep untuk light, bg-gray-900 untuk dark mode
    <div className="flex flex-col h-full bg-forest-deep dark:bg-gray-900 text-white transition-colors duration-300">
      {/* Logo Area */}
      <div
        className={`h-16 flex items-center ${isCollapsed ? "justify-center" : "justify-between"} px-4 border-b border-white/10 dark:border-gray-800 flex-shrink-0 transition-colors duration-300`}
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
              <p className="text-[9px] text-gray-400 dark:text-gray-500 tracking-wider mt-0.5 transition-colors duration-300">
                {t("nav", "adminSub", language)}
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
          className="hidden md:flex w-7 h-7 rounded-md hover:bg-white/10 dark:hover:bg-gray-800 items-center justify-center text-gray-400 dark:text-gray-500 hover:text-white dark:hover:text-sand transition-colors duration-300"
          title={
            isCollapsed
              ? t("nav", "expandSidebar", language)
              : t("nav", "collapseSidebar", language)
          }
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
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx}>
            {!isCollapsed && (
              <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-500 uppercase tracking-wider px-3 mb-2 transition-colors duration-300">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item, itemIdx) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <li key={itemIdx}>
                    <Link
                      to={item.path}
                      onClick={() => {
                        if (isCollapsed && onMobileClose) onMobileClose();
                      }}
                      // ✅ PERBAIKAN UTAMA: Active state menggunakan warna sand yang konsisten di light & dark
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-300 ${
                        active
                          ? "bg-sand text-forest-deep font-semibold shadow-soft"
                          : "text-gray-300 dark:text-gray-400 hover:bg-white/5 dark:hover:bg-gray-800 hover:text-white dark:hover:text-sand"
                      } ${isCollapsed ? "justify-center" : ""}`}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 transition-colors duration-300 ${active ? "text-forest-deep" : ""}`}
                      />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div
        className={`p-3 border-t border-white/10 dark:border-gray-800 flex-shrink-0 transition-colors duration-300 ${isCollapsed ? "text-center" : ""}`}
      >
        <div
          className={`flex items-center gap-3 ${isCollapsed ? "justify-center" : ""}`}
        >
          {/* ✅ PERBAIKAN: Avatar background disesuaikan untuk dark mode */}
          <div className="w-9 h-9 rounded-full bg-sand/20 dark:bg-sand/10 flex items-center justify-center text-sand font-semibold text-sm flex-shrink-0 transition-colors duration-300">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "A"}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-white dark:text-gray-100 transition-colors duration-300">
                {user?.full_name
                  ? user.full_name.charAt(0).toUpperCase() +
                    user.full_name.slice(1)
                  : "Administrator"}
              </p>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate transition-colors duration-300">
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
            className="fixed inset-0 bg-forest-deep/50 dark:bg-black/60 backdrop-blur-sm z-40 md:hidden transition-colors duration-300"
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
        className={`hidden md:flex flex-col h-screen sticky top-0 transition-all duration-300 ${isCollapsed ? "w-[72px]" : "w-[260px]"}`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default AdminSidebar;
