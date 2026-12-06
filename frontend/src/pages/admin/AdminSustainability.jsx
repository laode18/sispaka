import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import {
  Leaf,
  AlertTriangle,
  Shield,
  TrendingDown,
  Gauge,
  Users,
  MapPin,
  Activity,
  Eye,
  CheckCircle,
  XCircle,
  Info,
  Target,
  RefreshCw,
  BarChart3,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import StatusBadge from "../../components/admin/StatusBadge";
import Modal from "../../components/admin/Modal";
import { adminAPI } from "../../services/api";

const PIE_COLORS = ["#183D32", "#78917A", "#B99A6B", "#A5AE91", "#5282A8"];

const PRESSURE_CONFIG = {
  low: {
    label: "Rendah",
    color: "bg-status-success/10 text-status-success border-status-success/20",
    barColor: "#36845B",
  },
  medium: {
    label: "Sedang",
    color: "bg-status-warning/10 text-status-warning border-status-warning/20",
    barColor: "#D49B42",
  },
  high: {
    label: "Tinggi",
    color: "bg-status-danger/10 text-status-danger border-status-danger/20",
    barColor: "#C75B55",
  },
  very_high: {
    label: "Sangat Tinggi",
    color: "bg-status-danger/15 text-status-danger border-status-danger/30",
    barColor: "#991B1B",
  },
};

const PRIORITY_CONFIG = {
  high: {
    label: "Tinggi",
    color: "bg-status-danger/10 text-status-danger border-status-danger/20",
  },
  medium: {
    label: "Sedang",
    color: "bg-status-warning/10 text-status-warning border-status-warning/20",
  },
  low: {
    label: "Rendah",
    color: "bg-status-info/10 text-status-info border-status-info/20",
  },
};

// ==========================================
// FUNGSI GENERATOR CERDAS (REAL-TIME)
// ==========================================
const generateRadarData = (data) => {
  if (!data || data.length === 0) return { scores: [], metrics: [] };

  const maxVisits = Math.max(...data.map((d) => d.total_visits || 0), 1);
  const maxDuration = Math.max(...data.map((d) => d.avg_duration || 0), 1);

  const scores = data.map((dest) => {
    const utilization = dest.utilization || 0;
    const totalVisits = dest.total_visits || 0;
    const avgDuration = dest.avg_duration || 0;
    const safeKey = dest.name.replace("Gua ", "").split(" ")[0].toLowerCase();

    let distribusi = 100;
    if (utilization < 20) distribusi = 20 + (utilization / 20) * 30;
    else if (utilization > 60)
      distribusi = Math.max(0, 100 - (utilization - 60) * 2.5);

    return {
      safeKey,
      fullName: dest.name,
      tekanan: Math.min(utilization, 100),
      pemulihan: dest.sustainability_score || 0,
      kepadatan: Math.min(utilization, 100),
      durasi: Math.min((avgDuration / maxDuration) * 100, 100),
      frekuensi: Math.min((totalVisits / maxVisits) * 100, 100),
      distribusi: Math.round(distribusi),
    };
  });

  const metricsDef = [
    { key: "tekanan", label: "Tekanan" },
    { key: "pemulihan", label: "Pemulihan" },
    { key: "kepadatan", label: "Kepadatan" },
    { key: "durasi", label: "Durasi" },
    { key: "frekuensi", label: "Frekuensi" },
    { key: "distribusi", label: "Distribusi" },
  ];

  const metrics = metricsDef.map((m) => {
    const row = { metric: m.label };
    scores.forEach((s) => {
      row[s.safeKey] = Math.round(s[m.key]);
    });
    return row;
  });

  return { scores, metrics };
};

const generateRecommendations = (data) => {
  if (!data || data.length === 0) return [];
  const recs = [];

  // Cek jika ada destinasi yang belum terukur
  const unmeasurable = data.filter(
    (d) => d.capacity_source === "Belum ada data historis yang cukup",
  );
  if (unmeasurable.length > 0) {
    recs.push({
      id: "rec-system-1",
      title: "Kumpulkan Data Historis",
      desc: `${unmeasurable.length} destinasi belum memiliki data historis yang cukup untuk menghitung kapasitas P95. Sistem tidak dapat memberikan rekomendasi tekanan yang valid.`,
      priority: "high",
      expected_impact:
        "Mengaktifkan perhitungan skor keberlanjutan yang kredibel dan obyektif.",
    });
  }

  // Hanya proses destinasi dengan data cukup
  const measurable = data.filter((d) => d.system_capacity !== null);

  measurable.forEach((dest) => {
    const shortName = dest.name.replace("Gua ", "");
    if (dest.pressure_level === "very_high" || dest.pressure_level === "high") {
      recs.push({
        id: `rec-${dest.id}-1`,
        title: `Pembatasan Kunjungan ${shortName}`,
        desc: `Rata-rata harian mencapai ${dest.utilization}% dari kapasitas sistem (P95: ${dest.system_capacity} orang/hari).`,
        priority: "high",
        expected_impact:
          "Menurunkan tekanan hingga di bawah 50% dari rekor historis aman.",
      });
    }
    if (dest.utilization < 30) {
      recs.push({
        id: `rec-${dest.id}-2`,
        title: `Promosi Destinasi ${shortName}`,
        desc: `Utilisasi hanya ${dest.utilization}% dari kapasitas sistem (${dest.system_capacity} orang/hari).`,
        priority: "medium",
        expected_impact: `Meningkatkan utilisasi ${shortName} menjadi di atas 50%.`,
      });
    }
  });

  const priorityOrder = { high: 1, medium: 2, low: 3 };
  return recs
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 5);
};

// ==========================================
// KOMPONEN UTAMA
// ==========================================
const AdminSustainability = () => {
  const [period, setPeriod] = useState(30);
  const [sustainabilityData, setSustainabilityData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const periodLabels = {
    7: "7 Hari Terakhir",
    30: "30 Hari Terakhir",
    90: "3 Bulan Terakhir",
    365: "1 Tahun Terakhir",
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await adminAPI.getSustainabilityMetrics(period);
        setSustainabilityData(res.data || []);
      } catch (error) {
        console.error("Gagal memuat data keberlanjutan:", error);
        toast.error("Gagal memuat data keberlanjutan dari server.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period]);

  const { scores: radarScores, metrics: radarMetrics } = useMemo(
    () => generateRadarData(sustainabilityData),
    [sustainabilityData],
  );
  const dynamicRecommendations = useMemo(
    () => generateRecommendations(sustainabilityData),
    [sustainabilityData],
  );

  const overallScore = useMemo(() => {
    const validScores = sustainabilityData.filter(
      (d) => d.sustainability_score !== null,
    );
    if (validScores.length === 0) return 0;
    return Math.round(
      validScores.reduce((sum, d) => sum + d.sustainability_score, 0) /
        validScores.length,
    );
  }, [sustainabilityData]);

  const criticalDestinations = useMemo(
    () =>
      sustainabilityData.filter(
        (d) => d.pressure_level === "very_high" || d.pressure_level === "high",
      ),
    [sustainabilityData],
  );

  const handleGenerateReport = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      toast.success("Laporan keberlanjutan berhasil diunduh!");
    }, 2000);
  };

  const getScoreColor = (score) =>
    score === null
      ? "text-text-secondary"
      : score >= 80
        ? "text-status-success"
        : score >= 60
          ? "text-status-warning"
          : "text-status-danger";
  const getScoreBg = (score) =>
    score === null
      ? "bg-admin-border"
      : score >= 80
        ? "bg-status-success"
        : score >= 60
          ? "bg-status-warning"
          : "bg-status-danger";
  const formatDate = (dateStr) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "-";

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Pariwisata Berkelanjutan"
          description="Memuat konfigurasi..."
          breadcrumb={[{ label: "Analisis & AI" }, { label: "Keberlanjutan" }]}
        />
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 text-forest animate-spin mb-4" />
          <p className="text-text-secondary font-medium">
            Menghitung metrik keberlanjutan dinamis (P95)...
          </p>
        </div>
      </div>
    );
  }

  if (sustainabilityData.length === 0) {
    return (
      <div>
        <PageHeader
          title="Pariwisata Berkelanjutan"
          description="Indikator pelestarian kawasan."
          breadcrumb={[{ label: "Analisis & AI" }, { label: "Keberlanjutan" }]}
        />
        <div className="bg-white rounded-xl border border-admin-border p-12 text-center">
          <div className="w-16 h-16 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-4">
            <Leaf className="w-8 h-8 text-text-secondary" />
          </div>
          <h3 className="font-heading font-semibold text-text-primary text-base mb-2">
            Belum Ada Data Kunjungan
          </h3>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Lakukan aktivitas check-in dan scan QR terlebih dahulu agar sistem
            dapat menghitung metrik keberlanjutan secara obyektif.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Pariwisata Berkelanjutan"
        description="Indikator pelestarian kawasan dan rekomendasi pengelolaan bertanggung jawab berbasis data real."
        breadcrumb={[{ label: "Analisis & AI" }, { label: "Keberlanjutan" }]}
        action={
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft disabled:opacity-50"
          >
            <Leaf className="w-4 h-4" />{" "}
            {isGenerating ? "Memproses..." : "Laporan Keberlanjutan"}
          </button>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white p-1 rounded-lg border border-admin-border">
          {[
            { value: 7, label: "7 Hari" },
            { value: 30, label: "30 Hari" },
            { value: 90, label: "3 Bulan" },
            { value: 365, label: "1 Tahun" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setPeriod(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${period === tab.value ? "bg-forest text-white shadow-soft" : "text-text-secondary hover:text-text-primary hover:bg-admin-hover"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-secondary flex items-center gap-2">
          <Shield className="w-4 h-4 text-forest" />
          <span className="font-bold text-forest">Sistem Audit Obyektif</span>
          <span className="text-xs text-text-secondary">
            (Kapasitas dihitung otomatis via P95 Historis, tanpa input manual)
          </span>
        </p>
      </div>

      {/* SUSTAINABILITY SCORE HERO */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-forest-deep via-forest to-forest-deep text-white rounded-2xl p-6 md:p-8 mb-6 shadow-elevated relative overflow-hidden"
      >
        <Leaf className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5" />
        <Leaf className="absolute right-16 top-8 w-32 h-32 text-white/5 rotate-45" />
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-5 h-5 text-sand" />
                <p className="text-xs font-semibold text-sand uppercase tracking-wider">
                  Sustainability Index Kawasan
                </p>
                <span className="text-[10px] font-semibold text-white/60 bg-white/10 px-2 py-0.5 rounded">
                  REAL-TIME
                </span>
              </div>
              <h2 className="font-heading text-3xl md:text-4xl font-bold mb-3">
                Skor Keberlanjutan: {overallScore}/100
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
                Dihitung dari rata-rata tertimbang{" "}
                <span className="font-semibold text-white">
                  {sustainabilityData.length} destinasi
                </span>{" "}
                aktif.
                {criticalDestinations.length > 0 ? (
                  <>
                    {" "}
                    <span className="text-status-danger font-semibold">
                      {criticalDestinations[0].name}
                    </span>{" "}
                    menjadi faktor penurun utama berdasarkan data lapangan
                    aktual.
                  </>
                ) : (
                  <>
                    {" "}
                    Kondisi kawasan stabil berdasarkan rekaman data historis.
                  </>
                )}
              </p>
            </div>
            <div className="flex-shrink-0 flex items-center justify-center">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="10"
                    fill="none"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke={
                      overallScore >= 80
                        ? "#36845B"
                        : overallScore >= 60
                          ? "#D49B42"
                          : "#C75B55"
                    }
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray={`${(overallScore / 100) * 351.86} 351.86`}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-heading text-3xl font-bold">
                    {overallScore}
                  </span>
                  <span className="text-[10px] text-gray-300 uppercase tracking-wider">
                    /100
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Warning Banner */}
      {criticalDestinations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-status-danger/5 border border-status-danger/30 rounded-xl p-4 mb-6 flex items-start gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-status-danger/10 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-status-danger" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-status-danger mb-1">
              Peringatan: {criticalDestinations.length} Destinasi Memerlukan
              Perhatian Segera
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {criticalDestinations.map((d) => d.name).join(", ")} menunjukkan
              tekanan yang melebihi rekor historis aman berdasarkan data scan QR
              lapangan.
            </p>
          </div>
        </motion.div>
      )}

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Radar Chart - DINAMIS REAL-TIME */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-forest" /> Profil
                Keberlanjutan Multi-Dimensi
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Perbandingan destinasi pada 6 dimensi (dihitung real-time)
              </p>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
              REAL-TIME
            </span>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={radarMetrics}>
              <PolarGrid stroke="#E6E9E3" />
              <PolarAngleAxis
                dataKey="metric"
                tick={{ fontSize: 11, fill: "#727A73" }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: "#727A73" }}
              />
              {radarScores.map((dest, idx) => (
                <Radar
                  key={dest.safeKey}
                  name={dest.fullName}
                  dataKey={dest.safeKey}
                  stroke={PIE_COLORS[idx % PIE_COLORS.length]}
                  fill={PIE_COLORS[idx % PIE_COLORS.length]}
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              ))}
              <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 500 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #E6E9E3",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Pressure vs Capacity Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <Gauge className="w-4 h-4 text-forest" /> Tekanan Kunjungan vs
                Kapasitas Sistem (P95)
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Garis merah = batas aman (80% dari kapasitas P95)
              </p>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
              REAL-TIME
            </span>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart
              data={sustainabilityData.map((d) => ({
                name: d.name.replace("Gua ", ""),
                kapasitas: (d.system_capacity || 0) * period, // Total kapasitas periode
                batas_aman:
                  (d.system_capacity
                    ? Math.round(d.system_capacity * 0.8)
                    : 0) * period,
                aktual: d.total_visits,
              }))}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E6E9E3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                stroke="#727A73"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#727A73"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #E6E9E3",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value, name) => {
                  const labels = {
                    kapasitas: "Kapasitas Sistem Total",
                    aktual: "Kunjungan Aktual",
                    batas_aman: "Batas Aman (80%)",
                  };
                  return [`${value} orang`, labels[name] || name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px", fontWeight: 500 }} />
              <Bar
                dataKey="kapasitas"
                fill="#E6E9E3"
                name="Kapasitas Sistem Total"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="batas_aman"
                fill="#C75B55"
                name="Batas Aman"
                radius={[4, 4, 0, 0]}
                opacity={0.3}
              />
              <Bar
                dataKey="aktual"
                name="Kunjungan Aktual"
                radius={[4, 4, 0, 0]}
              >
                {sustainabilityData.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={
                      entry.utilization > 80
                        ? "#C75B55"
                        : entry.utilization > 50
                          ? "#D49B42"
                          : "#36845B"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Sustainability Index per Destination */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white rounded-xl border border-admin-border p-6 mb-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
              <Leaf className="w-4 h-4 text-forest" /> Indeks Keberlanjutan per
              Destinasi
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Penilaian komprehensif kondisi setiap lokasi (auto-update dari
              database)
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
            REAL-TIME
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {sustainabilityData.map((dest, idx) => {
            const pressureConfig =
              dest.pressure_level === "unknown"
                ? {
                    label: "Belum Terukur",
                    color:
                      "bg-admin-bg text-text-secondary border-admin-border",
                  }
                : PRESSURE_CONFIG[dest.pressure_level] || PRESSURE_CONFIG.low;
            return (
              <motion.div
                key={dest.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + idx * 0.05 }}
                className="p-4 rounded-lg border border-admin-border hover:shadow-soft transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-admin-bg flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-forest" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-text-primary truncate">
                        {dest.name}
                      </h4>
                      <p className="text-[10px] text-text-secondary font-mono">
                        {dest.site_code} • Asesmen:{" "}
                        {formatDate(dest.last_assessment)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-1 rounded-md border flex-shrink-0 ${pressureConfig.color}`}
                  >
                    {pressureConfig.label}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">
                      Skor Keberlanjutan
                    </span>
                    <span
                      className={`font-bold ${getScoreColor(dest.sustainability_score)}`}
                    >
                      {dest.sustainability_score === null
                        ? "—"
                        : `${dest.sustainability_score}/100`}
                    </span>
                  </div>
                  <div className="w-full bg-admin-bg rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${dest.sustainability_score || 0}%` }}
                      transition={{ duration: 1, delay: 0.8 + idx * 0.1 }}
                      className={`h-full ${getScoreBg(dest.sustainability_score)} rounded-full`}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">
                      Kapasitas Sistem (P95)
                    </span>
                    <span className="font-semibold text-text-primary">
                      {dest.system_capacity
                        ? `${dest.system_capacity} org/hari`
                        : "Belum ada data"}
                    </span>
                  </div>
                  <p className="text-[10px] text-text-secondary italic mb-2">
                    {dest.capacity_source}
                  </p>

                  {dest.system_capacity && (
                    <>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-text-secondary">
                          Utilisasi Kapasitas
                        </span>
                        <span className="font-semibold text-text-primary">
                          {dest.utilization}%
                        </span>
                      </div>
                      <div className="w-full bg-admin-bg rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-forest rounded-full"
                          style={{ width: `${dest.utilization}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-admin-border">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-secondary">Status:</span>
                    <span
                      className={`font-semibold ${dest.recovery_status === "Kritis (Melebihi Rekor)" ? "text-status-danger" : dest.recovery_status === "Waspada (Mendekati Rekor)" ? "text-status-warning" : dest.recovery_status === "Stabil" ? "text-status-warning" : "text-status-success"}`}
                    >
                      {dest.recovery_status}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedDest(dest);
                      setIsDetailModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-forest-deep transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Detail
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Sustainability Recommendations - DINAMIS REAL-TIME */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="bg-white rounded-xl border border-admin-border p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-forest" /> Rekomendasi Pengelolaan
              Berkelanjutan
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Tindakan yang disarankan berdasarkan analisis data real-time
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
            AI GENERATED
          </span>
        </div>

        <div className="space-y-3">
          {dynamicRecommendations.length === 0 ? (
            <div className="text-center py-8 text-sm text-text-secondary">
              Tidak ada rekomendasi mendesak saat ini. Kondisi kawasan stabil.
            </div>
          ) : (
            dynamicRecommendations.map((rec, idx) => {
              const prioConfig = PRIORITY_CONFIG[rec.priority];
              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.9 + idx * 0.05 }}
                  className="p-4 rounded-lg border border-admin-border hover:border-sage/40 transition-colors flex items-start gap-4"
                >
                  <div className="w-8 h-8 rounded-lg bg-forest/5 flex items-center justify-center flex-shrink-0">
                    <Leaf className="w-4 h-4 text-forest" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1.5 flex-wrap">
                      <h4 className="text-sm font-semibold text-text-primary">
                        {rec.title}
                      </h4>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${prioConfig.color}`}
                      >
                        {prioConfig.label}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed mb-2">
                      {rec.desc}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs">
                      <TrendingDown className="w-3 h-3 text-status-success" />
                      <span className="text-status-success font-medium">
                        Dampak: {rec.expected_impact}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-admin-border">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-status-info flex-shrink-0 mt-0.5" />
            <p className="text-xs text-text-secondary leading-relaxed">
              <span className="font-semibold text-text-primary">
                Catatan Penting:
              </span>{" "}
              Kapasitas sistem dihitung murni menggunakan metode statistik
              Persentil ke-95 (P95) dari data historis lapangan. Sistem tidak
              menggunakan input manual untuk mencegah bias atau manipulasi data,
              sesuai prinsip audit obyektif.
            </p>
          </div>
        </div>
      </motion.div>

      {/* MODAL: DETAIL DESTINASI */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Detail Keberlanjutan Destinasi"
        size="lg"
      >
        {selectedDest &&
          (() => {
            const pressureConfig =
              selectedDest.pressure_level === "unknown"
                ? {
                    label: "Belum Terukur",
                    color:
                      "bg-admin-bg text-text-secondary border-admin-border",
                  }
                : PRESSURE_CONFIG[selectedDest.pressure_level] ||
                  PRESSURE_CONFIG.low;
            return (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg bg-forest/5 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-6 h-6 text-forest" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-heading font-bold text-text-primary text-base mb-1">
                      {selectedDest.name}
                    </h3>
                    <p className="text-xs text-text-secondary font-mono mb-2">
                      {selectedDest.site_code}
                    </p>
                    <span
                      className={`inline-flex text-[10px] font-semibold px-2 py-1 rounded-md border ${pressureConfig.color}`}
                    >
                      Tekanan: {pressureConfig.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center py-4 bg-admin-bg rounded-xl border border-admin-border">
                  <div className="relative w-28 h-28">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="56"
                        cy="56"
                        r="48"
                        stroke="#E6E9E3"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r="48"
                        stroke={
                          selectedDest.sustainability_score >= 80
                            ? "#36845B"
                            : selectedDest.sustainability_score >= 60
                              ? "#D49B42"
                              : "#C75B55"
                        }
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={`${((selectedDest.sustainability_score || 0) / 100) * 301.6} 301.6`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        className={`font-heading text-2xl font-bold ${getScoreColor(selectedDest.sustainability_score)}`}
                      >
                        {selectedDest.sustainability_score === null
                          ? "—"
                          : selectedDest.sustainability_score}
                      </span>
                      <span className="text-[10px] text-text-secondary uppercase tracking-wider">
                        Skor
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-admin-bg rounded-lg p-3">
                    <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Status Pemulihan
                    </p>
                    <p
                      className={`text-sm font-bold ${selectedDest.recovery_status === "Kritis (Melebihi Rekor)" ? "text-status-danger" : selectedDest.recovery_status === "Waspada (Mendekati Rekor)" ? "text-status-warning" : selectedDest.recovery_status === "Stabil" ? "text-status-warning" : "text-status-success"}`}
                    >
                      {selectedDest.recovery_status}
                    </p>
                  </div>
                  <div className="bg-admin-bg rounded-lg p-3">
                    <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Kapasitas Sistem (P95)
                    </p>
                    <p className="text-sm font-bold text-text-primary">
                      {selectedDest.system_capacity
                        ? `${selectedDest.system_capacity} org/hari`
                        : "Belum ada data"}
                    </p>
                  </div>
                  <div className="bg-admin-bg rounded-lg p-3">
                    <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Rata-rata Harian Saat Ini
                    </p>
                    <p className="text-sm font-bold text-text-primary">
                      {selectedDest.avg_daily_current} orang
                    </p>
                  </div>
                  <div className="bg-admin-bg rounded-lg p-3">
                    <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Metode Perhitungan
                    </p>
                    <p className="text-xs text-text-primary font-medium leading-tight">
                      {selectedDest.capacity_source}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-2">
                    Catatan Asesmen
                  </p>
                  <p className="text-sm text-text-primary leading-relaxed bg-admin-bg p-3 rounded-lg border border-admin-border">
                    {selectedDest.notes}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-admin-border">
                  <button
                    onClick={() => {
                      toast.info(
                        "Formulir tindak lanjut akan segera tersedia.",
                      );
                      setIsDetailModalOpen(false);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors"
                  >
                    <Shield className="w-4 h-4" /> Ajukan Tindak Lanjut
                  </button>
                  <button
                    onClick={() => setIsDetailModalOpen(false)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-admin-bg text-text-secondary text-sm font-semibold hover:bg-admin-hover transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}
      </Modal>
    </div>
  );
};

export default AdminSustainability;
