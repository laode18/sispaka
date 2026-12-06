import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  Calendar,
  Filter,
  Eye,
  FileSpreadsheet,
  FileImage,
  CheckCircle,
  Clock,
  Users,
  MapPin,
  Brain,
  Search,
  Loader2,
  Printer,
  Archive,
  BarChart3,
  Info,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import { adminAPI } from "../../services/api";

const REPORT_TYPES = [
  {
    id: "visits",
    name: "Laporan Kunjungan",
    description:
      "Riwayat check-in/out, durasi, rating, dan feedback pengunjung.",
    icon: Users,
    iconBg: "bg-forest/10",
    fields: [
      "Token Sesi",
      "Asal Daerah",
      "Rombongan",
      "Check-in",
      "Check-out",
      "Durasi",
      "Rating",
      "Feedback",
    ],
  },
  {
    id: "destinations",
    name: "Laporan Destinasi",
    description:
      "Statistik kunjungan, durasi rata-rata, dan tingkat kepadatan per gua.",
    icon: MapPin,
    iconBg: "bg-status-info/10",
    fields: [
      "Nama Destinasi",
      "Total Kunjungan",
      "Rata-rata Durasi",
      "Kapasitas",
      "Tekanan",
      "Status",
    ],
  },
  {
    id: "analytics",
    name: "Laporan Analisis",
    description:
      "Tren kunjungan, pola rute, jam sibuk, dan distribusi pengunjung.",
    icon: BarChart3,
    iconBg: "bg-sand/10",
    fields: [
      "Periode",
      "Total Pengunjung",
      "Rata-rata Harian",
      "Jam Puncak",
      "Rute Populer",
      "Tren",
    ],
  },
  {
    id: "predictions",
    name: "Laporan Prediksi AI",
    description:
      "Hasil prediksi jumlah pengunjung, kepadatan, dan akurasi model.",
    icon: Brain,
    iconBg: "bg-status-warning/10",
    fields: [
      "Tanggal",
      "Prediksi",
      "Aktual",
      "Akurasi",
      "Confidence",
      "Kepadatan",
    ],
  },
];

const FORMAT_CONFIG = {
  CSV: {
    icon: FileSpreadsheet,
    color: "text-status-success",
    bg: "bg-status-success/10",
  },
  Excel: {
    icon: FileSpreadsheet,
    color: "text-status-success",
    bg: "bg-status-success/10",
  },
  PDF: {
    icon: FileImage,
    color: "text-status-danger",
    bg: "bg-status-danger/10",
  },
};

const AdminReports = () => {
  const [selectedType, setSelectedType] = useState("visits");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [searchHistory, setSearchHistory] = useState("");

  const [visits, setVisits] = useState([]);
  const [loadingVisits, setLoadingVisits] = useState(true);
  const [downloadHistory, setDownloadHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [recordCounts, setRecordCounts] = useState({
    visits: 0,
    destinations: 0,
    analytics: 0,
    predictions: 0,
  });
  const [loadingCounts, setLoadingCounts] = useState(true);

  const selectedReport = REPORT_TYPES.find((r) => r.id === selectedType);

  // ---------- Filter periode ----------
  const periodLabel =
    dateFrom && dateTo ? `${dateFrom} s/d ${dateTo}` : "Semua waktu";

  const inRange = (iso) => {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    if (dateFrom && t < new Date(`${dateFrom}T00:00:00`).getTime())
      return false;
    if (dateTo && t > new Date(`${dateTo}T23:59:59`).getTime()) return false;
    return true;
  };

  const filteredVisits =
    dateFrom || dateTo ? visits.filter((v) => inRange(v.start_time)) : visits;
  const previewData = filteredVisits.slice(0, 5);

  const getRecordCount = (type) => {
    if (type === "visits") return filteredVisits.length;
    return recordCounts[type] || 0;
  };

  const fetchRecordCounts = async () => {
    setLoadingCounts(true);
    try {
      const [visitsRes, destRes, trendsRes, hourlyRes, routesRes] =
        await Promise.all([
          adminAPI.getVisits(),
          adminAPI.getDestDistribution(),
          adminAPI.getAnalyticsTrends(30),
          adminAPI.getHourlyPattern(),
          adminAPI.getPopularRoutes(10),
        ]);

      const visitsData = visitsRes.data || [];
      const destData = destRes.data || [];
      const trendsData = trendsRes.data || [];
      const hourlyData = hourlyRes.data || [];
      const routesData = (routesRes.data || []).filter((r) => r.count > 0);

      setRecordCounts({
        visits: visitsData.length,
        destinations: destData.length,
        analytics: trendsData.length + hourlyData.length + routesData.length,
        predictions: trendsData.length,
      });
    } catch (error) {
      console.error("Gagal memuat jumlah record:", error);
    } finally {
      setLoadingCounts(false);
    }
  };

  useEffect(() => {
    const fetchPreviewData = async () => {
      try {
        const res = await adminAPI.getVisits();
        setVisits(res.data || []);
      } catch (error) {
        console.error("Gagal memuat data preview:", error);
      } finally {
        setLoadingVisits(false);
      }
    };
    fetchPreviewData();
    fetchRecordCounts();
  }, []);

  useEffect(() => {
    const fetchDownloadHistory = async () => {
      try {
        const res = await adminAPI.getDownloadHistory();
        setDownloadHistory(res.data || []);
      } catch (error) {
        console.error("Gagal memuat riwayat unduhan:", error);
      } finally {
        setLoadingHistory(false);
      }
    };
    fetchDownloadHistory();
  }, []);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      toast.success(`Laporan "${selectedReport.name}" berhasil dibuat!`);
      setIsPreviewOpen(true);
    }, 1500);
  };

  // ---------- Penyusun data laporan per tipe ----------
  const buildSections = async (type) => {
    const days =
      dateFrom && dateTo
        ? Math.max(
            1,
            Math.ceil((new Date(dateTo) - new Date(dateFrom)) / 864e5),
          )
        : 30;

    if (type === "visits") {
      const rows = filteredVisits.map((v) => ({
        "Token Sesi": v.session_token,
        "Asal Daerah": v.origin_region || "-",
        Rombongan: v.group_size,
        "Check-in": v.start_time
          ? new Date(v.start_time).toLocaleString("id-ID")
          : "-",
        "Check-out": v.end_time
          ? new Date(v.end_time).toLocaleString("id-ID")
          : "Belum check-out",
        "Durasi (Menit)": v.total_duration_minutes || 0,
        Rating: v.feedback?.rating ? `${v.feedback.rating} / 5` : "-",
        Feedback: v.feedback?.comments || "-",
      }));
      return [{ name: "Kunjungan", rows }];
    }

    if (type === "destinations") {
      const { data } = await adminAPI.getDestDistribution();
      return [
        {
          name: "Destinasi",
          rows: (data || []).map((d) => ({
            "Nama Destinasi": d.name,
            "Jumlah Kunjungan": d.value,
            Persentase: `${d.percentage}%`,
          })),
        },
      ];
    }

    if (type === "analytics") {
      const [t, h, r] = await Promise.all([
        adminAPI.getAnalyticsTrends(days),
        adminAPI.getHourlyPattern(),
        adminAPI.getPopularRoutes(10),
      ]);
      return [
        {
          name: "Tren Kunjungan",
          title: "Tren Kunjungan",
          rows: (t.data || []).map((x) => ({
            Tanggal: x.date,
            "Pengunjung Aktual": x.actual ?? 0,
          })),
        },
        {
          name: "Jam Sibuk",
          title: "Pola Jam Kunjungan",
          rows: (h.data || []).map((x) => ({
            Jam: x.hour,
            "Jumlah Pengunjung": x.visitors,
          })),
        },
        {
          name: "Rute Populer",
          title: "Rute Populer",
          rows: (r.data || [])
            .filter((x) => x.count > 0)
            .map((x) => ({
              Peringkat: x.rank,
              Rute: x.route,
              "Jumlah Sesi": x.count,
              Persentase: `${x.percentage}%`,
            })),
        },
      ];
    }

    // predictions
    const { data } = await adminAPI.getAnalyticsTrends(days);
    return [
      {
        name: "Prediksi AI",
        rows: (data || []).map((x) => ({
          Tanggal: x.date,
          Prediksi: x.predicted ?? 0,
          Aktual: x.actual ?? 0,
          "Akurasi (%)": x.actual
            ? Math.max(
                0,
                100 - (Math.abs(x.predicted - x.actual) / x.actual) * 100,
              ).toFixed(1)
            : "-",
          "Batas Bawah": x.lower ?? 0,
          "Batas Atas": x.upper ?? 0,
        })),
      },
    ];
  };

  const handleExport = async (format, type = selectedType) => {
    try {
      // Hanya memuat library berat ini saat tombol diklik
      const { exportToExcel, exportToCSV, exportToPDF } =
        await import("../../utils/exportUtils");

      const report = REPORT_TYPES.find((r) => r.id === type);
      const today = new Date().toISOString().split("T")[0];
      const filename = `Laporan_${report.name
        .replace("Laporan ", "")
        .replace(/\s+/g, "_")}_${today}`;

      const sections = (await buildSections(type)).filter(
        (s) => s.rows.length > 0,
      );
      if (sections.length === 0) {
        toast.warning("Tidak ada data pada periode yang dipilih.");
        return;
      }

      const options = {
        title: report.name,
        sections,
        meta: [
          ["Jenis Laporan", report.name],
          ["Periode", periodLabel],
        ],
      };

      let fileSize;
      if (format === "Excel") {
        fileSize = await exportToExcel(null, filename, options);
      } else if (format === "PDF") {
        fileSize = exportToPDF(null, filename, report.name, options);
      } else {
        fileSize = exportToCSV(sections[0].rows, filename);
      }

      // Catat riwayat hanya jika ekspor berhasil
      await adminAPI.logDownload({
        report_type: type,
        report_name: filename,
        format: format,
        file_size: fileSize,
      });

      toast.success(`Laporan ${format} berhasil diunduh.`);

      const res = await adminAPI.getDownloadHistory();
      setDownloadHistory(res.data || []);
    } catch (error) {
      console.error("Gagal mengekspor laporan:", error);
      toast.error(error.message || "Gagal mengekspor laporan.");
    }
  };

  const handlePrint = () => {
    window.print();
    toast.success("Membuka dialog cetak...");
  };

  const filteredHistory = downloadHistory.filter((h) =>
    h.report_name.toLowerCase().includes(searchHistory.toLowerCase()),
  );

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div>
      <PageHeader
        title="Laporan"
        description="Buat, preview, dan ekspor laporan kawasan dalam berbagai format."
        breadcrumb={[{ label: "Manajemen" }, { label: "Laporan" }]}
        action={
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText
              className={`w-4 h-4 ${isGenerating ? "animate-pulse" : ""}`}
            />
            {isGenerating ? "Membuat Laporan..." : "Buat Laporan"}
          </button>
        }
      />

      {/* Report Type Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        {REPORT_TYPES.map((report, idx) => {
          const Icon = report.icon;
          const isSelected = selectedType === report.id;
          return (
            <motion.button
              key={report.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSelectedType(report.id)}
              className={`text-left p-5 rounded-xl border-2 transition-all duration-200 ${
                isSelected
                  ? "border-forest bg-forest/5 shadow-soft"
                  : "border-admin-border bg-white hover:border-sage/40 hover:shadow-soft"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-11 h-11 rounded-lg ${report.iconBg} flex items-center justify-center`}
                >
                  <Icon
                    className={`w-5 h-5 ${report.id === "visits" ? "text-forest" : report.id === "destinations" ? "text-status-info" : report.id === "analytics" ? "text-sand" : "text-status-warning"}`}
                  />
                </div>
                {isSelected && <CheckCircle className="w-5 h-5 text-forest" />}
              </div>
              <h3 className="font-heading font-semibold text-text-primary text-sm mb-1">
                {report.name}
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed line-clamp-2 mb-3">
                {report.description}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-admin-border">
                <span className="text-[10px] text-text-secondary uppercase tracking-wider">
                  Records
                </span>
                <span className="text-xs font-bold text-text-primary">
                  {loadingCounts && report.id !== "visits" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    getRecordCount(report.id).toLocaleString()
                  )}
                </span>
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Filter Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-xl border border-admin-border p-5 mb-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-text-primary text-sm">
            Filter Periode Laporan
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Tanggal Mulai
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Tanggal Akhir
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Quick Period
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: "7H", days: 7 },
                { label: "30H", days: 30 },
                { label: "3B", days: 90 },
                { label: "1T", days: 365 },
              ].map((period) => (
                <button
                  key={period.days}
                  onClick={() => {
                    const end = new Date();
                    const start = new Date();
                    start.setDate(start.getDate() - period.days);
                    setDateFrom(start.toISOString().split("T")[0]);
                    setDateTo(end.toISOString().split("T")[0]);
                  }}
                  className="px-2 py-2 rounded-lg bg-admin-bg hover:bg-forest/5 border border-admin-border hover:border-forest/30 text-xs font-medium text-text-secondary hover:text-forest transition-colors"
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-admin-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-lg ${selectedReport.iconBg} flex items-center justify-center`}
            >
              <selectedReport.icon
                className={`w-5 h-5 ${selectedType === "visits" ? "text-forest" : selectedType === "destinations" ? "text-status-info" : selectedType === "analytics" ? "text-sand" : "text-status-warning"}`}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">
                {selectedReport.name}
              </p>
              <p className="text-xs text-text-secondary">
                {loadingCounts && selectedType !== "visits" ? (
                  <Loader2 className="w-3 h-3 animate-spin inline mr-1" />
                ) : (
                  getRecordCount(selectedType).toLocaleString()
                )}{" "}
                records • {selectedReport.fields.length} kolom
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-admin-bg hover:bg-forest/5 border border-admin-border text-text-primary text-sm font-medium transition-colors"
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              {isGenerating ? "Memproses..." : "Generate"}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Export Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-xl border border-admin-border p-5 mb-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Download className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-text-primary text-sm">
            Opsi Ekspor
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              format: "CSV",
              name: "Comma Separated Values",
              desc: "Cocok untuk Excel, Google Sheets, dan analisis data.",
              icon: FileSpreadsheet,
              color: "text-status-success",
              bg: "bg-status-success/10",
            },
            {
              format: "Excel",
              name: "Microsoft Excel (.xlsx)",
              desc: "Format spreadsheet dengan formatting dan multiple sheet.",
              icon: FileSpreadsheet,
              color: "text-status-success",
              bg: "bg-status-success/10",
            },
            {
              format: "PDF",
              name: "Portable Document Format",
              desc: "Cocok untuk presentasi, arsip, dan pencetakan resmi.",
              icon: FileImage,
              color: "text-status-danger",
              bg: "bg-status-danger/10",
            },
          ].map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <motion.button
                key={opt.format}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + idx * 0.05 }}
                onClick={() => handleExport(opt.format)}
                className="text-left p-4 rounded-lg border border-admin-border hover:border-forest/40 hover:shadow-soft transition-all group"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg ${opt.bg} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}
                  >
                    <Icon className={`w-5 h-5 ${opt.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-semibold text-text-primary">
                        {opt.format}
                      </h4>
                      <span className="text-[10px] text-text-secondary">
                        {opt.name}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {opt.desc}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2 pt-4 border-t border-admin-border">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-admin-bg hover:bg-forest/5 border border-admin-border text-text-secondary hover:text-forest text-sm font-medium transition-colors"
          >
            <Printer className="w-4 h-4" /> Cetak Langsung
          </button>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary ml-auto">
            <Info className="w-3.5 h-3.5" />
            <span>
              Excel dan PDF menyertakan header, timestamp, dan metadata laporan.
            </span>
          </div>
        </div>
      </motion.div>

      {/* Download History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white rounded-xl border border-admin-border overflow-hidden"
      >
        <div className="p-5 border-b border-admin-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-forest" />
            <h3 className="font-heading font-semibold text-text-primary text-sm">
              Riwayat Unduhan
            </h3>
            <span className="text-[10px] font-semibold text-status-info bg-status-info/10 px-2 py-0.5 rounded-md">
              {downloadHistory.length}
            </span>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="text"
              placeholder="Cari laporan..."
              value={searchHistory}
              onChange={(e) => setSearchHistory(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-forest animate-spin" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-12 h-12 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-3">
                <Archive className="w-5 h-5 text-text-secondary" />
              </div>
              <p className="text-sm font-medium text-text-primary">
                Belum ada riwayat unduhan
              </p>
              <p className="text-xs text-text-secondary mt-1">
                Laporan yang Anda unduh akan muncul di sini.
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-admin-border bg-admin-bg/50">
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                    Nama Laporan
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden md:table-cell">
                    Tipe
                  </th>
                  <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                    Format
                  </th>
                  <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell">
                    Ukuran
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden lg:table-cell">
                    Tanggal
                  </th>
                  <th className="text-right text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item, idx) => {
                  const fmtConfig =
                    FORMAT_CONFIG[item.format] || FORMAT_CONFIG.Excel;
                  const FmtIcon = fmtConfig.icon;
                  return (
                    <motion.tr
                      key={item.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b border-admin-border last:border-0 hover:bg-admin-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-text-secondary flex-shrink-0" />
                          <span className="text-sm font-medium text-text-primary truncate max-w-[240px]">
                            {item.report_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell">
                        <span className="text-xs text-text-secondary capitalize">
                          {REPORT_TYPES.find((r) => r.id === item.report_type)
                            ?.name || item.report_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${fmtConfig.bg} ${fmtConfig.color}`}
                        >
                          <FmtIcon className="w-3 h-3" />
                          {item.format}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center hidden sm:table-cell">
                        <span className="text-xs font-medium text-text-primary">
                          {item.file_size || "-"}
                        </span>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(item.downloaded_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() =>
                              handleExport(item.format, item.report_type)
                            }
                            className="p-2 rounded-lg text-text-secondary hover:text-forest hover:bg-forest/5 transition-colors"
                            title="Download ulang"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>

      {/* Modal Preview */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={`Preview: ${selectedReport.name}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-admin-bg rounded-lg p-4 border border-admin-border">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Tipe Laporan
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {selectedReport.name}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Periode
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {periodLabel}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Total Records
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {getRecordCount(selectedType).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Generated
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {new Date().toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Preview Data (5 records pertama)
            </p>
            <div className="border border-admin-border rounded-lg overflow-hidden">
              {loadingVisits ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-forest animate-spin" />
                </div>
              ) : previewData.length === 0 ? (
                <div className="text-center py-8 text-sm text-text-secondary">
                  Belum ada data kunjungan untuk ditampilkan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-admin-bg border-b border-admin-border">
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Token
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Asal
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Rombongan
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Check-in
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Check-out
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Durasi
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary uppercase tracking-wider">
                          Rating
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-admin-border last:border-0 hover:bg-admin-hover/50"
                        >
                          <td className="px-3 py-2 font-mono text-text-primary">
                            {row.session_token?.slice(0, 12)}...
                          </td>
                          <td className="px-3 py-2 text-text-secondary">
                            {row.origin_region || "-"}
                          </td>
                          <td className="px-3 py-2 text-center text-text-primary">
                            {row.group_size}
                          </td>
                          <td className="px-3 py-2 text-text-secondary">
                            {formatDateTime(row.start_time)}
                          </td>
                          <td className="px-3 py-2 text-text-secondary">
                            {row.end_time ? formatDateTime(row.end_time) : "-"}
                          </td>
                          <td className="px-3 py-2 text-center font-medium text-text-primary">
                            {row.total_duration_minutes || 0} mnt
                          </td>
                          <td className="px-3 py-2 text-center">
                            {row.feedback?.rating
                              ? `${row.feedback.rating} ⭐`
                              : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <p className="text-[10px] text-text-secondary mt-2 flex items-center gap-1">
              <Info className="w-3 h-3" /> Ini adalah preview dari data real
              database. Data lengkap akan disertakan saat diekspor.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-3 border-t border-admin-border">
            <button
              onClick={() => {
                handleExport("CSV");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-success/10 text-status-success text-sm font-semibold hover:bg-status-success/20 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={() => {
                handleExport("Excel");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-success/10 text-status-success text-sm font-semibold hover:bg-status-success/20 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
            <button
              onClick={() => {
                handleExport("PDF");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-danger/10 text-status-danger text-sm font-semibold hover:bg-status-danger/20 transition-colors"
            >
              <FileImage className="w-4 h-4" /> Export PDF
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminReports;
