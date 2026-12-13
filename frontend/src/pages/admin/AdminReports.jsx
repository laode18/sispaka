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
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminReports = () => {
  const { language } = useAppSettings();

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

  const REPORT_TYPES = [
    {
      id: "visits",
      name: t("adminReports", "typeVisitsName", language),
      description: t("adminReports", "typeVisitsDesc", language),
      icon: Users,
      iconBg: "bg-forest/10 dark:bg-forest/20",
      fieldsCount: 8,
    },
    {
      id: "destinations",
      name: t("adminReports", "typeDestName", language),
      description: t("adminReports", "typeDestDesc", language),
      icon: MapPin,
      iconBg: "bg-status-info/10 dark:bg-status-info/20",
      fieldsCount: 6,
    },
    {
      id: "analytics",
      name: t("adminReports", "typeAnalyticsName", language),
      description: t("adminReports", "typeAnalyticsDesc", language),
      icon: BarChart3,
      iconBg: "bg-sand/10 dark:bg-sand/20",
      fieldsCount: 6,
    },
    {
      id: "predictions",
      name: t("adminReports", "typePredName", language),
      description: t("adminReports", "typePredDesc", language),
      icon: Brain,
      iconBg: "bg-status-warning/10 dark:bg-status-warning/20",
      fieldsCount: 6,
    },
  ];

  const FORMAT_CONFIG = {
    CSV: {
      icon: FileSpreadsheet,
      color: "text-status-success",
      bg: "bg-status-success/10 dark:bg-status-success/20",
    },
    Excel: {
      icon: FileSpreadsheet,
      color: "text-status-success",
      bg: "bg-status-success/10 dark:bg-status-success/20",
    },
    PDF: {
      icon: FileImage,
      color: "text-status-danger",
      bg: "bg-status-danger/10 dark:bg-status-danger/20",
    },
  };

  const selectedReport = REPORT_TYPES.find((r) => r.id === selectedType);

  const periodLabel =
    dateFrom && dateTo
      ? `${dateFrom} s/d ${dateTo}`
      : t("adminReports", "allTime", language);

  const inRange = (iso) => {
    if (!iso) return false;
    const tDate = new Date(iso).getTime();
    if (dateFrom && tDate < new Date(`${dateFrom}T00:00:00`).getTime())
      return false;
    if (dateTo && tDate > new Date(`${dateTo}T23:59:59`).getTime())
      return false;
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
      toast.success(
        `${t("adminReports", "typeVisitsName", language)} "${selectedReport.name}" ${t("adminReports", "exportSuccess", language).replace("Laporan ", "").replace("berhasil diunduh.", "berhasil dibuat!")}`,
      );
      setIsPreviewOpen(true);
    }, 1500);
  };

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
          ? new Date(v.start_time).toLocaleString(
              language === "id" ? "id-ID" : "en-US",
            )
          : "-",
        "Check-out": v.end_time
          ? new Date(v.end_time).toLocaleString(
              language === "id" ? "id-ID" : "en-US",
            )
          : "-",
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
      const [tData, h, r] = await Promise.all([
        adminAPI.getAnalyticsTrends(days),
        adminAPI.getHourlyPattern(),
        adminAPI.getPopularRoutes(10),
      ]);
      return [
        {
          name: "Tren Kunjungan",
          title: "Tren Kunjungan",
          rows: (tData.data || []).map((x) => ({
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
      const { exportToExcel, exportToCSV, exportToPDF } =
        await import("../../utils/exportUtils");

      const report = REPORT_TYPES.find((r) => r.id === type);
      const today = new Date().toISOString().split("T")[0];
      const filename = `Laporan_${report.name.replace("Laporan ", "").replace(/\s+/g, "_")}_${today}`;

      const sections = (await buildSections(type)).filter(
        (s) => s.rows.length > 0,
      );
      if (sections.length === 0) {
        toast.warning(t("adminReports", "noPeriodData", language));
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

      await adminAPI.logDownload({
        report_type: type,
        report_name: filename,
        format: format,
        file_size: fileSize,
      });

      toast.success(t("adminReports", "exportSuccess", language));

      const res = await adminAPI.getDownloadHistory();
      setDownloadHistory(res.data || []);
    } catch (error) {
      console.error("Gagal mengekspor laporan:", error);
      toast.error(error.message || t("adminReports", "exportFail", language));
    }
  };

  const handlePrint = () => {
    window.print();
    toast.success(t("adminReports", "printToast", language));
  };

  const filteredHistory = downloadHistory.filter((h) =>
    h.report_name.toLowerCase().includes(searchHistory.toLowerCase()),
  );

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleString(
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

  return (
    <div>
      <PageHeader
        title={t("adminReports", "title", language)}
        description={t("adminReports", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupManagement", language) },
          { label: t("adminReports", "title", language) },
        ]}
        action={
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft disabled:opacity-50 disabled:cursor-not-allowed duration-300"
          >
            <FileText
              className={`w-4 h-4 ${isGenerating ? "animate-pulse" : ""}`}
            />
            {isGenerating
              ? t("adminReports", "creatingBtn", language)
              : t("adminReports", "createBtn", language)}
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
                  ? "border-forest dark:border-sand bg-forest/5 dark:bg-forest/10 shadow-soft"
                  : "border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-sage/40 dark:hover:border-sage/60 hover:shadow-soft"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-11 h-11 rounded-lg ${report.iconBg} flex items-center justify-center transition-colors duration-300`}
                >
                  <Icon
                    className={`w-5 h-5 ${report.id === "visits" ? "text-forest dark:text-sand" : report.id === "destinations" ? "text-status-info" : report.id === "analytics" ? "text-sand" : "text-status-warning"}`}
                  />
                </div>
                {isSelected && (
                  <CheckCircle className="w-5 h-5 text-forest dark:text-sand" />
                )}
              </div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm mb-1 transition-colors duration-300">
                {report.name}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed line-clamp-2 mb-3 transition-colors duration-300">
                {report.description}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                <span className="text-[10px] text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                  {t("adminReports", "records", language)}
                </span>
                <span className="text-xs font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {loadingCounts && report.id !== "visits" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    getRecordCount(report.id).toLocaleString(
                      language === "id" ? "id-ID" : "en-US",
                    )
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
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-5 mb-6 transition-colors duration-300"
      >
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-forest dark:text-sand" />
          <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm transition-colors duration-300">
            {t("adminReports", "filterTitle", language)}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminReports", "startDate", language)}
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminReports", "endDate", language)}
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminReports", "quickPeriod", language)}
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
                  className="px-2 py-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-forest/5 dark:hover:bg-forest/20 border border-admin-border dark:border-gray-600 hover:border-forest/30 dark:hover:border-forest/50 text-xs font-medium text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-300"
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-admin-border dark:border-gray-700 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-lg ${selectedReport.iconBg} flex items-center justify-center transition-colors duration-300`}
            >
              <selectedReport.icon
                className={`w-5 h-5 ${selectedType === "visits" ? "text-forest dark:text-sand" : selectedType === "destinations" ? "text-status-info" : selectedType === "analytics" ? "text-sand" : "text-status-warning"}`}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {selectedReport.name}
              </p>
              <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {loadingCounts && selectedType !== "visits" ? (
                  <Loader2 className="w-3 h-3 animate-spin inline mr-1" />
                ) : (
                  getRecordCount(selectedType).toLocaleString(
                    language === "id" ? "id-ID" : "en-US",
                  )
                )}{" "}
                {t("adminReports", "recordsUnit", language)} •{" "}
                {selectedReport.fieldsCount}{" "}
                {t("adminReports", "colsUnit", language)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-forest/5 dark:hover:bg-forest/20 border border-admin-border dark:border-gray-600 text-text-primary dark:text-gray-100 text-sm font-medium transition-colors duration-300"
            >
              <Eye className="w-4 h-4" />{" "}
              {t("adminReports", "preview", language)}
            </button>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              {isGenerating
                ? t("adminReports", "creatingBtn", language)
                : t("adminReports", "generate", language)}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Export Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-5 mb-6 transition-colors duration-300"
      >
        <div className="flex items-center gap-2 mb-4">
          <Download className="w-4 h-4 text-forest dark:text-sand" />
          <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm transition-colors duration-300">
            {t("adminReports", "exportOptions", language)}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              format: "CSV",
              name: "Comma Separated Values",
              desc: t("adminReports", "csvDesc", language),
              icon: FileSpreadsheet,
              color: "text-status-success",
              bg: "bg-status-success/10 dark:bg-status-success/20",
            },
            {
              format: "Excel",
              name: "Microsoft Excel (.xlsx)",
              desc: t("adminReports", "excelDesc", language),
              icon: FileSpreadsheet,
              color: "text-status-success",
              bg: "bg-status-success/10 dark:bg-status-success/20",
            },
            {
              format: "PDF",
              name: "Portable Document Format",
              desc: t("adminReports", "pdfDesc", language),
              icon: FileImage,
              color: "text-status-danger",
              bg: "bg-status-danger/10 dark:bg-status-danger/20",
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
                className="text-left p-4 rounded-lg border border-admin-border dark:border-gray-700 hover:border-forest/40 dark:hover:border-forest/60 hover:shadow-soft transition-all group duration-300"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg ${opt.bg} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <Icon className={`w-5 h-5 ${opt.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                        {opt.format}
                      </h4>
                      <span className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        {opt.name}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed transition-colors duration-300">
                      {opt.desc}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2 pt-4 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-forest/5 dark:hover:bg-forest/20 border border-admin-border dark:border-gray-600 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand text-sm font-medium transition-colors duration-300"
          >
            <Printer className="w-4 h-4" />{" "}
            {t("adminReports", "printDirect", language)}
          </button>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary dark:text-gray-400 ml-auto transition-colors duration-300">
            <Info className="w-3.5 h-3.5" />
            <span>{t("adminReports", "exportMetaNote", language)}</span>
          </div>
        </div>
      </motion.div>

      {/* Download History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden transition-colors duration-300"
      >
        <div className="p-5 border-b border-admin-border dark:border-gray-700 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-300">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-forest dark:text-sand" />
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm transition-colors duration-300">
              {t("adminReports", "downloadHistory", language)}
            </h3>
            <span className="text-[10px] font-semibold text-status-info bg-status-info/10 dark:bg-status-info/20 px-2 py-0.5 rounded-md transition-colors duration-300">
              {downloadHistory.length}
            </span>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
            <input
              type="text"
              placeholder={t("adminReports", "searchReport", language)}
              value={searchHistory}
              onChange={(e) => setSearchHistory(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin transition-colors duration-300" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-12 h-12 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors duration-300">
                <Archive className="w-5 h-5 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
              </div>
              <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                {t("adminReports", "noHistory", language)}
              </p>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
                {t("adminReports", "noHistoryDesc", language)}
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 transition-colors duration-300">
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminReports", "colReportName", language)}
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden md:table-cell transition-colors duration-300">
                    {t("adminReports", "colType", language)}
                  </th>
                  <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminReports", "colFormat", language)}
                  </th>
                  <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell transition-colors duration-300">
                    {t("adminReports", "colSize", language)}
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden lg:table-cell transition-colors duration-300">
                    {t("adminReports", "colDate", language)}
                  </th>
                  <th className="text-right text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminReports", "colAction", language)}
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
                      className="border-b border-admin-border dark:border-gray-700 last:border-0 hover:bg-admin-hover/50 dark:hover:bg-gray-700/50 transition-colors duration-300"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-text-secondary dark:text-gray-400 flex-shrink-0 transition-colors duration-300" />
                          <span className="text-sm font-medium text-text-primary dark:text-gray-100 truncate max-w-[240px] transition-colors duration-300">
                            {item.report_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell">
                        <span className="text-xs text-text-secondary dark:text-gray-400 capitalize transition-colors duration-300">
                          {REPORT_TYPES.find((r) => r.id === item.report_type)
                            ?.name || item.report_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${fmtConfig.bg} ${fmtConfig.color} transition-colors duration-300`}
                        >
                          <FmtIcon className="w-3 h-3" />
                          {item.format}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center hidden sm:table-cell">
                        <span className="text-xs font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                          {item.file_size || "-"}
                        </span>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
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
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand hover:bg-forest/5 dark:hover:bg-forest/20 transition-colors duration-300"
                            title={t("adminReports", "redownload", language)}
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
        title={`${t("adminReports", "previewPrefix", language)} ${selectedReport.name}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-4 border border-admin-border dark:border-gray-600 transition-colors duration-300">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminReports", "reportTypeLabel", language)}
                </p>
                <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {selectedReport.name}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminReports", "periodLabel", language)}
                </p>
                <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {periodLabel}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminReports", "totalRecordsLabel", language)}
                </p>
                <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {getRecordCount(selectedType).toLocaleString(
                    language === "id" ? "id-ID" : "en-US",
                  )}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminReports", "generatedLabel", language)}
                </p>
                <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {new Date().toLocaleDateString(
                    language === "id" ? "id-ID" : "en-US",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    },
                  )}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-2 transition-colors duration-300">
              {t("adminReports", "previewRowsNote", language)}
            </p>
            <div className="border border-admin-border dark:border-gray-700 rounded-lg overflow-hidden transition-colors duration-300">
              {loadingVisits ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin transition-colors duration-300" />
                </div>
              ) : previewData.length === 0 ? (
                <div className="text-center py-8 text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                  {t("adminReports", "noPreviewRows", language)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-admin-bg dark:bg-gray-700 border-b border-admin-border dark:border-gray-600 transition-colors duration-300">
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Token
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Asal
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Rombongan
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Check-in
                        </th>
                        <th className="text-left px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Check-out
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Durasi
                        </th>
                        <th className="text-center px-3 py-2 font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          Rating
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-admin-border dark:border-gray-600 last:border-0 hover:bg-admin-hover/50 dark:hover:bg-gray-600/50 transition-colors duration-300"
                        >
                          <td className="px-3 py-2 font-mono text-text-primary dark:text-gray-100 transition-colors duration-300">
                            {row.session_token?.slice(0, 12)}...
                          </td>
                          <td className="px-3 py-2 text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            {row.origin_region || "-"}
                          </td>
                          <td className="px-3 py-2 text-center text-text-primary dark:text-gray-100 transition-colors duration-300">
                            {row.group_size}
                          </td>
                          <td className="px-3 py-2 text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            {formatDateTime(row.start_time)}
                          </td>
                          <td className="px-3 py-2 text-text-secondary dark:text-gray-400 transition-colors duration-300">
                            {row.end_time ? formatDateTime(row.end_time) : "-"}
                          </td>
                          <td className="px-3 py-2 text-center font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                            {row.total_duration_minutes || 0} mnt
                          </td>
                          <td className="px-3 py-2 text-center text-text-primary dark:text-gray-100 transition-colors duration-300">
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
            <p className="text-[10px] text-text-secondary dark:text-gray-400 mt-2 flex items-center gap-1 transition-colors duration-300">
              <Info className="w-3 h-3" />{" "}
              {t("adminReports", "previewRealNote", language)}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-3 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
            <button
              onClick={() => {
                handleExport("CSV");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-success/10 dark:bg-status-success/20 text-status-success text-sm font-semibold hover:bg-status-success/20 dark:hover:bg-status-success/30 transition-colors duration-300"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={() => {
                handleExport("Excel");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-success/10 dark:bg-status-success/20 text-status-success text-sm font-semibold hover:bg-status-success/20 dark:hover:bg-status-success/30 transition-colors duration-300"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
            <button
              onClick={() => {
                handleExport("PDF");
                setIsPreviewOpen(false);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-status-danger/10 dark:bg-status-danger/20 text-status-danger text-sm font-semibold hover:bg-status-danger/20 dark:hover:bg-status-danger/30 transition-colors duration-300"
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
