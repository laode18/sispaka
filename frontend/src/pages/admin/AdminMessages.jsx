import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  CheckCheck,
  Trash2,
  Search,
  X,
  Send,
  User,
  ArrowLeft,
  FileSpreadsheet,
  RefreshCw,
  Inbox,
  MailWarning,
  Reply,
  Lightbulb,
  AlertTriangle,
} from "lucide-react";
import { adminAPI } from "../../services/api";
import { toast } from "react-toastify";
import PageHeader from "../../components/admin/PageHeader";

/* ==========================================================================
   KONSTANTA
========================================================================== */

const CATEGORY_CONFIG = {
  general: { label: "Umum", color: "bg-gray-100 text-gray-700" },
  visit_info: { label: "Info Kunjungan", color: "bg-blue-100 text-blue-700" },
  suggestion: { label: "Saran", color: "bg-green-100 text-green-700" },
  complaint: { label: "Kritik", color: "bg-red-100 text-red-700" },
  other: { label: "Lainnya", color: "bg-purple-100 text-purple-700" },
};

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "unread", label: "Belum Dibaca" },
  { key: "read", label: "Sudah Dibaca" },
  { key: "replied", label: "Dibalas" },
];

const QUICK_REPLIES = [
  {
    label: "Terima kasih",
    text: "Terima kasih telah menghubungi kami. Pesan Anda sudah kami terima dan akan segera kami tindak lanjuti.",
  },
  {
    label: "Info kunjungan",
    text: "Terima kasih atas ketertarikan Anda. Kawasan ini dapat dikunjungi setiap hari pada jam operasional. Untuk informasi lebih lanjut, silakan hubungi kami kembali.",
  },
  {
    label: "Terima masukan",
    text: "Terima kasih atas saran dan masukan Anda. Hal ini sangat berarti bagi kami untuk terus meningkatkan layanan.",
  },
];

const MAX_REPLY_LENGTH = 1000;

const FALLBACK_CATEGORY = CATEGORY_CONFIG.general;
const getCategory = (key) => CATEGORY_CONFIG[key] || FALLBACK_CATEGORY;

/* ==========================================================================
   HELPERS
========================================================================== */

const formatFullDate = (d) =>
  d
    ? new Date(d).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

/** Hari ini → jam, kemarin → "Kemarin", selebihnya → tanggal singkat */
const formatListTime = (d) => {
  if (!d) return "";
  const date = new Date(d);
  const now = new Date();
  const startOfDay = (x) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

  if (diffDays === 0)
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  if (diffDays === 1) return "Kemarin";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
};

const useDebounce = (value, delay = 250) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

/* ==========================================================================
   SUB-KOMPONEN
========================================================================== */

const StatCard = ({ label, value, icon: Icon, tone = "text-forest-deep" }) => (
  <div className="bg-white p-4 rounded-xl border border-admin-border shadow-soft flex items-center gap-3">
    <div className={`p-2.5 rounded-lg bg-admin-bg ${tone}`}>
      <Icon className="w-5 h-5" />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-medium text-text-secondary truncate">
        {label}
      </p>
      <p className={`text-2xl font-bold leading-tight ${tone}`}>{value}</p>
    </div>
  </div>
);

const StatsSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="h-[74px] rounded-xl bg-white border border-admin-border animate-pulse"
      />
    ))}
  </div>
);

const Avatar = ({ name, active, size = "md" }) => {
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm" };
  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center flex-shrink-0 font-bold transition-colors ${
        active ? "bg-forest text-white" : "bg-forest/10 text-forest"
      }`}
    >
      {name?.charAt(0)?.toUpperCase() || "?"}
    </div>
  );
};

const CategoryBadge = ({ category }) => {
  const { label, color } = getCategory(category);
  return (
    <span
      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${color}`}
    >
      {label}
    </span>
  );
};

const MessageListItem = ({ msg, isSelected, onSelect }) => {
  const isUnread = msg.status === "unread";

  return (
    <button
      type="button"
      onClick={() => onSelect(msg)}
      className={`w-full text-left p-4 transition-colors border-l-4 focus:outline-none focus-visible:bg-forest/5 ${
        isSelected
          ? "bg-forest/5 border-l-forest"
          : "border-l-transparent hover:bg-admin-bg"
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar name={msg.name} active={isUnread} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <h3
              className={`text-sm truncate ${
                isUnread
                  ? "font-bold text-forest-deep"
                  : "font-medium text-text-primary"
              }`}
            >
              {msg.name}
            </h3>
            <span
              className={`text-[11px] flex-shrink-0 ${
                isUnread ? "text-forest font-semibold" : "text-text-secondary"
              }`}
            >
              {formatListTime(msg.created_at)}
            </span>
          </div>
          <p
            className={`text-xs truncate mb-2 ${
              isUnread ? "text-text-primary" : "text-text-secondary"
            }`}
          >
            {msg.subject}
          </p>
          <div className="flex items-center gap-2">
            <CategoryBadge category={msg.category} />
            {msg.status === "replied" && (
              <span className="inline-flex items-center gap-1 text-[10px] text-status-success font-medium">
                <CheckCheck className="w-3 h-3" /> Dibalas
              </span>
            )}
          </div>
        </div>
        {isUnread && (
          <span className="w-2.5 h-2.5 rounded-full bg-status-danger flex-shrink-0 mt-1.5" />
        )}
      </div>
    </button>
  );
};

const ListSkeleton = () => (
  <div className="divide-y divide-admin-border">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="p-4 flex gap-3 animate-pulse">
        <div className="w-10 h-10 rounded-full bg-admin-bg" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-3 w-1/2 rounded bg-admin-bg" />
          <div className="h-3 w-3/4 rounded bg-admin-bg" />
          <div className="h-3 w-1/4 rounded bg-admin-bg" />
        </div>
      </div>
    ))}
  </div>
);

const ConfirmDeleteDialog = ({ open, loading, onCancel, onConfirm }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 8 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6"
        >
          <div className="w-12 h-12 rounded-full bg-status-danger/10 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6 text-status-danger" />
          </div>
          <h3 id="delete-title" className="text-lg font-bold text-forest-deep">
            Hapus pesan ini?
          </h3>
          <p className="text-sm text-text-secondary mt-1">
            Pesan akan dihapus secara permanen dan tidak dapat dikembalikan.
          </p>
          <div className="flex gap-3 mt-6">
            <button
              onClick={onCancel}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border border-admin-border text-text-primary hover:bg-admin-bg transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-status-danger text-white hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {loading && (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              Hapus
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const EmptyDetail = () => (
  <div className="hidden md:flex flex-col items-center justify-center h-full text-text-secondary p-8 text-center">
    <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-4 shadow-soft border border-admin-border">
      <Mail className="w-9 h-9 text-forest/40" />
    </div>
    <h3 className="text-lg font-bold text-forest-deep mb-1">
      Belum ada pesan yang dipilih
    </h3>
    <p className="text-sm max-w-xs">
      Pilih pesan dari daftar untuk membaca isinya dan membalas pengunjung.
    </p>
  </div>
);

const ReplyComposer = ({
  message,
  value,
  onChange,
  sendEmail,
  onSendEmailChange,
  onSubmit,
  loading,
}) => {
  const textareaRef = useRef(null);

  // Fokus otomatis ketika pesan baru dibuka (desktop saja agar keyboard mobile tidak muncul tiba-tiba)
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      textareaRef.current?.focus();
    }
  }, [message.id]);

  if (message.status === "replied") {
    return (
      <div className="text-center py-3 text-sm text-text-secondary bg-admin-bg rounded-lg border border-admin-border border-dashed">
        Pesan ini sudah dibalas. Hapus pesan untuk membalas ulang.
      </div>
    );
  }

  const canSend = value.trim().length > 0 && !loading;

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canSend) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="space-y-3">
      {/* Template balasan cepat */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {QUICK_REPLIES.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => {
              onChange(q.text);
              textareaRef.current?.focus();
            }}
            className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium border border-admin-border text-text-secondary hover:border-forest hover:text-forest hover:bg-forest/5 transition-colors"
          >
            {q.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, MAX_REPLY_LENGTH))}
          onKeyDown={handleKeyDown}
          rows={3}
          className="w-full px-4 py-3 pb-7 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all resize-none"
          placeholder="Ketik balasan Anda di sini..."
        />
        <span className="absolute bottom-2 right-3 text-[10px] text-text-secondary pointer-events-none">
          {value.length}/{MAX_REPLY_LENGTH}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="flex items-start sm:items-center gap-2 cursor-pointer group">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => onSendEmailChange(e.target.checked)}
            className="w-4 h-4 mt-0.5 sm:mt-0 rounded border-admin-border accent-forest"
          />
          <span className="text-xs text-text-secondary group-hover:text-text-primary transition-colors break-all">
            Kirim juga ke email{" "}
            <span className="font-medium text-forest-deep">
              {message.email}
            </span>
          </span>
        </label>

        <button
          onClick={onSubmit}
          disabled={!canSend}
          title="Ctrl + Enter"
          className="inline-flex items-center justify-center gap-2 bg-forest text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-forest-deep active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-soft"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Kirim Balasan
        </button>
      </div>
    </div>
  );
};

const ChatBubbleVisitor = ({ message }) => (
  <div className="flex gap-3">
    <div className="w-8 h-8 rounded-full bg-white border border-admin-border flex items-center justify-center text-text-secondary flex-shrink-0 mt-1">
      <User className="w-4 h-4" />
    </div>
    <div className="max-w-[85%]">
      <div className="bg-white border border-admin-border rounded-2xl rounded-tl-none p-4 shadow-sm">
        <p className="text-xs text-text-secondary mb-1">
          <span className="font-bold text-forest-deep">{message.name}</span>
          {" · "}
          {formatFullDate(message.created_at)}
        </p>
        {message.subject && (
          <p className="text-sm font-semibold text-text-primary mb-2">
            {message.subject}
          </p>
        )}
        <p className="text-sm text-text-primary whitespace-pre-wrap leading-relaxed break-words">
          {message.message}
        </p>
      </div>
      <div className="mt-1.5 ml-1">
        <CategoryBadge category={message.category} />
      </div>
    </div>
  </div>
);

const ChatBubbleAdmin = ({ message }) => (
  <div className="flex gap-3 flex-row-reverse">
    <div className="w-8 h-8 rounded-full bg-forest flex items-center justify-center text-white flex-shrink-0 mt-1">
      <Reply className="w-4 h-4" />
    </div>
    <div className="max-w-[85%]">
      <div className="bg-forest text-white rounded-2xl rounded-tr-none p-4 shadow-md">
        <p className="text-xs text-white/70 mb-1 text-right">
          <span className="font-medium text-sand">Anda (Admin)</span>
          {message.replied_at && ` · ${formatFullDate(message.replied_at)}`}
        </p>
        <p className="text-sm whitespace-pre-wrap leading-relaxed break-words">
          {message.reply_content}
        </p>
      </div>
      <div className="flex items-center justify-end gap-1 mt-1 mr-1">
        <CheckCheck className="w-3 h-3 text-status-success" />
        <span className="text-[10px] text-text-secondary">
          {message.reply_sent_via_email
            ? "Terkirim via email"
            : "Disimpan di sistem"}
        </span>
      </div>
    </div>
  </div>
);

/* ==========================================================================
   HALAMAN UTAMA
========================================================================== */

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm);

  // Detail & balasan
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [replyLoading, setReplyLoading] = useState(false);

  // Hapus
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Mobile
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

  // Mencegah respons lama menimpa respons yang lebih baru
  const requestId = useRef(0);
  const chatEndRef = useRef(null);

  /* ----------------------------- Data fetching ----------------------------- */

  const fetchData = useCallback(
    async ({ silent = false } = {}) => {
      const id = ++requestId.current;
      silent ? setRefreshing(true) : setLoading(true);

      try {
        const [msgRes, statsRes] = await Promise.all([
          adminAPI.getContactMessages({
            status: filterStatus === "all" ? undefined : filterStatus,
          }),
          adminAPI.getContactStats(),
        ]);
        if (id !== requestId.current) return;
        setMessages(msgRes.data);
        setStats(statsRes.data);
      } catch {
        if (id === requestId.current) toast.error("Gagal memuat pesan.");
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [filterStatus],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ------------------------------- Turunan data ------------------------------ */

  const filteredMessages = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) =>
      [m.name, m.subject, m.email].some((f) => f?.toLowerCase().includes(q)),
    );
  }, [messages, debouncedSearch]);

  const filterCounts = useMemo(() => {
    if (!stats) return {};
    return {
      all: stats.total,
      unread: stats.unread,
      replied: stats.replied,
      read: Math.max(0, stats.total - stats.unread - stats.replied),
    };
  }, [stats]);

  /* --------------------------------- Aksi --------------------------------- */

  const closeDetail = useCallback(() => {
    setSelectedMessage(null);
    setIsMobileDetailOpen(false);
  }, []);

  // Tutup detail dengan tombol Esc
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !deleteOpen) closeDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeDetail, deleteOpen]);

  // Scroll ke bawah saat pesan dibuka / balasan masuk
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [selectedMessage?.id, selectedMessage?.reply_content]);

  const openMessage = async (msg) => {
    if (selectedMessage?.id === msg.id) {
      setIsMobileDetailOpen(true);
      return;
    }

    try {
      const res = await adminAPI.getContactDetail(msg.id);
      setSelectedMessage(res.data);
      setReplyContent("");
      setSendEmail(true);
      setIsMobileDetailOpen(true);

      // Update lokal tanpa menunggu refetch: tandai "dibaca"
      if (msg.status === "unread") {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, status: "read" } : m)),
        );
        setStats((s) => (s ? { ...s, unread: Math.max(0, s.unread - 1) } : s));
      }
    } catch {
      toast.error("Gagal memuat detail pesan.");
    }
  };

  const handleReply = async () => {
    if (!selectedMessage || !replyContent.trim()) {
      return toast.error("Isi balasan terlebih dahulu.");
    }

    setReplyLoading(true);
    try {
      await adminAPI.replyToMessage(selectedMessage.id, {
        reply_content: replyContent.trim(),
        send_email: sendEmail,
      });
      toast.success(
        sendEmail ? "Balasan terkirim via email." : "Balasan disimpan.",
      );

      // Tetap di percakapan & tampilkan balasan yang baru dikirim
      const detail = await adminAPI.getContactDetail(selectedMessage.id);
      setSelectedMessage(detail.data);
      setReplyContent("");
      fetchData({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal mengirim balasan.");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;
    setDeleteLoading(true);
    try {
      await adminAPI.deleteMessage(selectedMessage.id);
      toast.success("Pesan dihapus.");
      setDeleteOpen(false);
      closeDetail();
      fetchData({ silent: true });
    } catch {
      toast.error("Gagal menghapus pesan.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const params = filterStatus === "all" ? {} : { status: filterStatus };
      const response = await adminAPI.exportMessages(params);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `laporan_pesan_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Laporan pesan berhasil diunduh.");
    } catch {
      toast.error("Gagal mengunduh laporan.");
    }
  };

  /* --------------------------------- Render --------------------------------- */

  return (
    <div className="h-[calc(100dvh-64px)] flex flex-col bg-ivory">
      {/* Header & statistik (disembunyikan saat detail terbuka di mobile) */}
      {!isMobileDetailOpen && (
        <>
          <PageHeader
            title="Pesan Masuk"
            description="Kelola pertanyaan, saran, dan kritik dari pengunjung."
            breadcrumb={[{ label: "Manajemen" }, { label: "Pesan Masuk" }]}
            action={
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchData({ silent: true })}
                  disabled={refreshing}
                  title="Muat ulang"
                  aria-label="Muat ulang pesan"
                  className="p-2.5 rounded-lg border border-admin-border bg-white text-text-secondary hover:text-forest hover:border-forest transition-colors disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="hidden sm:inline">Export CSV</span>
                  <span className="sm:hidden">CSV</span>
                </button>
              </div>
            }
          />

          <div className="px-2 sm:px-3 lg:px-4 mb-3">
            {stats ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  label="Total pesan"
                  value={stats.total}
                  icon={Inbox}
                />
                <StatCard
                  label="Belum dibaca"
                  value={stats.unread}
                  icon={MailWarning}
                  tone="text-status-danger"
                />
                <StatCard
                  label="Sudah dibalas"
                  value={stats.replied}
                  icon={CheckCheck}
                  tone="text-status-success"
                />
                <StatCard
                  label="Saran & masukan"
                  value={stats.by_category?.suggestion || 0}
                  icon={Lightbulb}
                  tone="text-status-info"
                />
              </div>
            ) : (
              loading && <StatsSkeleton />
            )}
          </div>
        </>
      )}

      {/* Antarmuka percakapan */}
      <div className="flex-1 px-2 sm:px-3 lg:px-4 pb-2 sm:pb-3 overflow-hidden min-h-0">
        <div className="bg-white rounded-2xl border border-admin-border shadow-soft h-full flex overflow-hidden relative">
          {/* ------------------------ Kolom kiri: daftar ------------------------ */}
          <aside
            className={`w-full md:w-96 flex-col border-r border-admin-border bg-white ${
              isMobileDetailOpen ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="p-4 border-b border-admin-border space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <input
                  type="text"
                  placeholder="Cari nama, email, atau subjek..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-9 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-text-secondary hover:text-text-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {STATUS_FILTERS.map(({ key, label }) => {
                  const active = filterStatus === key;
                  const count = filterCounts[key];
                  return (
                    <button
                      key={key}
                      onClick={() => setFilterStatus(key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                        active
                          ? "bg-forest text-white"
                          : "bg-admin-bg text-text-secondary hover:bg-admin-hover"
                      }`}
                    >
                      {label}
                      {count !== undefined && (
                        <span
                          className={`text-[10px] px-1.5 rounded-full ${
                            active ? "bg-white/20" : "bg-white"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <ListSkeleton />
              ) : filteredMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-text-secondary p-6 text-center">
                  <Mail className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-sm font-medium text-text-primary">
                    {debouncedSearch ? "Tidak ada hasil" : "Belum ada pesan"}
                  </p>
                  <p className="text-xs mt-1">
                    {debouncedSearch
                      ? `Tidak ada pesan yang cocok dengan “${debouncedSearch}”.`
                      : "Pesan dari pengunjung akan muncul di sini."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-admin-border">
                  {filteredMessages.map((msg) => (
                    <MessageListItem
                      key={msg.id}
                      msg={msg}
                      isSelected={selectedMessage?.id === msg.id}
                      onSelect={openMessage}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* ------------------------ Kolom kanan: detail ------------------------ */}
          <section
            className={`flex-1 flex-col min-w-0 bg-ivory ${
              isMobileDetailOpen
                ? "flex absolute inset-0 z-10 md:static md:z-0"
                : "hidden md:flex"
            }`}
          >
            <AnimatePresence mode="wait">
              {selectedMessage ? (
                <motion.div
                  key={selectedMessage.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col h-full"
                >
                  {/* Header chat */}
                  <div className="h-16 px-4 border-b border-admin-border bg-white flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={closeDetail}
                        aria-label="Kembali ke daftar"
                        className="md:hidden p-2 -ml-2 text-text-secondary hover:text-forest"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <Avatar name={selectedMessage.name} />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-forest-deep truncate">
                          {selectedMessage.name}
                        </h3>
                        <p className="text-xs text-text-secondary truncate">
                          {selectedMessage.email}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setDeleteOpen(true)}
                      className="p-2 text-text-secondary hover:text-status-danger hover:bg-status-danger/10 rounded-lg transition-colors"
                      title="Hapus pesan"
                      aria-label="Hapus pesan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Area bubble */}
                  <div
                    className="flex-1 overflow-y-auto p-4 space-y-4"
                    style={{
                      backgroundImage:
                        "radial-gradient(rgba(0,0,0,0.045) 1px, transparent 1px)",
                      backgroundSize: "18px 18px",
                    }}
                  >
                    <ChatBubbleVisitor message={selectedMessage} />
                    {selectedMessage.reply_content && (
                      <ChatBubbleAdmin message={selectedMessage} />
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Input balasan */}
                  <div className="p-4 bg-white border-t border-admin-border flex-shrink-0">
                    <ReplyComposer
                      message={selectedMessage}
                      value={replyContent}
                      onChange={setReplyContent}
                      sendEmail={sendEmail}
                      onSendEmailChange={setSendEmail}
                      onSubmit={handleReply}
                      loading={replyLoading}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <EmptyDetail />
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={deleteOpen}
        loading={deleteLoading}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default AdminMessages;
