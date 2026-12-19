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
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const CATEGORY_CONFIG = {
  general: {
    label: "Umum",
    color: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  },
  visit_info: {
    label: "Info Kunjungan",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  },
  suggestion: {
    label: "Saran",
    color:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  },
  complaint: {
    label: "Kritik",
    color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  },
  other: {
    label: "Lainnya",
    color:
      "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  },
};

const AdminMessages = () => {
  const { language } = useAppSettings();

  const STATUS_FILTERS = [
    { key: "all", label: t("adminMessages", "filterAll", language) },
    { key: "unread", label: t("adminMessages", "filterUnread", language) },
    { key: "read", label: t("adminMessages", "filterRead", language) },
    { key: "replied", label: t("adminMessages", "filterReplied", language) },
  ];

  const QUICK_REPLIES = [
    {
      label: t("adminMessages", "qrThanksLabel", language),
      text: t("adminMessages", "qrThanksText", language),
    },
    {
      label: t("adminMessages", "qrInfoLabel", language),
      text: t("adminMessages", "qrInfoText", language),
    },
    {
      label: t("adminMessages", "qrFeedbackLabel", language),
      text: t("adminMessages", "qrFeedbackText", language),
    },
  ];

  const MAX_REPLY_LENGTH = 1000;
  const FALLBACK_CATEGORY = CATEGORY_CONFIG.general;
  const getCategory = (key) => CATEGORY_CONFIG[key] || FALLBACK_CATEGORY;

  const formatFullDate = (d) =>
    d
      ? new Date(d).toLocaleString(language === "id" ? "id-ID" : "en-US", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  const formatListTime = (d) => {
    if (!d) return "";
    const date = new Date(d);
    const now = new Date();
    const startOfDay = (x) =>
      new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diffDays = Math.round(
      (startOfDay(now) - startOfDay(date)) / 86400000,
    );

    if (diffDays === 0)
      return date.toLocaleTimeString(language === "id" ? "id-ID" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    if (diffDays === 1) return t("common", "yesterday", language);
    return date.toLocaleDateString(language === "id" ? "id-ID" : "en-US", {
      day: "numeric",
      month: "short",
    });
  };

  const useDebounce = (value, delay = 250) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
      const t = setTimeout(() => setDebounced(value), delay);
      return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
  };

  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [replyLoading, setReplyLoading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);

  const requestId = useRef(0);
  const chatEndRef = useRef(null);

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
        if (id === requestId.current)
          toast.error(t("adminMessages", "loadFail", language));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [filterStatus, language],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const closeDetail = useCallback(() => {
    setSelectedMessage(null);
    setIsMobileDetailOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !deleteOpen) closeDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeDetail, deleteOpen]);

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

      if (msg.status === "unread") {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, status: "read" } : m)),
        );
        setStats((s) => (s ? { ...s, unread: Math.max(0, s.unread - 1) } : s));
      }
    } catch {
      toast.error(t("adminMessages", "detailFail", language));
    }
  };

  const handleReply = async () => {
    if (!selectedMessage || !replyContent.trim()) {
      return toast.error(t("adminMessages", "emptyReplyWarn", language));
    }

    setReplyLoading(true);
    try {
      await adminAPI.replyToMessage(selectedMessage.id, {
        reply_content: replyContent.trim(),
        send_email: sendEmail,
      });
      toast.success(
        sendEmail
          ? t("adminMessages", "replySentToast", language)
          : t("adminMessages", "replySavedToast", language),
      );

      const detail = await adminAPI.getContactDetail(selectedMessage.id);
      setSelectedMessage(detail.data);
      setReplyContent("");
      fetchData({ silent: true });
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminMessages", "replyFail", language),
      );
    } finally {
      setReplyLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;
    setDeleteLoading(true);
    try {
      await adminAPI.deleteMessage(selectedMessage.id);
      toast.success(t("adminMessages", "deleteSuccess", language));
      setDeleteOpen(false);
      closeDetail();
      fetchData({ silent: true });
    } catch {
      toast.error(t("adminMessages", "deleteFail", language));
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
      toast.success(t("adminMessages", "exportSuccess", language));
    } catch {
      toast.error(t("adminMessages", "exportFail", language));
    }
  };

  const StatCard = ({
    label,
    value,
    icon: Icon,
    tone = "text-forest-deep dark:text-sand",
  }) => (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-admin-border dark:border-gray-700 shadow-soft flex items-center gap-3 transition-colors duration-300">
      <div
        className={`p-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 ${tone} transition-colors duration-300`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-text-secondary dark:text-gray-400 truncate transition-colors duration-300">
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
          className="h-[74px] rounded-xl bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 animate-pulse transition-colors duration-300"
        />
      ))}
    </div>
  );

  const Avatar = ({ name, active, size = "md" }) => {
    const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm" };
    return (
      <div
        className={`${sizes[size]} rounded-full flex items-center justify-center flex-shrink-0 font-bold transition-colors ${
          active
            ? "bg-forest dark:bg-sand text-white dark:text-forest-deep"
            : "bg-forest/10 dark:bg-forest/20 text-forest dark:text-sand"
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
        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${color} transition-colors duration-300`}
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
        className={`w-full text-left p-4 transition-colors border-l-4 focus:outline-none focus-visible:bg-forest/5 dark:focus-visible:bg-forest/10 ${
          isSelected
            ? "bg-forest/5 dark:bg-forest/10 border-l-forest dark:border-l-sand"
            : "border-l-transparent hover:bg-admin-bg dark:hover:bg-gray-700"
        }`}
      >
        <div className="flex items-start gap-3">
          <Avatar name={msg.name} active={isUnread} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <h3
                className={`text-sm truncate ${isUnread ? "font-bold text-forest-deep dark:text-gray-100" : "font-medium text-text-primary dark:text-gray-200"} transition-colors duration-300`}
              >
                {msg.name}
              </h3>
              <span
                className={`text-[11px] flex-shrink-0 ${isUnread ? "text-forest dark:text-sand font-semibold" : "text-text-secondary dark:text-gray-400"} transition-colors duration-300`}
              >
                {formatListTime(msg.created_at)}
              </span>
            </div>
            <p
              className={`text-xs truncate mb-2 ${isUnread ? "text-text-primary dark:text-gray-200" : "text-text-secondary dark:text-gray-400"} transition-colors duration-300`}
            >
              {msg.subject}
            </p>
            <div className="flex items-center gap-2">
              <CategoryBadge category={msg.category} />
              {msg.status === "replied" && (
                <span className="inline-flex items-center gap-1 text-[10px] text-status-success font-medium">
                  <CheckCheck className="w-3 h-3" />{" "}
                  {t("adminMessages", "repliedBadge", language)}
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
    <div className="divide-y divide-admin-border dark:divide-gray-700 transition-colors duration-300">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="p-4 flex gap-3 animate-pulse">
          <div className="w-10 h-10 rounded-full bg-admin-bg dark:bg-gray-700 transition-colors duration-300" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-1/2 rounded bg-admin-bg dark:bg-gray-700 transition-colors duration-300" />
            <div className="h-3 w-3/4 rounded bg-admin-bg dark:bg-gray-700 transition-colors duration-300" />
            <div className="h-3 w-1/4 rounded bg-admin-bg dark:bg-gray-700 transition-colors duration-300" />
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
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm p-6 transition-colors duration-300"
          >
            <div className="w-12 h-12 rounded-full bg-status-danger/10 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-status-danger" />
            </div>
            <h3
              id="delete-title"
              className="text-lg font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300"
            >
              {t("adminMessages", "deleteTitle", language)}
            </h3>
            <p className="text-sm text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
              {t("adminMessages", "deleteDesc", language)}
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={onCancel}
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border border-admin-border dark:border-gray-600 text-text-primary dark:text-gray-100 hover:bg-admin-bg dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                {t("common", "cancel", language)}
              </button>
              <button
                onClick={onConfirm}
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-status-danger text-white hover:opacity-90 transition-opacity disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {loading && (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                {t("adminMessages", "deleteBtn", language)}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const EmptyDetail = () => (
    <div className="hidden md:flex flex-col items-center justify-center h-full text-text-secondary dark:text-gray-400 p-8 text-center transition-colors duration-300">
      <div className="w-20 h-20 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-4 shadow-soft border border-admin-border dark:border-gray-700 transition-colors duration-300">
        <Mail className="w-9 h-9 text-forest/40 dark:text-sand/40 transition-colors duration-300" />
      </div>
      <h3 className="text-lg font-bold text-forest-deep dark:text-gray-100 mb-1 transition-colors duration-300">
        {t("adminMessages", "emptyTitle", language)}
      </h3>
      <p className="text-sm max-w-xs">
        {t("adminMessages", "emptyDesc", language)}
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

    useEffect(() => {
      if (window.matchMedia("(min-width: 768px)").matches) {
        textareaRef.current?.focus();
      }
    }, [message.id]);

    if (message.status === "replied") {
      return (
        <div className="text-center py-3 text-sm text-text-secondary dark:text-gray-400 bg-admin-bg dark:bg-gray-700 rounded-lg border border-admin-border dark:border-gray-600 border-dashed transition-colors duration-300">
          {t("adminMessages", "alreadyReplied", language)}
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
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {QUICK_REPLIES.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                onChange(q.text);
                textareaRef.current?.focus();
              }}
              className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium border border-admin-border dark:border-gray-600 text-text-secondary dark:text-gray-400 hover:border-forest dark:hover:border-sand hover:text-forest dark:hover:text-sand hover:bg-forest/5 dark:hover:bg-forest/10 transition-colors"
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) =>
              onChange(e.target.value.slice(0, MAX_REPLY_LENGTH))
            }
            onKeyDown={handleKeyDown}
            rows={3}
            className="w-full px-4 py-3 pb-7 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-xl text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all resize-none duration-300"
            placeholder={t("adminMessages", "replyPlaceholder", language)}
          />
          <span className="absolute bottom-2 right-3 text-[10px] text-text-secondary dark:text-gray-500 pointer-events-none transition-colors duration-300">
            {value.length}/{MAX_REPLY_LENGTH}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-start sm:items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => onSendEmailChange(e.target.checked)}
              className="w-4 h-4 mt-0.5 sm:mt-0 rounded border-admin-border dark:border-gray-600 accent-forest dark:accent-sand transition-colors duration-300"
            />
            <span className="text-xs text-text-secondary dark:text-gray-400 group-hover:text-text-primary dark:group-hover:text-gray-100 transition-colors break-all duration-300">
              {t("adminMessages", "sendEmailCheck", language)}{" "}
              <span className="font-medium text-forest-deep dark:text-sand transition-colors duration-300">
                {message.email}
              </span>
            </span>
          </label>

          <button
            onClick={onSubmit}
            disabled={!canSend}
            title="Ctrl + Enter"
            className="inline-flex items-center justify-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-soft"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 dark:border-forest-deep/30 border-t-white dark:border-t-forest-deep rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {t("adminMessages", "sendReplyBtn", language)}
          </button>
        </div>
      </div>
    );
  };

  const ChatBubbleVisitor = ({ message }) => (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 flex items-center justify-center text-text-secondary dark:text-gray-400 flex-shrink-0 mt-1 transition-colors duration-300">
        <User className="w-4 h-4" />
      </div>
      <div className="max-w-[85%]">
        <div className="bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 rounded-2xl rounded-tl-none p-4 shadow-sm transition-colors duration-300">
          <p className="text-xs text-text-secondary dark:text-gray-400 mb-1 transition-colors duration-300">
            <span className="font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
              {message.name}
            </span>
            {" · "}
            {formatFullDate(message.created_at)}
          </p>
          {message.subject && (
            <p className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-2 transition-colors duration-300">
              {message.subject}
            </p>
          )}
          <p className="text-sm text-text-primary dark:text-gray-100 whitespace-pre-wrap leading-relaxed break-words transition-colors duration-300">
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
      <div className="w-8 h-8 rounded-full bg-forest dark:bg-sand flex items-center justify-center text-white dark:text-forest-deep flex-shrink-0 mt-1 transition-colors duration-300">
        <Reply className="w-4 h-4" />
      </div>
      <div className="max-w-[85%]">
        <div className="bg-forest dark:bg-sand text-white dark:text-forest-deep rounded-2xl rounded-tr-none p-4 shadow-md transition-colors duration-300">
          <p className="text-xs text-white/70 dark:text-forest-deep/70 mb-1 text-right transition-colors duration-300">
            <span className="font-medium text-sand dark:text-forest">
              {t("adminMessages", "adminYou", language)}
            </span>
            {message.replied_at && ` · ${formatFullDate(message.replied_at)}`}
          </p>
          <p className="text-sm whitespace-pre-wrap leading-relaxed break-words">
            {message.reply_content}
          </p>
        </div>
        <div className="flex items-center justify-end gap-1 mt-1 mr-1">
          <CheckCheck className="w-3 h-3 text-status-success" />
          <span className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {/* ✅ PERBAIKAN: Mengecek field reply_sent_via_email dari backend */}
            {message.reply_sent_via_email
              ? t("adminMessages", "sentEmail", language)
              : t("adminMessages", "savedSystem", language)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-[calc(100dvh-64px)] flex flex-col bg-ivory dark:bg-gray-900 transition-colors duration-300">
      {!isMobileDetailOpen && (
        <>
          <PageHeader
            title={t("adminMessages", "title", language)}
            description={t("adminMessages", "desc", language)}
            breadcrumb={[
              { label: t("nav", "groupManagement", language) },
              { label: t("adminMessages", "title", language) },
            ]}
            action={
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchData({ silent: true })}
                  disabled={refreshing}
                  title="Muat ulang"
                  aria-label="Muat ulang pesan"
                  className="p-2.5 rounded-lg border border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand hover:border-forest dark:hover:border-sand transition-colors disabled:opacity-60 duration-300"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft duration-300"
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
                  label={t("adminMessages", "total", language)}
                  value={stats.total}
                  icon={Inbox}
                />
                <StatCard
                  label={t("adminMessages", "unread", language)}
                  value={stats.unread}
                  icon={MailWarning}
                  tone="text-status-danger"
                />
                <StatCard
                  label={t("adminMessages", "replied", language)}
                  value={stats.replied}
                  icon={CheckCheck}
                  tone="text-status-success"
                />
                <StatCard
                  label={t("adminMessages", "suggestions", language)}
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

      <div className="flex-1 px-2 sm:px-3 lg:px-4 pb-2 sm:pb-3 overflow-hidden min-h-0">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-admin-border dark:border-gray-700 shadow-soft h-full flex overflow-hidden relative transition-colors duration-300">
          <aside
            className={`w-full md:w-96 flex-col border-r border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 ${isMobileDetailOpen ? "hidden md:flex" : "flex"} transition-colors duration-300`}
          >
            <div className="p-4 border-b border-admin-border dark:border-gray-700 space-y-3 transition-colors duration-300">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-500 transition-colors duration-300" />
                <input
                  type="text"
                  placeholder={t(
                    "adminMessages",
                    "searchPlaceholder",
                    language,
                  )}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-9 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-text-secondary dark:text-gray-500 hover:text-text-primary dark:hover:text-gray-100 transition-colors duration-300"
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
                          ? "bg-forest dark:bg-sand text-white dark:text-forest-deep"
                          : "bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-600"
                      }`}
                    >
                      {label}
                      {count !== undefined && (
                        <span
                          className={`text-[10px] px-1.5 rounded-full ${active ? "bg-white/20 dark:bg-forest-deep/20" : "bg-white dark:bg-gray-800"}`}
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
                <div className="flex flex-col items-center justify-center h-full text-text-secondary dark:text-gray-400 p-6 text-center transition-colors duration-300">
                  <Mail className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                    {debouncedSearch
                      ? t("adminMessages", "noResults", language)
                      : t("adminMessages", "noMessages", language)}
                  </p>
                  <p className="text-xs mt-1">
                    {debouncedSearch
                      ? `Tidak ada pesan yang cocok dengan “${debouncedSearch}”.`
                      : t("adminMessages", "noMessagesHint", language)}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-admin-border dark:divide-gray-700 transition-colors duration-300">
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

          <section
            className={`flex-1 flex-col min-w-0 bg-ivory dark:bg-gray-900 ${isMobileDetailOpen ? "flex absolute inset-0 z-10 md:static md:z-0" : "hidden md:flex"} transition-colors duration-300`}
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
                  <div className="h-16 px-4 border-b border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between flex-shrink-0 transition-colors duration-300">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={closeDetail}
                        aria-label="Kembali ke daftar"
                        className="md:hidden p-2 -ml-2 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-300"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <Avatar name={selectedMessage.name} />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-forest-deep dark:text-gray-100 truncate transition-colors duration-300">
                          {selectedMessage.name}
                        </h3>
                        <p className="text-xs text-text-secondary dark:text-gray-400 truncate transition-colors duration-300">
                          {selectedMessage.email}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setDeleteOpen(true)}
                      className="p-2 text-text-secondary dark:text-gray-400 hover:text-status-danger hover:bg-status-danger/10 rounded-lg transition-colors duration-300"
                      title={t("adminMessages", "deleteTitle", language)}
                      aria-label={t("adminMessages", "deleteTitle", language)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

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

                  <div className="p-4 bg-white dark:bg-gray-800 border-t border-admin-border dark:border-gray-700 flex-shrink-0 transition-colors duration-300">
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
