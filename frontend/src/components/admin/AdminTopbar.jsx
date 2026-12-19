import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Bell,
  BellRing,
  BellOff,
  Search,
  Menu,
  LogOut,
  LogIn,
  ChevronDown,
  MapPin,
  Mail,
  Activity,
  LayoutDashboard,
  QrCode,
  Wrench,
  BarChart3,
  Brain,
  Sparkles,
  Leaf,
  FileText,
  Settings,
  X,
  Check,
  CheckCheck,
  Trash2,
  Award, // ✅ PERBAIKAN: Menambahkan import Award
} from "lucide-react";
import { toast } from "react-toastify";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminTopbar = ({ onMenuClick, title }) => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { language } = useAppSettings();

  const storageKey = `sispata_admin_notif_v1_${user?.id ?? "admin"}`;
  const pushPrefKey = `${storageKey}_push`;

  const storeRef = useRef({
    notifications: [],
    dismissed: [],
    activeSessions: {},
    initialized: false,
  });
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [dynamicSearchItems, setDynamicSearchItems] = useState([]);
  const [notifications, setNotifications] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const s = JSON.parse(raw);
      storeRef.current = s;
      return s.notifications || [];
    } catch {
      return [];
    }
  });
  const [isLoadingNotif, setIsLoadingNotif] = useState(true);
  const [notifTab, setNotifTab] = useState("all");
  const [visibleCount, setVisibleCount] = useState(8);
  const [, setTick] = useState(0);

  const [pushPermission, setPushPermission] = useState(
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported",
  );
  const [pushEnabled, setPushEnabled] = useState(() => {
    try {
      return localStorage.getItem(pushPrefKey) !== "off";
    } catch {
      return true;
    }
  });

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const pushEnabledRef = useRef(pushEnabled);
  const navigateRef = useRef(navigate);
  const syncingRef = useRef(false);

  useEffect(() => {
    pushEnabledRef.current = pushEnabled;
  }, [pushEnabled]);
  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  const getMenuSearchIndex = () => [
    {
      label: t("nav", "adminDashboard", language),
      path: "/admin",
      category: t("topbar", "catNav", language),
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminDestinations", language),
      path: "/admin/destinations",
      category: t("topbar", "catNav", language),
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminQRCodes", language),
      path: "/admin/qrcodes",
      category: t("topbar", "catNav", language),
      icon: <QrCode className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminFacilities", language),
      path: "/admin/facilities",
      category: t("topbar", "catNav", language),
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminVisits", language),
      path: "/admin/visits",
      category: t("topbar", "catNav", language),
      icon: <Activity className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminMap", language),
      path: "/admin/map",
      category: t("topbar", "catNav", language),
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminAnalytics", language),
      path: "/admin/analytics",
      category: t("topbar", "catNav", language),
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminPredictions", language),
      path: "/admin/predictions",
      category: t("topbar", "catNav", language),
      icon: <Brain className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminRecommendations", language),
      path: "/admin/recommendations",
      category: t("topbar", "catNav", language),
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminSustainability", language),
      path: "/admin/sustainability",
      category: t("topbar", "catNav", language),
      icon: <Leaf className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminMessages", language),
      path: "/admin/messages",
      category: t("topbar", "catNav", language),
      icon: <Mail className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminReports", language),
      path: "/admin/reports",
      category: t("topbar", "catNav", language),
      icon: <FileText className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminContent", language),
      path: "/admin/content",
      category: t("topbar", "catNav", language),
      icon: <Settings className="w-4 h-4" />,
    },
    {
      label: t("adminGuidelines", "title", language),
      path: "/admin/guidelines",
      category: t("topbar", "catNav", language),
      icon: <Award className="w-4 h-4" />,
    },
    {
      label: t("nav", "adminSettings", language),
      path: "/admin/settings",
      category: t("topbar", "catNav", language),
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const commit = useCallback(
    (mutate) => {
      const next = mutate(storeRef.current);
      storeRef.current = next;
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      setNotifications(next.notifications || []);
    },
    [storageKey],
  );

  const sendPush = useCallback(
    (items) => {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted" ||
        !pushEnabledRef.current ||
        items.length === 0
      )
        return;
      const open = (path) => {
        window.focus();
        navigateRef.current(path);
      };
      try {
        if (items.length > 3) {
          const n = new Notification(
            `${items.length} ${t("topbar", "notifications", language)}`,
            {
              body: t("topbar", "pushPrompt", language),
              icon: "/favicon.ico",
              tag: "sispata-summary",
            },
          );
          n.onclick = () => {
            n.close();
            open("/admin");
          };
          return;
        }
        items.forEach((item) => {
          const n = new Notification(item.title, {
            body: item.desc,
            icon: "/favicon.ico",
            tag: item.id,
          });
          n.onclick = () => {
            n.close();
            open(item.path);
          };
        });
      } catch (err) {
        console.error("Push error:", err);
      }
    },
    [language],
  );

  const handleFreshNotifs = useCallback(
    (fresh) => {
      if (fresh.length === 0) return;
      toast.info(
        fresh.length === 1
          ? fresh[0].title
          : `${fresh.length} ${t("topbar", "newBadge", language)}`,
      );
      sendPush(fresh);
    },
    [sendPush, language],
  );

  const togglePush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Browser tidak mendukung push notification.");
      return;
    }
    if (Notification.permission === "denied") {
      toast.error(t("topbar", "pushBlocked", language));
      return;
    }
    let enabled;
    if (Notification.permission === "default") {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission !== "granted") {
        toast.warn("Izin tidak diberikan.");
        return;
      }
      enabled = true;
    } else {
      enabled = !pushEnabled;
    }
    setPushEnabled(enabled);
    try {
      localStorage.setItem(pushPrefKey, enabled ? "on" : "off");
    } catch {}
    if (enabled) {
      pushEnabledRef.current = true;
      try {
        new Notification(t("settings", "themeChanged", language), {
          body: t("topbar", "pushPrompt", language),
          icon: "/favicon.ico",
          tag: "sispata-test",
        });
      } catch {}
      toast.success(t("topbar", "enablePush", language));
    } else {
      toast.info(t("topbar", "disablePush", language));
    }
  };

  const syncData = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    try {
      const [msgRes, sessRes] = await Promise.allSettled([
        adminAPI.getContactMessages({ limit: 20 }),
        adminAPI.getActiveSessions(),
      ]);
      const messages =
        msgRes.status === "fulfilled"
          ? Array.isArray(msgRes.value?.data)
            ? msgRes.value.data
            : []
          : null;
      const sessions =
        sessRes.status === "fulfilled"
          ? Array.isArray(sessRes.value?.data)
            ? sessRes.value.data
            : []
          : null;

      const dynamicItems = [];
      if (messages)
        messages.slice(0, 3).forEach((m) =>
          dynamicItems.push({
            label: `${t("topbar", "newMsgFrom", language)} ${m.name} - ${m.subject}`,
            path: "/admin/messages",
            category: t("topbar", "catMessage", language),
            icon: <Mail className="w-4 h-4" />,
          }),
        );
      if (sessions)
        sessions.slice(0, 3).forEach((s) =>
          dynamicItems.push({
            label: `${t("topbar", "checkinTitle", language)}: ${s.session_token}`,
            path: "/admin/visits",
            category: t("topbar", "catVisit", language),
            icon: <Activity className="w-4 h-4" />,
          }),
        );
      if (messages || sessions) setDynamicSearchItems(dynamicItems);

      const fresh = [];
      commit((store) => {
        const baseline = !store.initialized;
        const dismissed = new Set(store.dismissed || []);
        let list = [...(store.notifications || [])];
        const exists = new Set(list.map((n) => n.id));
        const activeSessions = { ...(store.activeSessions || {}) };
        const now = Date.now();

        const add = (n, isFresh) => {
          if (exists.has(n.id) || dismissed.has(n.id)) return;
          list.push(n);
          exists.add(n.id);
          if (isFresh && !baseline) fresh.push(n);
        };

        if (messages) {
          messages.forEach((m) => {
            const id = `msg-${m.id}`;
            if (m.status === "unread") {
              add(
                {
                  id,
                  type: "message",
                  title: `${t("topbar", "newMsgFrom", language)} ${m.name || t("topbar", "visitor", language)}`,
                  desc: m.subject || t("topbar", "noSubject", language),
                  ts: new Date(m.created_at).getTime(),
                  read: false,
                  path: "/admin/messages",
                },
                true,
              );
            } else {
              list = list.map((n) =>
                n.id === id && !n.read ? { ...n, read: true } : n,
              );
            }
          });
        }

        if (sessions) {
          const current = {};
          sessions.forEach((s) => {
            current[s.id] = {
              token: s.session_token || "",
              group: s.group_size || 1,
              location: s.current_location || t("topbar", "entrance", language),
              ts: new Date(s.start_time || s.created_at).getTime(),
            };
          });
          if (baseline) {
            sessions.slice(0, 3).forEach((s) => {
              const c = current[s.id];
              add(
                {
                  id: `in-${s.id}`,
                  type: "checkin",
                  title: t("topbar", "checkinTitle", language),
                  desc: `${c.token.slice(0, 8)} • ${c.location} • ${c.group} ${t("topbar", "visitor", language)}`,
                  ts: c.ts,
                  read: true,
                  path: "/admin/visits",
                },
                false,
              );
            });
          } else {
            sessions
              .filter((s) => !activeSessions[s.id])
              .slice(0, 10)
              .forEach((s) => {
                const c = current[s.id];
                add(
                  {
                    id: `in-${s.id}`,
                    type: "checkin",
                    title: t("topbar", "checkinTitle", language),
                    desc: `${c.token.slice(0, 8)} • ${c.location} • ${c.group} ${t("topbar", "visitor", language)}`,
                    ts: c.ts,
                    read: false,
                    path: "/admin/visits",
                  },
                  true,
                );
              });
            Object.entries(activeSessions)
              .filter(([id]) => !current[id])
              .slice(0, 10)
              .forEach(([id, prev]) => {
                add(
                  {
                    id: `out-${id}`,
                    type: "checkout",
                    title: t("topbar", "checkoutTitle", language),
                    desc: `${(prev.token || "").slice(0, 8)} • ${prev.group} ${t("topbar", "finishedSuffix", language)}`,
                    ts: now,
                    read: false,
                    path: "/admin/visits",
                  },
                  true,
                );
              });
          }
          Object.keys(activeSessions).forEach((k) => delete activeSessions[k]);
          Object.assign(activeSessions, current);
        }
        return {
          ...store,
          notifications: list,
          activeSessions,
          initialized:
            store.initialized || messages !== null || sessions !== null,
        };
      });
      handleFreshNotifs(fresh);
    } finally {
      syncingRef.current = false;
      setIsLoadingNotif(false);
    }
  }, [commit, handleFreshNotifs, language]);

  useEffect(() => {
    syncData();
    const interval = setInterval(syncData, 30000);
    const onVisible = () => {
      if (!document.hidden) syncData();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [syncData]);

  useEffect(() => {
    const tInterval = setInterval(() => setTick((v) => v + 1), 60000);
    return () => clearInterval(tInterval);
  }, []);

  const markAsRead = (id) =>
    commit((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    }));
  const markAllAsRead = () => {
    commit((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
    toast.success(t("topbar", "markedReadToast", language));
  };
  const deleteNotif = (id) =>
    commit((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => n.id !== id),
      dismissed: [...(s.dismissed || []), id],
    }));
  const clearRead = () => {
    commit((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => !n.read),
      dismissed: [
        ...(s.dismissed || []),
        ...s.notifications.filter((n) => n.read).map((n) => n.id),
      ],
    }));
    toast.success(t("topbar", "clearedToast", language));
  };

  const handleNotifClick = (notif) => {
    markAsRead(notif.id);
    setIsNotifOpen(false);
    navigate(notif.path);
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );
  const readCount = notifications.length - unreadCount;
  const shownNotifs = useMemo(
    () =>
      notifTab === "unread"
        ? notifications.filter((n) => !n.read)
        : notifications,
    [notifications, notifTab],
  );

  const getNotifIcon = (type) => {
    if (type === "checkin") return <LogIn className="w-4 h-4 text-forest" />;
    if (type === "checkout")
      return <LogOut className="w-4 h-4 text-status-warning" />;
    return <Mail className="w-4 h-4 text-status-info" />;
  };

  const timeAgo = (ts) => {
    const diff = Math.max(0, Date.now() - ts);
    const sec = Math.floor(diff / 1000);
    if (sec < 45) return t("topbar", "justNow", language);
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} ${t("topbar", "minsAgo", language)}`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} ${t("topbar", "hoursAgo", language)}`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day} ${t("topbar", "daysAgo", language)}`;
    return new Date(ts).toLocaleDateString(
      language === "id" ? "id-ID" : "en-US",
      { day: "numeric", month: "short" },
    );
  };

  const allSearchItems = [...getMenuSearchIndex(), ...dynamicSearchItems];
  const filteredItems =
    searchQuery.trim() === ""
      ? []
      : allSearchItems.filter((item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase()),
        );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target))
        setIsSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target))
        setIsNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target))
        setIsProfileOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isNotifOpen) {
      setVisibleCount(8);
      setNotifTab("all");
    }
  }, [isNotifOpen]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  const pushActive = pushPermission === "granted" && pushEnabled;

  return (
    <header className="h-16 bg-white dark:bg-gray-900 border-b border-admin-border dark:border-gray-700 sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between flex-shrink-0 transition-colors duration-300">
      <style>{`
        @keyframes sispata-bell-ring {
          0% { transform: rotate(0); } 10% { transform: rotate(16deg); } 20% { transform: rotate(-14deg); }
          30% { transform: rotate(12deg); } 40% { transform: rotate(-10deg); } 50% { transform: rotate(7deg); }
          60% { transform: rotate(-5deg); } 70% { transform: rotate(3deg); } 80% { transform: rotate(0); } 100% { transform: rotate(0); }
        }
        .sispata-bell-ring { transform-origin: 50% 8%; animation: sispata-bell-ring 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .sispata-bell-ring { animation: none; } }
      `}</style>

      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden w-9 h-9 rounded-lg hover:bg-admin-hover dark:hover:bg-gray-800 flex items-center justify-center text-text-secondary dark:text-gray-400 transition-colors"
          aria-label="Buka menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base hidden sm:block transition-colors duration-300">
          {title}
        </h2>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* GLOBAL SEARCH */}
        <div className="relative hidden md:block" ref={searchRef}>
          <div
            className="flex items-center gap-2 bg-admin-bg dark:bg-gray-800 rounded-lg px-3 py-2 border border-admin-border dark:border-gray-700 w-64 focus-within:border-forest focus-within:ring-1 focus-within:ring-forest/20 transition-all cursor-text"
            onClick={() => setIsSearchOpen(true)}
          >
            <Search className="w-4 h-4 text-text-secondary dark:text-gray-400" />
            <input
              type="text"
              placeholder={`${t("topbar", "searchPlaceholder", language)} (Ctrl+K)`}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="bg-transparent text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary dark:placeholder:text-gray-500 outline-none w-full transition-colors duration-300"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 transition-colors"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isSearchOpen && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-elevated border border-admin-border dark:border-gray-700 overflow-hidden z-50 transition-colors duration-300">
              <div className="p-2 text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider bg-admin-bg/50 dark:bg-gray-900/50 border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
                {searchQuery
                  ? t("topbar", "searchResults", language)
                  : t("topbar", "quickMenu", language)}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {(searchQuery ? filteredItems : getMenuSearchIndex()).length >
                0 ? (
                  (searchQuery ? filteredItems : getMenuSearchIndex()).map(
                    (item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          navigate(item.path);
                          setIsSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-admin-hover dark:hover:bg-gray-700 transition-colors text-left border-b border-admin-border dark:border-gray-700 last:border-0"
                      >
                        <div className="w-8 h-8 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand flex-shrink-0 transition-colors duration-300">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-text-primary dark:text-gray-100 truncate transition-colors duration-300">
                            {item.label}
                          </p>
                          <p className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            {item.category}
                          </p>
                        </div>
                      </button>
                    ),
                  )
                ) : (
                  <div className="p-6 text-center text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                    {t("topbar", "noResults", language)}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* NOTIFICATIONS */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen((v) => !v)}
            className="relative w-9 h-9 rounded-lg hover:bg-admin-hover dark:hover:bg-gray-800 flex items-center justify-center text-text-secondary dark:text-gray-400 transition-colors"
            aria-label={
              unreadCount > 0
                ? `Notifikasi, ${unreadCount} belum dibaca`
                : "Notifikasi"
            }
            aria-expanded={isNotifOpen}
          >
            <Bell
              className={`w-5 h-5 ${unreadCount > 0 ? "sispata-bell-ring text-forest dark:text-sand" : ""}`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex">
                <span className="absolute inset-0 rounded-full bg-status-danger opacity-60 animate-ping" />
                <span className="relative min-w-[18px] h-[18px] px-1 bg-status-danger text-white text-[10px] font-bold leading-none rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-full sm:mt-2 sm:w-96 bg-white dark:bg-gray-800 rounded-xl shadow-elevated border border-admin-border dark:border-gray-700 overflow-hidden z-50 flex flex-col max-h-[calc(100vh-6rem)] sm:max-h-[32rem] transition-colors duration-300">
              <div className="flex items-center justify-between gap-2 p-3 border-b border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 flex-shrink-0 transition-colors duration-300">
                <span className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {t("topbar", "notifications", language)}
                  {unreadCount > 0 && (
                    <span className="ml-2 text-[10px] font-medium text-forest dark:text-sand bg-forest/10 dark:bg-sand/10 px-1.5 py-0.5 rounded-full">
                      {unreadCount} {t("topbar", "newBadge", language)}
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1">
                  {pushPermission !== "unsupported" && (
                    <button
                      onClick={togglePush}
                      title={
                        pushActive
                          ? t("topbar", "disablePush", language)
                          : t("topbar", "enablePush", language)
                      }
                      className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-admin-hover dark:hover:bg-gray-700 ${pushActive ? "text-forest dark:text-sand" : "text-text-secondary dark:text-gray-400"}`}
                    >
                      {pushActive ? (
                        <BellRing className="w-4 h-4" />
                      ) : (
                        <BellOff className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      title={t("topbar", "markAllRead", language)}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 hover:text-forest dark:hover:text-sand transition-colors"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  {readCount > 0 && (
                    <button
                      onClick={clearRead}
                      title={t("topbar", "clearRead", language)}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 hover:text-status-danger transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {pushPermission === "default" && (
                <button
                  onClick={togglePush}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-forest dark:text-sand bg-forest/5 dark:bg-sand/5 border-b border-admin-border dark:border-gray-700 hover:bg-forest/10 dark:hover:bg-sand/10 transition-colors text-left flex-shrink-0"
                >
                  <BellRing className="w-4 h-4 flex-shrink-0" />
                  <span>{t("topbar", "pushPrompt", language)}</span>
                </button>
              )}
              {pushPermission === "denied" && (
                <div className="px-3 py-2 text-[11px] text-text-secondary dark:text-gray-400 bg-admin-bg/50 dark:bg-gray-900/50 border-b border-admin-border dark:border-gray-700 flex-shrink-0 transition-colors duration-300">
                  {t("topbar", "pushBlocked", language)}
                </div>
              )}

              <div className="flex border-b border-admin-border dark:border-gray-700 flex-shrink-0 transition-colors duration-300">
                {[
                  {
                    key: "all",
                    label: `${t("topbar", "tabAll", language)} (${notifications.length})`,
                  },
                  {
                    key: "unread",
                    label: `${t("topbar", "tabUnread", language)} (${unreadCount})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setNotifTab(tab.key);
                      setVisibleCount(8);
                    }}
                    className={`flex-1 py-2 text-xs font-medium transition-colors border-b-2 ${notifTab === tab.key ? "text-forest dark:text-sand border-forest dark:border-sand" : "text-text-secondary dark:text-gray-400 border-transparent hover:text-text-primary dark:hover:text-gray-100"}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="overflow-y-auto overscroll-contain flex-1 min-h-0">
                {isLoadingNotif && notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                    {t("common", "loading", language)}
                  </div>
                ) : shownNotifs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                    {notifTab === "unread"
                      ? t("topbar", "allReadMsg", language)
                      : t("topbar", "noNotifMsg", language)}
                  </div>
                ) : (
                  <>
                    {shownNotifs.slice(0, visibleCount).map((notif) => (
                      <div
                        key={notif.id}
                        className={`group flex items-start gap-1 border-b border-admin-border dark:border-gray-700 last:border-0 transition-colors ${!notif.read ? "bg-forest/5 dark:bg-forest/10" : ""}`}
                      >
                        <button
                          onClick={() => handleNotifClick(notif)}
                          className="flex-1 min-w-0 flex gap-3 p-3 text-left hover:bg-admin-hover dark:hover:bg-gray-700 transition-colors"
                        >
                          <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-600 flex items-center justify-center transition-colors duration-300">
                            {getNotifIcon(notif.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p
                                className={`text-sm text-text-primary dark:text-gray-100 truncate transition-colors duration-300 ${notif.read ? "font-normal" : "font-semibold"}`}
                              >
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-forest dark:bg-sand flex-shrink-0 transition-colors duration-300" />
                              )}
                            </div>
                            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 line-clamp-2 break-words transition-colors duration-300">
                              {notif.desc}
                            </p>
                            <p className="text-[10px] text-text-secondary/70 dark:text-gray-500 mt-1 transition-colors duration-300">
                              {timeAgo(notif.ts)}
                            </p>
                          </div>
                        </button>
                        <div className="flex flex-col gap-0.5 py-2 pr-2 flex-shrink-0">
                          {!notif.read && (
                            <button
                              onClick={() => markAsRead(notif.id)}
                              title={t("topbar", "markAllRead", language)}
                              className="w-6 h-6 rounded-md flex items-center justify-center text-text-secondary dark:text-gray-400 hover:bg-forest/10 dark:hover:bg-forest/20 hover:text-forest dark:hover:text-sand transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotif(notif.id)}
                            title="Hapus"
                            className="w-6 h-6 rounded-md flex items-center justify-center text-text-secondary dark:text-gray-400 hover:bg-status-danger/10 hover:text-status-danger transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {shownNotifs.length > visibleCount && (
                      <button
                        onClick={() => setVisibleCount((c) => c + 8)}
                        className="w-full py-2.5 text-xs font-medium text-forest dark:text-sand hover:bg-admin-hover dark:hover:bg-gray-700 transition-colors"
                      >
                        {t("topbar", "showMore", language)} (
                        {shownNotifs.length - visibleCount})
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between p-2 border-t border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 flex-shrink-0 transition-colors duration-300">
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate("/admin/messages");
                  }}
                  className="text-xs text-forest dark:text-sand font-medium px-2 py-1 rounded-md hover:bg-forest/10 dark:hover:bg-sand/10 transition-colors"
                >
                  {t("topbar", "openMessages", language)}
                </button>
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate("/admin/visits");
                  }}
                  className="text-xs text-forest dark:text-sand font-medium px-2 py-1 rounded-md hover:bg-forest/10 dark:hover:bg-sand/10 transition-colors"
                >
                  {t("topbar", "openVisits", language)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* PROFILE & LOGOUT */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-admin-hover dark:hover:bg-gray-800 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-forest/10 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand text-xs font-bold transition-colors duration-300">
              {user?.full_name?.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-text-primary dark:text-gray-100 leading-none transition-colors duration-300">
                {user?.full_name
                  ? user.full_name.charAt(0).toUpperCase() +
                    user.full_name.slice(1)
                  : "Administrator"}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <p className="text-[10px] text-text-secondary dark:text-gray-400 capitalize transition-colors duration-300">
                  {user?.role?.replace("_", " ") ||
                    t("nav", "roleAdmin", language)}
                </p>
                <ChevronDown
                  className={`w-3 h-3 text-text-secondary dark:text-gray-400 transition-transform duration-300 ${isProfileOpen ? "rotate-180" : ""}`}
                />
              </div>
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-elevated border border-admin-border dark:border-gray-700 overflow-hidden z-50 py-1 transition-colors duration-300">
              <div className="px-3 py-2 border-b border-admin-border dark:border-gray-700 mb-1 transition-colors duration-300">
                <p className="text-xs font-semibold text-text-primary dark:text-gray-100 truncate transition-colors duration-300">
                  {user?.full_name
                    ? user.full_name.charAt(0).toUpperCase() +
                      user.full_name.slice(1)
                    : "Administrator"}
                </p>
                <p className="text-[10px] text-text-secondary dark:text-gray-400 truncate transition-colors duration-300">
                  {user?.email || "admin@sispata.id"}
                </p>
              </div>
              <button
                onClick={() => {
                  navigate("/admin/settings");
                  setIsProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 hover:text-text-primary dark:hover:text-gray-100 transition-colors"
              >
                <Settings className="w-4 h-4" />{" "}
                {t("nav", "adminSettings", language)}
              </button>
              <div className="border-t border-admin-border dark:border-gray-700 my-1 transition-colors duration-300"></div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-status-danger hover:bg-status-danger/10 transition-colors"
              >
                <LogOut className="w-4 h-4" /> {t("nav", "logout", language)}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
