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

// Fix Leaflet Default Icon
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom Marker Icons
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

  // ✅ Ref untuk koneksi WebSocket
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
      toast.error("Gagal memuat data kunjungan.");
      setVisits([]); // Pastikan state tetap array jika error
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchVisits(false);
    setIsRefreshing(false);
    toast.success("Data berhasil diperbarui!");
  };

  useEffect(() => {
    try {
      // ✅ PERBAIKAN: Buat URL WebSocket secara dinamis dari VITE_API_URL
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
      // Mengubah http:// menjadi ws://, atau https:// menjadi wss://
      const wsUrl = apiUrl.replace(/^http/, "ws") + "/ws/monitoring";

      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log(`✅ Terhubung ke WebSocket Real-time Tracking di ${wsUrl}`);
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "VISITOR_MOVED") {
            setVisits((prevVisits) =>
              prevVisits.map((visit) =>
                visit.session_token === data.session_token
                  ? { ...visit, current_location: data.destination_name }
                  : visit,
              ),
            );
          }
        } catch (err) {
          console.warn("Gagal memproses pesan WebSocket:", err);
        }
      };

      ws.current.onerror = (error) => {
        console.warn(
          "⚠️ WebSocket error (pastikan backend endpoint /ws/monitoring sudah berjalan). Fitur real-time mungkin menggunakan fallback refresh manual.",
        );
      };

      ws.current.onclose = () => {
        console.log("ℹ️ Koneksi WebSocket ditutup.");
      };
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
  }, [filterStatus]);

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
      toast.error("Gagal memuat detail kunjungan.");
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
      toast.success("✅ Laporan kunjungan berhasil diunduh!");
    } catch (error) {
      toast.error("Gagal mengunduh laporan.");
    }
  };

  const copyToken = (token) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(token);
    toast.success("Token sesi disalin!");
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes || minutes < 60) return `${minutes} mnt`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}j ${mins}m`;
  };

  const renderStars = (rating) => {
    if (!rating) return <span className="text-text-secondary">-</span>;
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${star <= rating ? "fill-sand text-sand" : "text-admin-border"}`}
          />
        ))}
      </div>
    );
  };

  const getRouteStatus = (activities) => {
    if (!activities || activities.length === 0)
      return { status: "unknown", message: "Belum ada aktivitas" };
    const hasMissingCoords = activities.some(
      (a) => !a.latitude || !a.longitude,
    );
    if (hasMissingCoords)
      return {
        status: "warning",
        message: "Beberapa destinasi tidak memiliki koordinat",
      };
    const isSequential = activities.every(
      (act, idx) => act.sequence_order === idx + 1,
    );
    return isSequential
      ? {
          status: "success",
          message: "Pengunjung mengikuti rute yang direncanakan",
        }
      : {
          status: "warning",
          message: "Pengunjung menyimpang dari urutan rute",
        };
  };

  return (
    <div>
      <PageHeader
        title="Monitoring & Riwayat Kunjungan"
        description="Pantau aktivitas check-in, durasi, dan alur perjalanan wisatawan secara real-time."
        breadcrumb={[{ label: "Monitoring" }, { label: "Kunjungan" }]}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-admin-border text-text-primary text-sm font-semibold hover:bg-admin-hover transition-colors shadow-soft disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
              />{" "}
              Refresh
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft"
            >
              <FileDown className="w-4 h-4" /> Export CSV
            </button>
          </div>
        }
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-forest/5 flex items-center justify-center text-forest">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Total Pengunjung
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
                {visits.length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-success/10 flex items-center justify-center text-status-success">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Sedang Berlangsung
              </p>
              <p className="font-heading text-xl font-bold text-status-success">
                {visits.filter((d) => d.status === "ongoing").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sand/10 flex items-center justify-center text-sand">
              <Star className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Rata-rata Rating
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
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
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-info/10 flex items-center justify-center text-status-info">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Rata-rata Durasi
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
                {visits.filter((d) => d.total_duration_minutes > 0).length > 0
                  ? `${Math.round(visits.reduce((sum, d) => sum + d.total_duration_minutes, 0) / visits.filter((d) => d.total_duration_minutes > 0).length)} mnt`
                  : "0 mnt"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Date & Filter */}
      <div className="bg-white rounded-xl border border-admin-border p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="text"
            placeholder="Cari token atau asal daerah..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
          <div className="relative flex-1 sm:flex-none">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-40 pl-10 pr-3 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest"
            />
            {dateFilter && (
              <button
                onClick={() => {
                  setDateFilter("");
                  setCurrentPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex bg-admin-bg p-1 rounded-lg border border-admin-border">
            {[
              { value: "all", label: "Semua" },
              { value: "ongoing", label: "Berlangsung" },
              { value: "completed", label: "Selesai" },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setFilterStatus(tab.value);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${filterStatus === tab.value ? "bg-forest text-white shadow-soft" : "text-text-secondary hover:text-text-primary hover:bg-white"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-admin-border overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-admin-border bg-admin-bg/50">
                <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Token Sesi
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden lg:table-cell">
                  Asal Daerah
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden md:table-cell">
                  Rombongan
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell">
                  Check-in
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell">
                  Durasi
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden md:table-cell">
                  Rating
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Status
                </th>
                <th className="text-right text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 text-forest animate-spin mx-auto mb-2" />
                    <p className="text-sm text-text-secondary">
                      Memuat data...
                    </p>
                  </td>
                </tr>
              ) : paginatedVisits.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="w-12 h-12 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-3">
                      <Users className="w-5 h-5 text-text-secondary" />
                    </div>
                    <p className="text-sm font-medium text-text-primary">
                      Tidak ada data pengunjung
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      Coba ubah filter atau kata kunci pencarian.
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
                      className="border-b border-admin-border last:border-0 hover:bg-admin-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono font-semibold text-text-primary bg-admin-bg px-2 py-1 rounded border border-admin-border">
                            {visit.session_token?.slice(0, 12)}...
                          </code>
                          <button
                            onClick={() => copyToken(visit.session_token)}
                            className="p-1 rounded hover:bg-admin-hover text-text-secondary hover:text-forest transition-colors"
                            title="Salin token"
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
                        <div className="flex items-center gap-1.5 text-sm text-text-secondary">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate max-w-[180px]">
                            {visit.origin_region || "-"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell text-center">
                        <div className="inline-flex items-center gap-1.5 text-sm text-text-primary">
                          <User className="w-3.5 h-3.5 text-text-secondary" />
                          {visit.group_size}
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden sm:table-cell">
                        <div className="text-sm">
                          <p className="text-text-primary font-medium">
                            {formatDate(visit.start_time)}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {formatTime(visit.start_time)}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden sm:table-cell text-center">
                        <span
                          className={`text-sm font-semibold ${visit.status === "ongoing" ? "text-status-success" : "text-text-primary"}`}
                        >
                          {visit.status === "ongoing" ? (
                            <span className="inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />
                              Aktif
                            </span>
                          ) : (
                            `${visit.total_duration_minutes} mnt`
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
                              ? "Berlangsung"
                              : "Selesai"
                          }
                          variant={
                            visit.status === "ongoing" ? "success" : "default"
                          }
                        />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openDetail(visit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest/5 hover:bg-forest/10 text-forest text-xs font-semibold transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Detail & Peta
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
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-admin-border bg-white gap-3">
            <p className="text-xs text-text-secondary">
              Menampilkan{" "}
              <span className="font-medium text-text-primary">
                {(currentPage - 1) * itemsPerPage + 1}
              </span>{" "}
              -{" "}
              <span className="font-medium text-text-primary">
                {Math.min(currentPage * itemsPerPage, filteredVisits.length)}
              </span>{" "}
              dari{" "}
              <span className="font-medium text-text-primary">
                {filteredVisits.length}
              </span>{" "}
              pengunjung
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border text-sm font-medium text-text-secondary hover:bg-admin-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Sebelumnya
              </button>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border text-sm font-medium text-text-secondary hover:bg-admin-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==========================================
          MODAL DETAIL UNIFIED (Lengkap + Peta Rute)
      ========================================== */}
      <Modal
        isOpen={!!selectedVisit}
        onClose={closeDetail}
        title={`Detail Kunjungan #${String(selectedVisit?.id).padStart(4, "0")}`}
        size="lg"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-forest animate-spin" />
          </div>
        ) : visitDetail ? (
          <div className="space-y-6">
            {/* Info Grid Lengkap */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Token Sesi
                </p>
                <code className="text-xs font-mono text-text-primary break-all">
                  {visitDetail.session_token}
                </code>
              </div>
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Asal Daerah
                </p>
                <p className="text-sm text-text-primary font-medium">
                  {visitDetail.origin_region || "-"}
                </p>
              </div>
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Jumlah Rombongan
                </p>
                <p className="text-sm text-text-primary font-medium">
                  {visitDetail.group_size} orang
                </p>
              </div>
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Check-in
                </p>
                <p className="text-sm text-text-primary font-medium">
                  {formatDateTime(visitDetail.start_time)}
                </p>
              </div>
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Check-out
                </p>
                <p className="text-sm text-text-primary font-medium">
                  {visitDetail.end_time
                    ? formatDateTime(visitDetail.end_time)
                    : "Belum check-out"}
                </p>
              </div>
              <div className="bg-admin-bg rounded-lg p-3">
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Total Durasi
                </p>
                <p className="text-sm text-text-primary font-bold">
                  {visitDetail.status === "ongoing" ? (
                    <span className="text-status-success">
                      Sedang berlangsung
                    </span>
                  ) : (
                    `${visitDetail.total_duration_minutes} menit`
                  )}
                </p>
              </div>
            </div>

            {/* Feedback */}
            {visitDetail.feedback && (
              <div className="bg-sand/5 border border-sand/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-4 h-4 text-sand" />
                  <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider">
                    Feedback Pengunjung
                  </p>
                  <div className="ml-auto">
                    {renderStars(visitDetail.feedback.rating)}
                  </div>
                </div>
                {visitDetail.feedback.comments ? (
                  <p className="text-sm text-text-primary italic">
                    "{visitDetail.feedback.comments}"
                  </p>
                ) : (
                  <p className="text-sm text-text-secondary italic">
                    Tidak ada komentar tertulis.
                  </p>
                )}
              </div>
            )}

            {/* Route Status Banner */}
            {(() => {
              const routeStatus = getRouteStatus(visitDetail.activities);
              const isSuccess = routeStatus.status === "success";
              const isWarning = routeStatus.status === "warning";
              return (
                <div
                  className={`rounded-lg p-4 flex items-start gap-3 ${isSuccess ? "bg-status-success/10 border border-status-success/30" : isWarning ? "bg-status-warning/10 border border-status-warning/30" : "bg-admin-bg border border-admin-border"}`}
                >
                  {isSuccess ? (
                    <CheckCircle className="w-5 h-5 text-status-success flex-shrink-0 mt-0.5" />
                  ) : isWarning ? (
                    <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-text-secondary flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p
                      className={`text-sm font-semibold ${isSuccess ? "text-status-success" : isWarning ? "text-status-warning" : "text-text-secondary"}`}
                    >
                      {isSuccess
                        ? "On Track ✅"
                        : isWarning
                          ? "Perhatian ⚠️"
                          : "Info ℹ️"}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {routeStatus.message}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* PETA RUTE PERJALANAN */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Navigation className="w-4 h-4 text-forest" />
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider">
                  Peta Alur Perjalanan
                </p>
              </div>
              {(() => {
                const activities = visitDetail.activities || [];
                const validActivities = activities.filter(
                  (a) => a.latitude && a.longitude,
                );
                if (validActivities.length === 0) {
                  return (
                    <div className="h-[300px] bg-admin-bg rounded-xl border border-admin-border flex items-center justify-center">
                      <div className="text-center">
                        <MapPin className="w-8 h-8 text-text-secondary mx-auto mb-2" />
                        <p className="text-sm text-text-secondary">
                          Tidak ada data koordinat untuk ditampilkan di peta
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
                  <div className="h-[350px] rounded-xl border border-admin-border overflow-hidden relative z-0">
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
                              <p className="font-semibold text-sm text-text-primary">
                                {act.destination_name}
                              </p>
                              <p className="text-xs text-text-secondary">
                                Tiba: {formatTime(act.arrival_time)}
                              </p>
                              {act.duration_minutes > 0 && (
                                <p className="text-xs font-semibold text-forest mt-1">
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
                                📍 Posisi Saat Ini
                              </p>
                              <p className="text-xs text-text-secondary mt-1">
                                {currentActivity?.destination_name}
                              </p>
                            </div>
                          </Popup>
                        </Marker>
                      )}
                    </MapContainer>
                    <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur p-2.5 rounded-lg shadow-soft border border-admin-border z-[1000]">
                      <p className="text-[10px] font-semibold text-text-primary mb-1.5">
                        Legenda
                      </p>
                      <div className="space-y-1 text-[10px] text-text-secondary">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C75B55]"></span>{" "}
                          Posisi Saat Ini
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#36845B]"></span>{" "}
                          Lokasi Terakhir
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#183D32]"></span>{" "}
                          Lokasi Dikunjungi
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-0.5 bg-[#36845B] border-dashed"></span>{" "}
                          Rute Dilalui
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Timeline Aktivitas */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Route className="w-4 h-4 text-forest" />
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider">
                  Rute Perjalanan ({visitDetail.activities.length} lokasi)
                </p>
              </div>
              {visitDetail.activities.length === 0 ? (
                <div className="text-center py-8 bg-admin-bg rounded-lg">
                  <MapPin className="w-8 h-8 text-text-secondary mx-auto mb-2" />
                  <p className="text-sm text-text-secondary">
                    Belum ada aktivitas tercatat
                  </p>
                </div>
              ) : (
                <div className="relative pl-6 space-y-4">
                  <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-admin-border" />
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
                          className={`absolute -left-[22px] top-1 w-5 h-5 rounded-full border-2 border-white shadow-sm flex items-center justify-center ${idx === 0 ? "bg-status-success" : idx === visitDetail.activities.length - 1 ? "bg-status-danger" : "bg-forest"}`}
                        >
                          <span className="text-[9px] font-bold text-white">
                            {idx + 1}
                          </span>
                        </div>
                        <div className="bg-admin-bg rounded-lg p-3 border border-admin-border">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="text-sm font-semibold text-text-primary">
                              {activity.destination_name}
                            </h4>
                            {activity.duration_minutes > 0 && (
                              <span className="text-xs font-semibold text-forest bg-forest/10 px-2 py-0.5 rounded">
                                {activity.duration_minutes} mnt
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-text-secondary">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Tiba:{" "}
                              {formatTime(activity.arrival_time)}
                            </span>
                            {activity.departure_time && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> Keluar:{" "}
                                {formatTime(activity.departure_time)}
                              </span>
                            )}
                            {!activity.departure_time &&
                              visitDetail.status === "ongoing" && (
                                <span className="flex items-center gap-1 text-status-success">
                                  <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />{" "}
                                  Sedang di lokasi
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
