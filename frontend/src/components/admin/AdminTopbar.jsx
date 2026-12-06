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
} from "lucide-react";
import { toast } from "react-toastify";
import { adminAPI } from "../../services/api";

// ==========================================
// 1. INDEX PENCARIAN STATIS (Seluruh Menu Sistem Admin)
// ==========================================
const MENU_SEARCH_INDEX = [
  {
    label: "Dashboard Utama",
    path: "/admin",
    category: "Navigasi",
    icon: <LayoutDashboard className="w-4 h-4" />,
  },
  {
    label: "Data Destinasi",
    path: "/admin/destinations",
    category: "Navigasi",
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    label: "Manajemen QR Code",
    path: "/admin/qrcodes",
    category: "Navigasi",
    icon: <QrCode className="w-4 h-4" />,
  },
  {
    label: "Data Fasilitas",
    path: "/admin/facilities",
    category: "Navigasi",
    icon: <Wrench className="w-4 h-4" />,
  },
  {
    label: "Monitoring Kunjungan",
    path: "/admin/visits",
    category: "Navigasi",
    icon: <Activity className="w-4 h-4" />,
  },
  {
    label: "Peta Persebaran",
    path: "/admin/map",
    category: "Navigasi",
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    label: "Analisis Kunjungan",
    path: "/admin/analytics",
    category: "Navigasi",
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: "Prediksi Kunjungan",
    path: "/admin/predictions",
    category: "Navigasi",
    icon: <Brain className="w-4 h-4" />,
  },
  {
    label: "Rekomendasi AI",
    path: "/admin/recommendations",
    category: "Navigasi",
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    label: "Pariwisata Berkelanjutan",
    path: "/admin/sustainability",
    category: "Navigasi",
    icon: <Leaf className="w-4 h-4" />,
  },
  {
    label: "Pesan Masuk",
    path: "/admin/messages",
    category: "Navigasi",
    icon: <Mail className="w-4 h-4" />,
  },
  {
    label: "Laporan & Export",
    path: "/admin/reports",
    category: "Navigasi",
    icon: <FileText className="w-4 h-4" />,
  },
  {
    label: "Manajemen Konten",
    path: "/admin/content",
    category: "Navigasi",
    icon: <Settings className="w-4 h-4" />,
  },
  {
    label: "Pengaturan Sistem",
    path: "/admin/settings",
    category: "Navigasi",
    icon: <Settings className="w-4 h-4" />,
  },
];

// ==========================================
// KONFIGURASI NOTIFIKASI
// ==========================================
const POLL_INTERVAL_MS = 30000; // cek data baru tiap 30 detik
const MESSAGE_FETCH_LIMIT = 20;
const MAX_STORED_NOTIFS = 500; // batas pengaman penyimpanan (notif tidak dihapus otomatis)
const MAX_DISMISSED = 500; // batas riwayat id yang sudah dihapus
const PAGE_SIZE = 8; // jumlah item per "tampilkan lebih banyak"
const MAX_NEW_SESSIONS_PER_SYNC = 10;

// ---------- Helper ----------
const toArray = (res) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

const parseTs = (value, fallback = Date.now()) => {
  if (!value) return fallback;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? fallback : t;
};

const timeAgo = (ts) => {
  const diff = Math.max(0, Date.now() - ts);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return "Baru saja";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
};

const emptyStore = () => ({
  notifications: [],
  dismissed: [],
  activeSessions: {},
  initialized: false,
});

const loadStore = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyStore();
    return { ...emptyStore(), ...JSON.parse(raw) };
  } catch {
    return emptyStore();
  }
};

const saveStore = (key, store) => {
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    /* storage penuh / diblokir: abaikan */
  }
};

// Urutkan: belum dibaca di atas, lalu terbaru.
// Notifikasi yang sudah dibaca TIDAK dihapus otomatis; hanya hilang jika dihapus manual.
const normalizeList = (list) => {
  const sorted = [...list];
  sorted.sort((a, b) => (a.read === b.read ? b.ts - a.ts : a.read ? 1 : -1));
  return sorted.slice(0, MAX_STORED_NOTIFS);
};

const pushSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

const AdminTopbar = ({ onMenuClick, title }) => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();

  const storageKey = `sispata_admin_notif_v1_${user?.id ?? "admin"}`;
  const pushPrefKey = `${storageKey}_push`;

  // Store notifikasi (sumber kebenaran, disinkronkan ke localStorage)
  const storeRef = useRef(emptyStore());

  // State UI
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // State data
  const [dynamicSearchItems, setDynamicSearchItems] = useState([]);
  const [notifications, setNotifications] = useState(() => {
    const s = loadStore(storageKey);
    storeRef.current = s;
    return normalizeList(s.notifications);
  });
  const [isLoadingNotif, setIsLoadingNotif] = useState(true);
  const [notifTab, setNotifTab] = useState("all"); // all | unread
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [, setTick] = useState(0); // untuk refresh label waktu relatif

  // State lonceng & push
  const [pushPermission, setPushPermission] = useState(
    pushSupported() ? Notification.permission : "unsupported",
  );
  const [pushEnabled, setPushEnabled] = useState(() => {
    try {
      return localStorage.getItem(pushPrefKey) !== "off";
    } catch {
      return true;
    }
  });

  // Refs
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

  // ==========================================
  // 2. STORE NOTIFIKASI (persisten di localStorage)
  // ==========================================
  const commit = useCallback(
    (mutate) => {
      const next = mutate(storeRef.current);
      next.notifications = normalizeList(next.notifications);
      next.dismissed = next.dismissed.slice(-MAX_DISMISSED);
      storeRef.current = next;
      saveStore(storageKey, next);
      setNotifications(next.notifications);
    },
    [storageKey],
  );

  // ==========================================
  // 3. LONCENG BERGETAR + PUSH NOTIFICATION
  // ==========================================
  const sendPush = useCallback((items) => {
    if (
      !pushSupported() ||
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
        const n = new Notification(`${items.length} notifikasi baru`, {
          body: "Ada pesan dan aktivitas pengunjung baru di panel admin.",
          icon: "/favicon.ico",
          tag: "sispata-summary",
        });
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
          tag: item.id, // tag mencegah duplikat untuk notifikasi yang sama
        });
        n.onclick = () => {
          n.close();
          open(item.path);
        };
      });
    } catch (err) {
      console.error("Gagal menampilkan push notification:", err);
    }
  }, []);

  const handleFreshNotifs = useCallback(
    (fresh) => {
      if (fresh.length === 0) return;
      // Toast di dalam aplikasi + push notification browser, keduanya selalu tampil
      toast.info(
        fresh.length === 1 ? fresh[0].title : `${fresh.length} notifikasi baru`,
      );
      sendPush(fresh);
    },
    [sendPush],
  );

  const togglePush = async () => {
    if (!pushSupported()) {
      toast.error("Browser ini tidak mendukung push notification.");
      return;
    }
    if (Notification.permission === "denied") {
      toast.error(
        "Notifikasi diblokir. Izinkan lewat pengaturan situs di browser.",
      );
      return;
    }

    let enabled;
    if (Notification.permission === "default") {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission !== "granted") {
        toast.warn("Izin notifikasi tidak diberikan.");
        return;
      }
      enabled = true; // baru diberi izin → langsung aktif
    } else {
      enabled = !pushEnabled; // sudah diizinkan → toggle on/off
    }

    setPushEnabled(enabled);
    try {
      localStorage.setItem(pushPrefKey, enabled ? "on" : "off");
    } catch {
      /* abaikan */
    }
    if (enabled) {
      pushEnabledRef.current = true;
      try {
        new Notification("Push notification aktif", {
          body: "Anda akan diberi tahu saat ada pesan atau pengunjung baru.",
          icon: "/favicon.ico",
          tag: "sispata-test",
        });
      } catch {
        /* abaikan */
      }
      toast.success("Push notification diaktifkan.");
    } else {
      toast.info("Push notification dimatikan.");
    }
  };

  // ==========================================
  // 4. FETCH DATA REAL (Pesan + Check-in/Check-out)
  // ==========================================
  const syncData = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;

    try {
      // allSettled: satu API gagal tidak mematikan yang lain
      const [msgRes, sessRes] = await Promise.allSettled([
        adminAPI.getContactMessages({ limit: MESSAGE_FETCH_LIMIT }),
        adminAPI.getActiveSessions(),
      ]);

      const messages =
        msgRes.status === "fulfilled" ? toArray(msgRes.value) : null;
      const sessions =
        sessRes.status === "fulfilled" ? toArray(sessRes.value) : null;

      if (msgRes.status === "rejected")
        console.error("Gagal memuat pesan:", msgRes.reason);
      if (sessRes.status === "rejected")
        console.error("Gagal memuat sesi:", sessRes.reason);

      // Dynamic search items
      const dynamicItems = [];
      if (messages) {
        messages.slice(0, 3).forEach((m) =>
          dynamicItems.push({
            label: `Pesan: ${m.name} - ${m.subject}`,
            path: "/admin/messages",
            category: "Data Pesan",
            icon: <Mail className="w-4 h-4" />,
          }),
        );
      }
      if (sessions) {
        sessions.slice(0, 3).forEach((s) =>
          dynamicItems.push({
            label: `Kunjungan Aktif: ${s.session_token}`,
            path: "/admin/visits",
            category: "Data Kunjungan",
            icon: <Activity className="w-4 h-4" />,
          }),
        );
      }
      if (messages || sessions) setDynamicSearchItems(dynamicItems);

      // Bentuk notifikasi
      const fresh = [];
      commit((store) => {
        const baseline = !store.initialized; // sinkronisasi pertama: tanpa push/toast
        const dismissed = new Set(store.dismissed);
        let list = [...store.notifications];
        const exists = new Set(list.map((n) => n.id));
        const activeSessions = { ...store.activeSessions };
        const now = Date.now();

        const add = (n, isFresh) => {
          if (exists.has(n.id) || dismissed.has(n.id)) return;
          list.push(n);
          exists.add(n.id);
          if (isFresh && !baseline) fresh.push(n);
        };

        // A. Pesan masuk
        if (messages) {
          messages.forEach((m) => {
            const id = `msg-${m.id}`;
            if (m.status === "unread") {
              add(
                {
                  id,
                  type: "message",
                  title: `Pesan baru dari ${m.name || "pengunjung"}`,
                  desc: m.subject || "(tanpa subjek)",
                  ts: parseTs(m.created_at),
                  read: false,
                  path: "/admin/messages",
                },
                true,
              );
            } else {
              // Sudah dibaca di halaman pesan → sinkronkan
              list = list.map((n) =>
                n.id === id && !n.read ? { ...n, read: true } : n,
              );
            }
          });
        }

        // B. Check-in & check-out (dibandingkan dengan snapshot sesi sebelumnya)
        if (sessions) {
          const current = {};
          sessions.forEach((s) => {
            current[s.id] = {
              token: s.session_token || "",
              group: s.group_size || 1,
              location: s.current_location || "Pintu Masuk",
              ts: parseTs(s.check_in_time || s.start_time || s.created_at, now),
            };
          });

          if (baseline) {
            // Pertama kali: tampilkan beberapa sesi aktif sebagai riwayat (sudah dibaca)
            sessions.slice(0, 3).forEach((s) => {
              const c = current[s.id];
              add(
                {
                  id: `in-${s.id}`,
                  type: "checkin",
                  title: "Check-in pengunjung",
                  desc: `${c.token.slice(0, 8)} • ${c.location} • ${c.group} orang`,
                  ts: c.ts,
                  read: true,
                  path: "/admin/visits",
                },
                false,
              );
            });
          } else {
            // Check-in baru
            sessions
              .filter((s) => !activeSessions[s.id])
              .slice(0, MAX_NEW_SESSIONS_PER_SYNC)
              .forEach((s) => {
                const c = current[s.id];
                add(
                  {
                    id: `in-${s.id}`,
                    type: "checkin",
                    title: "Check-in pengunjung",
                    desc: `${c.token.slice(0, 8)} • ${c.location} • ${c.group} orang`,
                    ts: c.ts,
                    read: false,
                    path: "/admin/visits",
                  },
                  true,
                );
              });

            // Check-out: sesi yang tadinya aktif lalu hilang dari daftar aktif
            Object.entries(activeSessions)
              .filter(([id]) => !current[id])
              .slice(0, MAX_NEW_SESSIONS_PER_SYNC)
              .forEach(([id, prev]) => {
                add(
                  {
                    id: `out-${id}`,
                    type: "checkout",
                    title: "Check-out pengunjung",
                    desc: `${(prev.token || "").slice(0, 8)} • ${prev.group} orang telah selesai`,
                    ts: now,
                    read: false,
                    path: "/admin/visits",
                  },
                  true,
                );
              });
          }

          // Perbarui snapshot hanya jika fetch sesi berhasil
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
  }, [commit, handleFreshNotifs]);

  // Fetch saat mount, polling berkala, dan saat tab kembali aktif
  useEffect(() => {
    syncData();
    const interval = setInterval(syncData, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (!document.hidden) syncData();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [syncData]);

  // Refresh label waktu relatif tiap menit
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 60000);
    return () => clearInterval(t);
  }, []);

  // ==========================================
  // 5. AKSI NOTIFIKASI (baca / hapus)
  // ==========================================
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
    toast.success("Semua notifikasi ditandai sudah dibaca.");
  };

  const deleteNotif = (id) =>
    commit((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => n.id !== id),
      dismissed: [...s.dismissed, id],
    }));

  const clearRead = () => {
    commit((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => !n.read),
      dismissed: [
        ...s.dismissed,
        ...s.notifications.filter((n) => n.read).map((n) => n.id),
      ],
    }));
    toast.success("Notifikasi yang sudah dibaca dihapus.");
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

  // ==========================================
  // 6. LOGIKA SEARCH & DROPDOWN
  // ==========================================
  const allSearchItems = [...MENU_SEARCH_INDEX, ...dynamicSearchItems];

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

  // Reset tampilan daftar saat dropdown ditutup
  useEffect(() => {
    if (!isNotifOpen) {
      setVisibleCount(PAGE_SIZE);
      setNotifTab("all");
    }
  }, [isNotifOpen]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  const pushActive = pushPermission === "granted" && pushEnabled;

  return (
    <header className="h-16 bg-white border-b border-admin-border sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between flex-shrink-0">
      {/* Animasi lonceng (menghormati prefers-reduced-motion) */}
      <style>{`
        @keyframes sispata-bell-ring {
          0% { transform: rotate(0); }
          10% { transform: rotate(16deg); }
          20% { transform: rotate(-14deg); }
          30% { transform: rotate(12deg); }
          40% { transform: rotate(-10deg); }
          50% { transform: rotate(7deg); }
          60% { transform: rotate(-5deg); }
          70% { transform: rotate(3deg); }
          80% { transform: rotate(0); }
          100% { transform: rotate(0); }
        }
        .sispata-bell-ring {
          transform-origin: 50% 8%;
          animation: sispata-bell-ring 2.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sispata-bell-ring { animation: none; }
        }
      `}</style>

      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden w-9 h-9 rounded-lg hover:bg-admin-hover flex items-center justify-center text-text-secondary"
          aria-label="Buka menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="font-heading font-semibold text-text-primary text-base hidden sm:block">
          {title}
        </h2>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* ==========================================
            GLOBAL SEARCH (Real Data)
        ========================================== */}
        <div className="relative hidden md:block" ref={searchRef}>
          <div
            className="flex items-center gap-2 bg-admin-bg rounded-lg px-3 py-2 border border-admin-border w-64 focus-within:border-forest focus-within:ring-1 focus-within:ring-forest/20 transition-all cursor-text"
            onClick={() => setIsSearchOpen(true)}
          >
            <Search className="w-4 h-4 text-text-secondary" />
            <input
              type="text"
              placeholder="Cari menu atau data... (Ctrl+K)"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="bg-transparent text-sm text-text-primary placeholder:text-text-secondary outline-none w-full"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-text-secondary hover:text-text-primary"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isSearchOpen && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-xl shadow-elevated border border-admin-border overflow-hidden z-50">
              <div className="p-2 text-[10px] font-semibold text-text-secondary uppercase tracking-wider bg-admin-bg/50 border-b border-admin-border">
                {searchQuery ? "Hasil Pencarian" : "Menu Cepat"}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {(searchQuery ? filteredItems : MENU_SEARCH_INDEX).length >
                0 ? (
                  (searchQuery ? filteredItems : MENU_SEARCH_INDEX).map(
                    (item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          navigate(item.path);
                          setIsSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-admin-hover transition-colors text-left border-b border-admin-border last:border-0"
                      >
                        <div className="w-8 h-8 rounded-lg bg-forest/5 flex items-center justify-center text-forest flex-shrink-0">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-text-primary truncate">
                            {item.label}
                          </p>
                          <p className="text-[10px] text-text-secondary">
                            {item.category}
                          </p>
                        </div>
                      </button>
                    ),
                  )
                ) : (
                  <div className="p-6 text-center text-sm text-text-secondary">
                    Tidak ada hasil ditemukan.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ==========================================
            NOTIFICATIONS
        ========================================== */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen((v) => !v)}
            className="relative w-9 h-9 rounded-lg hover:bg-admin-hover flex items-center justify-center text-text-secondary transition-colors"
            aria-label={
              unreadCount > 0
                ? `Notifikasi, ${unreadCount} belum dibaca`
                : "Notifikasi"
            }
            aria-expanded={isNotifOpen}
          >
            <Bell
              className={`w-5 h-5 ${unreadCount > 0 ? "sispata-bell-ring text-forest" : ""}`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex">
                <span className="absolute inset-0 rounded-full bg-status-danger opacity-60 animate-ping" />
                <span className="relative min-w-[18px] h-[18px] px-1 bg-status-danger text-white text-[10px] font-bold leading-none rounded-full border-2 border-white flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-full sm:mt-2 sm:w-96 bg-white rounded-xl shadow-elevated border border-admin-border overflow-hidden z-50 flex flex-col max-h-[calc(100vh-6rem)] sm:max-h-[32rem]">
              {/* Header */}
              <div className="flex items-center justify-between gap-2 p-3 border-b border-admin-border bg-admin-bg/50 flex-shrink-0">
                <span className="text-sm font-semibold text-text-primary">
                  Notifikasi
                  {unreadCount > 0 && (
                    <span className="ml-2 text-[10px] font-medium text-forest bg-forest/10 px-1.5 py-0.5 rounded-full">
                      {unreadCount} baru
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1">
                  {pushPermission !== "unsupported" && (
                    <button
                      onClick={togglePush}
                      title={
                        pushActive
                          ? "Matikan push notification"
                          : "Aktifkan push notification"
                      }
                      aria-label={
                        pushActive
                          ? "Matikan push notification"
                          : "Aktifkan push notification"
                      }
                      className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-admin-hover ${
                        pushActive ? "text-forest" : "text-text-secondary"
                      }`}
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
                      title="Tandai semua dibaca"
                      aria-label="Tandai semua dibaca"
                      className="w-7 h-7 rounded-md flex items-center justify-center text-text-secondary hover:bg-admin-hover hover:text-forest transition-colors"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  {readCount > 0 && (
                    <button
                      onClick={clearRead}
                      title="Hapus yang sudah dibaca"
                      aria-label="Hapus yang sudah dibaca"
                      className="w-7 h-7 rounded-md flex items-center justify-center text-text-secondary hover:bg-admin-hover hover:text-status-danger transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Ajakan aktifkan push */}
              {pushPermission === "default" && (
                <button
                  onClick={togglePush}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-forest bg-forest/5 border-b border-admin-border hover:bg-forest/10 transition-colors text-left flex-shrink-0"
                >
                  <BellRing className="w-4 h-4 flex-shrink-0" />
                  <span>
                    Aktifkan push notification agar tidak ketinggalan pesan dan
                    check-in.
                  </span>
                </button>
              )}
              {pushPermission === "denied" && (
                <div className="px-3 py-2 text-[11px] text-text-secondary bg-admin-bg/50 border-b border-admin-border flex-shrink-0">
                  Push notification diblokir browser. Izinkan lewat pengaturan
                  situs.
                </div>
              )}

              {/* Tab */}
              <div className="flex border-b border-admin-border flex-shrink-0">
                {[
                  { key: "all", label: `Semua (${notifications.length})` },
                  { key: "unread", label: `Belum dibaca (${unreadCount})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setNotifTab(tab.key);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`flex-1 py-2 text-xs font-medium transition-colors border-b-2 ${
                      notifTab === tab.key
                        ? "text-forest border-forest"
                        : "text-text-secondary border-transparent hover:text-text-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Daftar (scroll di dalam, tidak merusak layout) */}
              <div className="overflow-y-auto overscroll-contain flex-1 min-h-0">
                {isLoadingNotif && notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-text-secondary">
                    Memuat...
                  </div>
                ) : shownNotifs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-text-secondary">
                    {notifTab === "unread"
                      ? "Semua notifikasi sudah dibaca."
                      : "Belum ada notifikasi."}
                  </div>
                ) : (
                  <>
                    {shownNotifs.slice(0, visibleCount).map((notif) => (
                      <div
                        key={notif.id}
                        className={`group flex items-start gap-1 border-b border-admin-border last:border-0 transition-colors ${
                          !notif.read ? "bg-forest/5" : ""
                        }`}
                      >
                        <button
                          onClick={() => handleNotifClick(notif)}
                          className="flex-1 min-w-0 flex gap-3 p-3 text-left hover:bg-admin-hover/50 transition-colors"
                        >
                          <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-lg bg-white border border-admin-border flex items-center justify-center">
                            {getNotifIcon(notif.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p
                                className={`text-sm text-text-primary truncate ${
                                  notif.read ? "font-normal" : "font-semibold"
                                }`}
                              >
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-forest flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-text-secondary mt-0.5 line-clamp-2 break-words">
                              {notif.desc}
                            </p>
                            <p className="text-[10px] text-text-secondary/70 mt-1">
                              {timeAgo(notif.ts)}
                            </p>
                          </div>
                        </button>

                        <div className="flex flex-col gap-0.5 py-2 pr-2 flex-shrink-0">
                          {!notif.read && (
                            <button
                              onClick={() => markAsRead(notif.id)}
                              title="Tandai dibaca"
                              aria-label="Tandai dibaca"
                              className="w-6 h-6 rounded-md flex items-center justify-center text-text-secondary hover:bg-forest/10 hover:text-forest transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotif(notif.id)}
                            title="Hapus notifikasi"
                            aria-label="Hapus notifikasi"
                            className="w-6 h-6 rounded-md flex items-center justify-center text-text-secondary hover:bg-status-danger/10 hover:text-status-danger transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {shownNotifs.length > visibleCount && (
                      <button
                        onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                        className="w-full py-2.5 text-xs font-medium text-forest hover:bg-admin-hover transition-colors"
                      >
                        Tampilkan lebih banyak (
                        {shownNotifs.length - visibleCount})
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between p-2 border-t border-admin-border bg-admin-bg/50 flex-shrink-0">
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate("/admin/messages");
                  }}
                  className="text-xs text-forest font-medium px-2 py-1 rounded-md hover:bg-forest/10 transition-colors"
                >
                  Buka pesan masuk
                </button>
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    navigate("/admin/visits");
                  }}
                  className="text-xs text-forest font-medium px-2 py-1 rounded-md hover:bg-forest/10 transition-colors"
                >
                  Buka kunjungan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ==========================================
            PROFILE & LOGOUT DROPDOWN
        ========================================== */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-admin-hover transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest text-xs font-bold">
              {user?.full_name?.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-text-primary leading-none">
                {user?.full_name
                  ? user.full_name.charAt(0).toUpperCase() +
                    user.full_name.slice(1)
                  : "Administrator"}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <p className="text-[10px] text-text-secondary capitalize">
                  {user?.role?.replace("_", " ") || "Pengelola"}
                </p>
                <ChevronDown
                  className={`w-3 h-3 text-text-secondary transition-transform ${isProfileOpen ? "rotate-180" : ""}`}
                />
              </div>
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-elevated border border-admin-border overflow-hidden z-50 py-1">
              <div className="px-3 py-2 border-b border-admin-border mb-1">
                <p className="text-xs font-semibold text-text-primary truncate">
                  {user?.full_name
                    ? user.full_name.charAt(0).toUpperCase() +
                      user.full_name.slice(1)
                    : "Administrator"}
                </p>
                <p className="text-[10px] text-text-secondary truncate">
                  {user?.email || "admin@sispata.id"}
                </p>
              </div>
              <button
                onClick={() => {
                  navigate("/admin/settings");
                  setIsProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:bg-admin-hover hover:text-text-primary transition-colors"
              >
                <Settings className="w-4 h-4" /> Pengaturan
              </button>
              <div className="border-t border-admin-border my-1"></div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-status-danger hover:bg-status-danger/10 transition-colors"
              >
                <LogOut className="w-4 h-4" /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
