import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  Users,
  Clock,
  Loader2,
  Eye,
  MapPin,
  FileDown,
  ChevronLeft,
  ChevronRight,
  Search,
  MessageSquare,
  Route,
  Star,
  Calendar,
  RefreshCw,
  Activity,
  Navigation,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  X,
  Copy,
  Check,
  User,
} from "lucide-react";
import { toast } from "react-toastify";
import "leaflet/dist/leaflet.css";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const makeDivIcon = (color, size = 24) =>
  L.divIcon({
    className: "sispata-monitor-marker",
    html: `<div style="background-color:${color}; width:${size}px; height:${size}px; border-radius:50%; border:3px solid #FFFFFF; box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });

const currentLocationIcon = L.divIcon({
  className: "sispata-current-marker",
  html: `
    <div style="position:relative; width:32px; height:32px;">
      <div style="position:absolute; inset:0; background-color:#C75B55; border-radius:50%; border:3px solid #FFFFFF; box-shadow:0 2px 8px rgba(0,0,0,0.4); animation:pulse-ring 1.5s ease-out infinite;"></div>
      <div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:12px; height:12px; background-color:#C75B55; border-radius:50%; border:2px solid #FFFFFF;"></div>
    </div>
    <style>@keyframes pulse-ring { 0% { transform:scale(1); opacity:1; } 100% { transform:scale(2); opacity:0; } }</style>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

const DEST_ICON = makeDivIcon("#183D32", 22);
const PASSED_ICON = makeDivIcon("#36845B", 22);

const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom || 15, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
};

const AdminVisits = () => {
  const { language } = useAppSettings();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [selectedVisit, setSelectedVisit] = useState(null);
  const [visitDetail, setVisitDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedToken, setCopiedToken] = useState(null);

  const ws = useRef(null);

  const fetchVisits = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const response = await adminAPI.getVisits(
        filterStatus === "all" ? undefined : filterStatus,
      );
      setVisits(response.data || []);
    } catch (error) {
      console.error("Fetch visits error:", error);
      toast.error(t("adminVisits", "loadFail", language));
      setVisits([]);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchVisits(false);
    setIsRefreshing(false);
    toast.success(t("adminVisits", "refresh", language));
  };

  useEffect(() => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
      const wsUrl = apiUrl.replace(/^http/, "ws") + "/ws/monitoring";
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () =>
        console.log(`✅ Terhubung ke WebSocket Real-time Tracking di ${wsUrl}`);

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (
            data.type === "VISITOR_MOVED" ||
            data.type === "VISITOR_CHECKED_IN"
          ) {
            setVisits((prevVisits) => {
              const exists = prevVisits.some(
                (v) => v.session_token === data.session_token,
              );
              if (!exists) {
                fetchVisits(false);
                return prevVisits;
              }
              // Update lokasi jika visitor sudah ada di list
              return prevVisits.map((visit) =>
                visit.session_token === data.session_token
                  ? { ...visit, current_location: data.destination_name }
                  : visit,
              );
            });
          }
        } catch (err) {
          console.warn("Gagal memproses pesan WebSocket:", err);
        }
      };

      ws.current.onerror = (error) =>
        console.warn("⚠️ WebSocket error:", error);
      ws.current.onclose = () => console.log("ℹ️ Koneksi WebSocket ditutup.");
    } catch (error) {
      console.error("Gagal menginisialisasi WebSocket:", error);
    }

    return () => {
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.close();
      }
    };
  }, []);

  useEffect(() => {
    fetchVisits();
  }, [filterStatus, language]);

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      const matchSearch =
        v.session_token?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.origin_region?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = filterStatus === "all" || v.status === filterStatus;
      const matchDate = !dateFilter || v.start_time?.startsWith(dateFilter);
      return matchSearch && matchStatus && matchDate;
    });
  }, [visits, searchTerm, filterStatus, dateFilter]);

  const totalPages = Math.ceil(filteredVisits.length / itemsPerPage);
  const paginatedVisits = filteredVisits.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const openDetail = async (visit) => {
    setSelectedVisit(visit);
    setDetailLoading(true);
    try {
      const response = await adminAPI.getSessionDetail(visit.id);
      setVisitDetail(response.data);
    } catch (error) {
      console.error("Fetch detail error:", error);
      toast.error(t("adminVisits", "detailFail", language));
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedVisit(null);
    setVisitDetail(null);
  };

  const handleExport = async () => {
    try {
      const response = await adminAPI.exportVisits();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `laporan_kunjungan_${new Date().toISOString().split("T")[0]}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(t("adminVisits", "exportSuccess", language));
    } catch (error) {
      toast.error(t("adminVisits", "exportFail", language));
    }
  };

  const copyToken = (token) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(token);
    toast.success(t("adminVisits", "tokenCopied", language));
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString(
      language === "id" ? "id-ID" : "en-US",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString(
      language === "id" ? "id-ID" : "en-US",
      { day: "numeric", month: "short", year: "numeric" },
    );
  };

  const formatTime = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleTimeString(
      language === "id" ? "id-ID" : "en-US",
      { hour: "2-digit", minute: "2-digit" },
    );
  };

  const formatDuration = (minutes) => {
    if (!minutes || minutes < 60)
      return `${minutes} ${t("adminVisits", "minutesShort", language)}`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}j ${mins}m`;
  };

  const renderStars = (rating) => {
    if (!rating)
      return (
        <span className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
          -
        </span>
      );
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${star <= rating ? "fill-sand text-sand" : "text-admin-border dark:text-gray-600"} transition-colors duration-300`}
          />
        ))}
      </div>
    );
  };

  const getRouteStatus = (activities) => {
    if (!activities || activities.length === 0)
      return {
        status: "unknown",
        message: t("adminVisits", "routeNoAct", language),
      };
    const hasMissingCoords = activities.some(
      (a) => !a.latitude || !a.longitude,
    );
    if (hasMissingCoords)
      return {
        status: "warning",
        message: t("adminVisits", "routeMissingCoords", language),
      };
    const isSequential = activities.every(
      (act, idx) => act.sequence_order === idx + 1,
    );
    return isSequential
      ? {
          status: "success",
          message: t("adminVisits", "routeSuccess", language),
        }
      : {
          status: "warning",
          message: t("adminVisits", "routeDeviation", language),
        };
  };

  return (
    <div>
      <PageHeader
        title={t("adminVisits", "title", language)}
        description={t("adminVisits", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMonitoring", language) },
          { label: t("adminVisits", "title", language) },
        ]}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 text-text-primary dark:text-gray-100 text-sm font-semibold hover:bg-admin-hover dark:hover:bg-gray-700 transition-colors shadow-soft disabled:opacity-50 duration-300"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
              />{" "}
              {t("adminVisits", "refresh", language)}
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft duration-300"
            >
              <FileDown className="w-4 h-4" />{" "}
              {t("adminVisits", "exportCsv", language)}
            </button>
          </div>
        }
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand transition-colors duration-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminVisits", "totalVisitors", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {visits.length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-success/10 dark:bg-status-success/20 flex items-center justify-center text-status-success transition-colors duration-300">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminVisits", "ongoing", language)}
              </p>
              <p className="font-heading text-xl font-bold text-status-success">
                {visits.filter((d) => d.status === "ongoing").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sand/10 dark:bg-sand/20 flex items-center justify-center text-sand transition-colors duration-300">
              <Star className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminVisits", "avgRating", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {visits.filter((d) => d.feedback?.rating).length > 0
                  ? (
                      visits.reduce(
                        (sum, d) => sum + (d.feedback?.rating || 0),
                        0,
                      ) / visits.filter((d) => d.feedback?.rating).length
                    ).toFixed(1)
                  : "0.0"}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-info/10 dark:bg-status-info/20 flex items-center justify-center text-status-info transition-colors duration-300">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminVisits", "avgDuration", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {visits.filter((d) => d.total_duration_minutes > 0).length > 0
                  ? `${Math.round(visits.reduce((sum, d) => sum + d.total_duration_minutes, 0) / visits.filter((d) => d.total_duration_minutes > 0).length)} ${t("adminVisits", "minutesShort", language)}`
                  : `0 ${t("adminVisits", "minutesShort", language)}`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Date & Filter */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors duration-300">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
          <input
            type="text"
            placeholder={t("adminVisits", "searchPlaceholder", language)}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
          <div className="relative flex-1 sm:flex-none">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-40 pl-10 pr-3 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
            />
            {dateFilter && (
              <button
                onClick={() => {
                  setDateFilter("");
                  setCurrentPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 transition-colors duration-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex bg-admin-bg dark:bg-gray-700 p-1 rounded-lg border border-admin-border dark:border-gray-600 transition-colors duration-300">
            {[
              { value: "all", label: t("adminVisits", "tabAll", language) },
              {
                value: "ongoing",
                label: t("adminVisits", "tabOngoing", language),
              },
              {
                value: "completed",
                label: t("adminVisits", "tabCompleted", language),
              },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setFilterStatus(tab.value);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${filterStatus === tab.value ? "bg-forest dark:bg-sand text-white dark:text-forest-deep shadow-soft" : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-white dark:hover:bg-gray-600"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden shadow-soft transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 transition-colors duration-300">
                <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                  {t("adminVisits", "colToken", language)}
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden lg:table-cell transition-colors duration-300">
                  {t("adminVisits", "colOrigin", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden md:table-cell transition-colors duration-300">
                  {t("adminVisits", "colGroup", language)}
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell transition-colors duration-300">
                  {t("adminVisits", "colCheckin", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell transition-colors duration-300">
                  {t("adminVisits", "colDuration", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden md:table-cell transition-colors duration-300">
                  {t("adminVisits", "colRating", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                  {t("adminVisits", "colStatus", language)}
                </th>
                <th className="text-right text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                  {t("adminVisits", "colAction", language)}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin mx-auto mb-2 transition-colors duration-300" />
                    <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("common", "loading", language)}
                    </p>
                  </td>
                </tr>
              ) : paginatedVisits.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="w-12 h-12 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors duration-300">
                      <Users className="w-5 h-5 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
                    </div>
                    <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                      {t("adminVisits", "noData", language)}
                    </p>
                    <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
                      {t("adminVisits", "noDataHint", language)}
                    </p>
                  </td>
                </tr>
              ) : (
                <AnimatePresence>
                  {paginatedVisits.map((visit, idx) => (
                    <motion.tr
                      key={visit.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b border-admin-border dark:border-gray-700 last:border-0 hover:bg-admin-hover/50 dark:hover:bg-gray-700/50 transition-colors duration-300"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono font-semibold text-text-primary dark:text-gray-100 bg-admin-bg dark:bg-gray-700 px-2 py-1 rounded border border-admin-border dark:border-gray-600 transition-colors duration-300">
                            {visit.session_token?.slice(0, 12)}...
                          </code>
                          <button
                            onClick={() => copyToken(visit.session_token)}
                            className="p-1 rounded hover:bg-admin-hover dark:hover:bg-gray-700 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-300"
                            title={t("adminVisits", "copyToken", language)}
                          >
                            {copiedToken === visit.session_token ? (
                              <Check className="w-3 h-3 text-status-success" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5 text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate max-w-[180px]">
                            {visit.origin_region || "-"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell text-center">
                        <div className="inline-flex items-center gap-1.5 text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
                          <User className="w-3.5 h-3.5 text-text-secondary dark:text-gray-400" />
                          {visit.group_size}
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden sm:table-cell">
                        <div className="text-sm">
                          <p className="text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                            {formatDate(visit.start_time)}
                          </p>
                          <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            {formatTime(visit.start_time)}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden sm:table-cell text-center">
                        <span
                          className={`text-sm font-semibold ${visit.status === "ongoing" ? "text-status-success" : "text-text-primary dark:text-gray-100"} transition-colors duration-300`}
                        >
                          {visit.status === "ongoing" ? (
                            <span className="inline-flex items-center gap-1">
                              {t("adminVisits", "activeBadge", language)}
                            </span>
                          ) : (
                            `${visit.total_duration_minutes} ${t("adminVisits", "minutesShort", language)}`
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell">
                        <div className="flex justify-center">
                          {renderStars(visit.feedback?.rating)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge
                          status={
                            visit.status === "ongoing"
                              ? t("adminVisits", "activeBadge", language)
                              : t("adminVisits", "tabCompleted", language)
                          }
                          variant={
                            visit.status === "ongoing" ? "success" : "default"
                          }
                        />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openDetail(visit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest/5 dark:bg-forest/20 hover:bg-forest/10 dark:hover:bg-forest/30 text-forest dark:text-sand text-xs font-semibold transition-colors duration-300"
                        >
                          <Eye className="w-3.5 h-3.5" />{" "}
                          {t("adminVisits", "detailMapBtn", language)}
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredVisits.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 gap-3 transition-colors duration-300">
            <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("adminReports", "showing", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                {(currentPage - 1) * itemsPerPage + 1}
              </span>{" "}
              {t("adminReports", "of", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                {Math.min(currentPage * itemsPerPage, filteredVisits.length)}
              </span>{" "}
              {t("adminReports", "of", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                {filteredVisits.length}
              </span>{" "}
              {t("adminVisits", "visitorsUnit", language)}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
              >
                <ChevronLeft className="w-4 h-4" />{" "}
                {t("common", "prev", language)}
              </button>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
              >
                {t("common", "next", language)}{" "}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL DETAIL UNIFIED */}
      <Modal
        isOpen={!!selectedVisit}
        onClose={closeDetail}
        title={`${t("adminVisits", "detailModalTitle", language)}${String(selectedVisit?.id).padStart(4, "0")}`}
        size="lg"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-forest dark:text-sand animate-spin transition-colors duration-300" />
          </div>
        ) : visitDetail ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "colToken", language)}
                </p>
                <code className="text-xs font-mono text-text-primary dark:text-gray-100 break-all transition-colors duration-300">
                  {visitDetail.session_token}
                </code>
              </div>
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "colOrigin", language)}
                </p>
                <p className="text-sm text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                  {visitDetail.origin_region || "-"}
                </p>
              </div>
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "colGroup", language)}
                </p>
                <p className="text-sm text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                  {visitDetail.group_size}{" "}
                  {t("adminVisits", "groupUnit", language)}
                </p>
              </div>
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "colCheckin", language)}
                </p>
                <p className="text-sm text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                  {formatDateTime(visitDetail.start_time)}
                </p>
              </div>
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "checkoutLabel", language)}
                </p>
                <p className="text-sm text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                  {visitDetail.end_time
                    ? formatDateTime(visitDetail.end_time)
                    : t("adminVisits", "notCheckedOut", language)}
                </p>
              </div>
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminVisits", "totalDurationLabel", language)}
                </p>
                <p className="text-sm text-text-primary dark:text-gray-100 font-bold transition-colors duration-300">
                  {visitDetail.status === "ongoing" ? (
                    <span className="text-status-success">
                      {t("adminVisits", "ongoingText", language)}
                    </span>
                  ) : (
                    `${visitDetail.total_duration_minutes} ${t("adminVisits", "minutesShort", language)}`
                  )}
                </p>
              </div>
            </div>

            {visitDetail.feedback && (
              <div className="bg-sand/5 dark:bg-sand/10 border border-sand/20 dark:border-sand/30 rounded-lg p-4 transition-colors duration-300">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-sand" />
                  <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                    {t("adminVisits", "feedbackTitle", language)}
                  </p>
                  <div className="ml-auto">
                    {renderStars(visitDetail.feedback.rating)}
                  </div>
                </div>
                {visitDetail.feedback.comments ? (
                  <p className="text-sm text-text-primary dark:text-gray-100 italic transition-colors duration-300">
                    "{visitDetail.feedback.comments}"
                  </p>
                ) : (
                  <p className="text-sm text-text-secondary dark:text-gray-400 italic transition-colors duration-300">
                    {t("adminVisits", "noWrittenComment", language)}
                  </p>
                )}
              </div>
            )}

            {(() => {
              const routeStatus = getRouteStatus(visitDetail.activities);
              const isSuccess = routeStatus.status === "success";
              const isWarning = routeStatus.status === "warning";
              return (
                <div
                  className={`rounded-lg p-4 flex items-start gap-3 transition-colors duration-300 ${isSuccess ? "bg-status-success/10 dark:bg-status-success/20 border border-status-success/30 dark:border-status-success/40" : isWarning ? "bg-status-warning/10 dark:bg-status-warning/20 border border-status-warning/30 dark:border-status-warning/40" : "bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600"}`}
                >
                  {isSuccess ? (
                    <CheckCircle className="w-5 h-5 text-status-success flex-shrink-0 mt-0.5" />
                  ) : isWarning ? (
                    <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-text-secondary dark:text-gray-400 flex-shrink-0 mt-0.5 transition-colors duration-300" />
                  )}
                  <div className="flex-1">
                    <p
                      className={`text-sm font-semibold ${isSuccess ? "text-status-success" : isWarning ? "text-status-warning" : "text-text-secondary dark:text-gray-400"} transition-colors duration-300`}
                    >
                      {isSuccess
                        ? t("adminVisits", "onTrack", language)
                        : isWarning
                          ? t("adminVisits", "warning", language)
                          : t("adminVisits", "info", language)}
                    </p>
                    <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                      {routeStatus.message}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div>
              <div className="flex items-center gap-2 mb-3">
                <Navigation className="w-4 h-4 text-forest dark:text-sand" />
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                  {t("adminVisits", "routeMapTitle", language)}
                </p>
              </div>
              {(() => {
                const activities = visitDetail.activities || [];
                const validActivities = activities.filter(
                  (a) => a.latitude && a.longitude,
                );
                if (validActivities.length === 0) {
                  return (
                    <div className="h-[300px] bg-admin-bg dark:bg-gray-700 rounded-xl border border-admin-border dark:border-gray-600 flex items-center justify-center transition-colors duration-300">
                      <div className="text-center">
                        <MapPin className="w-8 h-8 text-text-secondary dark:text-gray-400 mx-auto mb-2 transition-colors duration-300" />
                        <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                          {t("adminVisits", "noCoordsMap", language)}
                        </p>
                      </div>
                    </div>
                  );
                }
                const avgLat =
                  validActivities.reduce((sum, a) => sum + a.latitude, 0) /
                  validActivities.length;
                const avgLng =
                  validActivities.reduce((sum, a) => sum + a.longitude, 0) /
                  validActivities.length;
                const routePath = validActivities.map((a) => [
                  a.latitude,
                  a.longitude,
                ]);
                const currentActivity = activities[activities.length - 1];
                const currentPosition =
                  currentActivity?.latitude && currentActivity?.longitude
                    ? [currentActivity.latitude, currentActivity.longitude]
                    : null;

                return (
                  <div className="h-[350px] rounded-xl border border-admin-border dark:border-gray-600 overflow-hidden relative z-0 transition-colors duration-300">
                    <MapContainer
                      center={[avgLat, avgLng]}
                      zoom={16}
                      scrollWheelZoom={true}
                      className="w-full h-full"
                    >
                      <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <MapController center={[avgLat, avgLng]} zoom={16} />
                      {routePath.length > 1 && (
                        <Polyline
                          positions={routePath}
                          pathOptions={{
                            color: "#36845B",
                            weight: 4,
                            opacity: 0.8,
                            dashArray: "8, 6",
                          }}
                        />
                      )}
                      {validActivities.map((act, idx) => (
                        <Marker
                          key={`dest-${act.id}`}
                          position={[act.latitude, act.longitude]}
                          icon={
                            idx === validActivities.length - 1
                              ? PASSED_ICON
                              : DEST_ICON
                          }
                        >
                          <Popup>
                            <div className="text-center min-w-[140px]">
                              <p className="font-semibold text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
                                {act.destination_name}
                              </p>
                              <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                                {t("adminVisits", "arrived", language)}{" "}
                                {formatTime(act.arrival_time)}
                              </p>
                              {act.duration_minutes > 0 && (
                                <p className="text-xs font-semibold text-forest dark:text-sand mt-1 transition-colors duration-300">
                                  ⏱️ {formatDuration(act.duration_minutes)}
                                </p>
                              )}
                            </div>
                          </Popup>
                        </Marker>
                      ))}
                      {currentPosition && (
                        <Marker
                          position={currentPosition}
                          icon={currentLocationIcon}
                        >
                          <Popup>
                            <div className="text-center min-w-[140px]">
                              <p className="font-bold text-sm text-status-danger">
                                {t("adminVisits", "posNow", language)}
                              </p>
                              <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
                                {currentActivity?.destination_name}
                              </p>
                            </div>
                          </Popup>
                        </Marker>
                      )}
                    </MapContainer>
                    <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-gray-800/95 backdrop-blur p-2.5 rounded-lg shadow-soft border border-admin-border dark:border-gray-700 z-[1000] transition-colors duration-300">
                      <p className="text-[10px] font-semibold text-text-primary dark:text-gray-100 mb-1.5 transition-colors duration-300">
                        {t("adminVisits", "legendTitle", language)}
                      </p>
                      <div className="space-y-1 text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C75B55]"></span>{" "}
                          {t("adminVisits", "posNow", language)}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#36845B]"></span>{" "}
                          {t("adminVisits", "lastLoc", language)}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#183D32]"></span>{" "}
                          {t("adminVisits", "visitedLoc", language)}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-0.5 bg-[#36845B] border-dashed"></span>{" "}
                          {t("adminVisits", "routePath", language)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-4">
                <Route className="w-4 h-4 text-forest dark:text-sand" />
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                  {t("adminVisits", "timelineTitle", language)} (
                  {visitDetail.activities.length}{" "}
                  {t("adminVisits", "locUnit", language)})
                </p>
              </div>
              {visitDetail.activities.length === 0 ? (
                <div className="text-center py-8 bg-admin-bg dark:bg-gray-700 rounded-lg transition-colors duration-300">
                  <MapPin className="w-8 h-8 text-text-secondary dark:text-gray-400 mx-auto mb-2 transition-colors duration-300" />
                  <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                    {t("adminVisits", "noActivity", language)}
                  </p>
                </div>
              ) : (
                <div className="relative pl-6 space-y-4">
                  <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-admin-border dark:border-gray-600 transition-colors duration-300" />
                  {visitDetail.activities
                    .sort((a, b) => a.sequence_order - b.sequence_order)
                    .map((activity, idx) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="relative"
                      >
                        <div
                          className={`absolute -left-[22px] top-1 w-5 h-5 rounded-full border-2 border-white dark:border-gray-800 shadow-sm flex items-center justify-center transition-colors duration-300 ${idx === 0 ? "bg-status-success" : idx === visitDetail.activities.length - 1 ? "bg-status-danger" : "bg-forest dark:bg-sand"}`}
                        >
                          <span className="text-[9px] font-bold text-white dark:text-forest-deep">
                            {idx + 1}
                          </span>
                        </div>
                        <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 border border-admin-border dark:border-gray-600 transition-colors duration-300">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                              {activity.destination_name}
                            </h4>
                            {activity.duration_minutes > 0 && (
                              <span className="text-xs font-semibold text-forest dark:text-sand bg-forest/10 dark:bg-forest/20 px-2 py-0.5 rounded transition-colors duration-300">
                                {activity.duration_minutes}{" "}
                                {t("adminVisits", "minutesShort", language)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />{" "}
                              {t("adminVisits", "arrived", language)}{" "}
                              {formatTime(activity.arrival_time)}
                            </span>
                            {activity.departure_time && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />{" "}
                                {t("adminVisits", "departed", language)}{" "}
                                {formatTime(activity.departure_time)}
                              </span>
                            )}
                            {!activity.departure_time &&
                              visitDetail.status === "ongoing" && (
                                <span className="flex items-center gap-1 text-status-success">
                                  <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />{" "}
                                  {t("adminVisits", "currentlyHere", language)}
                                </span>
                              )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default AdminVisits;
