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
  MapPin,
  Eye,
  XCircle,
  Info,
  Target,
  BarChart3,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const PIE_COLORS = ["#183D32", "#78917A", "#B99A6B", "#A5AE91", "#5282A8"];

const AdminSustainability = () => {
  const { language } = useAppSettings();
  const [period, setPeriod] = useState(30);
  const [sustainabilityData, setSustainabilityData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const periodLabels = {
    7: t("adminAnalytics", "period7d", language),
    30: t("adminAnalytics", "period30d", language),
    90: t("adminAnalytics", "period3m", language),
    365: t("adminAnalytics", "period1y", language),
  };

  const pressureConfig = useMemo(
    () => ({
      low: {
        label: t("adminSustainability", "pLow", language),
        color:
          "bg-status-success/10 dark:bg-status-success/20 text-status-success border-status-success/20 dark:border-status-success/30",
        barColor: "#36845B",
      },
      medium: {
        label: t("adminSustainability", "pMedium", language),
        color:
          "bg-status-warning/10 dark:bg-status-warning/20 text-status-warning border-status-warning/20 dark:border-status-warning/30",
        barColor: "#D49B42",
      },
      high: {
        label: t("adminSustainability", "pHigh", language),
        color:
          "bg-status-danger/10 dark:bg-status-danger/20 text-status-danger border-status-danger/20 dark:border-status-danger/30",
        barColor: "#C75B55",
      },
      very_high: {
        label: t("adminSustainability", "pVeryHigh", language),
        color:
          "bg-status-danger/15 dark:bg-status-danger/20 text-status-danger border-status-danger/30 dark:border-status-danger/40",
        barColor: "#991B1B",
      },
    }),
    [language],
  );

  const priorityConfig = useMemo(
    () => ({
      high: {
        label: t("adminRecommendations", "prioHighOpt", language),
        color:
          "bg-status-danger/10 dark:bg-status-danger/20 text-status-danger border-status-danger/20 dark:border-status-danger/30",
      },
      medium: {
        label: t("adminRecommendations", "prioMedOpt", language),
        color:
          "bg-status-warning/10 dark:bg-status-warning/20 text-status-warning border-status-warning/20 dark:border-status-warning/30",
      },
      low: {
        label: t("adminRecommendations", "prioLow", language),
        color:
          "bg-status-info/10 dark:bg-status-info/20 text-status-info border-status-info/20 dark:border-status-info/30",
      },
    }),
    [language],
  );

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await adminAPI.getSustainabilityMetrics(period);
        setSustainabilityData(res.data || []);
      } catch (error) {
        console.error("Gagal memuat data keberlanjutan:", error);
        toast.error(t("adminSustainability", "loadFail", language));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, language]);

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
      { key: "tekanan", label: t("adminSustainability", "dimCap", language) },
      { key: "pemulihan", label: t("adminSustainability", "dimSat", language) },
      {
        key: "kepadatan",
        label: t("adminSustainability", "dimFreq", language),
      },
      { key: "durasi", label: t("adminSustainability", "dimDur", language) },
      { key: "frekuensi", label: t("adminSustainability", "dimEff", language) },
      {
        key: "distribusi",
        label: t("adminSustainability", "dimDist", language),
      },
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

    const unmeasurable = data.filter(
      (d) => d.capacity_source && d.capacity_source.includes("Belum ada data"),
    );
    if (unmeasurable.length > 0) {
      recs.push({
        id: "rec-system-1",
        title: t("adminRecommendations", "catData", language),
        desc: `${unmeasurable.length} destinasi belum memiliki data historis yang cukup untuk menghitung kapasitas P95.`,
        priority: "high",
        expected_impact: t("adminSustainability", "auditDisclaimer", language),
      });
    }

    const measurable = data.filter((d) => d.system_capacity !== null);
    measurable.forEach((dest) => {
      const shortName = dest.name.replace("Gua ", "");
      if (
        dest.pressure_level === "very_high" ||
        dest.pressure_level === "high"
      ) {
        recs.push({
          id: `rec-${dest.id}-1`,
          title: `${t("adminSustainability", "pHigh", language)}: ${shortName}`,
          desc: `Rata-rata harian mencapai ${dest.utilization}% dari kapasitas sistem (P95: ${dest.system_capacity} org/hari).`,
          priority: "high",
          expected_impact: t(
            "adminSustainability",
            "warningBodySuffix",
            language,
          ),
        });
      }
      if (dest.utilization < 30) {
        recs.push({
          id: `rec-${dest.id}-2`,
          title: `${t("adminRecommendations", "catUnder", language)}: ${shortName}`,
          desc: `Utilisasi hanya ${dest.utilization}% dari kapasitas sistem (${dest.system_capacity} org/hari).`,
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

  const { scores: radarScores, metrics: radarMetrics } = useMemo(
    () => generateRadarData(sustainabilityData),
    [sustainabilityData, language],
  );
  const dynamicRecommendations = useMemo(
    () => generateRecommendations(sustainabilityData),
    [sustainabilityData, language],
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
      toast.success(t("adminSustainability", "reportSuccess", language));
    }, 2000);
  };

  const getScoreColor = (score) =>
    score === null
      ? "text-text-secondary dark:text-gray-400"
      : score >= 80
        ? "text-status-success"
        : score >= 60
          ? "text-status-warning"
          : "text-status-danger";
  const getScoreBg = (score) =>
    score === null
      ? "bg-admin-border dark:bg-gray-700"
      : score >= 80
        ? "bg-status-success"
        : score >= 60
          ? "bg-status-warning"
          : "bg-status-danger";

  const formatDate = (dateStr) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString(
          language === "id" ? "id-ID" : "en-US",
          { day: "numeric", month: "short", year: "numeric" },
        )
      : "-";

  if (loading) {
    return (
      <div>
        <PageHeader
          title={t("adminSustainability", "title", language)}
          description={t("adminSustainability", "loading", language)}
          breadcrumb={[
            { label: t("nav", "groupAI", language) },
            { label: t("adminSustainability", "title", language) },
          ]}
        />
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mb-4 transition-colors duration-300" />
          <p className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
            {t("adminSustainability", "loading", language)}
          </p>
        </div>
      </div>
    );
  }

  if (sustainabilityData.length === 0) {
    return (
      <div>
        <PageHeader
          title={t("adminSustainability", "title", language)}
          description={t("adminSustainability", "desc", language)}
          breadcrumb={[
            { label: t("nav", "groupAI", language) },
            { label: t("adminSustainability", "title", language) },
          ]}
        />
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-12 text-center transition-colors duration-300">
          <div className="w-16 h-16 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
            <Leaf className="w-8 h-8 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
          </div>
          <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base mb-2 transition-colors duration-300">
            {t("adminSustainability", "noVisitTitle", language)}
          </h3>
          <p className="text-sm text-text-secondary dark:text-gray-400 max-w-md mx-auto transition-colors duration-300">
            {t("adminSustainability", "noVisitDesc", language)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t("adminSustainability", "title", language)}
        description={t("adminSustainability", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupAI", language) },
          { label: t("adminSustainability", "title", language) },
        ]}
        action={
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft disabled:opacity-50 duration-300"
          >
            <Leaf className="w-4 h-4" />{" "}
            {isGenerating
              ? t("common", "loading", language)
              : t("adminSustainability", "reportBtn", language)}
          </button>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white dark:bg-gray-800 p-1 rounded-lg border border-admin-border dark:border-gray-700 transition-colors duration-300">
          {[
            { value: 7, label: periodLabels[7] },
            { value: 30, label: periodLabels[30] },
            { value: 90, label: periodLabels[90] },
            { value: 365, label: periodLabels[365] },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setPeriod(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${period === tab.value ? "bg-forest dark:bg-sand text-white dark:text-forest-deep shadow-soft" : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-admin-hover dark:hover:bg-gray-700"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-secondary dark:text-gray-400 flex items-center gap-2 transition-colors duration-300">
          <Shield className="w-4 h-4 text-forest dark:text-sand" />
          <span className="font-bold text-forest dark:text-sand transition-colors duration-300">
            {t("adminSustainability", "auditBadge", language)}
          </span>
          <span className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("adminSustainability", "p95Hint", language)}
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
                  {t("adminSustainability", "indexTitle", language)}
                </p>
                <span className="text-[10px] font-semibold text-white/60 bg-white/10 px-2 py-0.5 rounded">
                  {t("dashboard", "realTime", language)}
                </span>
              </div>
              <h2 className="font-heading text-3xl md:text-4xl font-bold mb-3">
                {t("adminSustainability", "scoreHeading", language)}{" "}
                {overallScore}/100
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
                {t("adminSustainability", "weightedFrom", language)}{" "}
                <span className="font-semibold text-white">
                  {sustainabilityData.length}
                </span>{" "}
                {t("adminSustainability", "activeDestUnit", language)}
                {criticalDestinations.length > 0 ? (
                  <>
                    {" "}
                    <span className="text-status-danger font-semibold">
                      {criticalDestinations[0].name}
                    </span>{" "}
                    {t("adminSustainability", "criticalSuffix", language)}
                  </>
                ) : (
                  <> {t("adminSustainability", "stableSuffix", language)}</>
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
          className="bg-status-danger/5 dark:bg-status-danger/10 border border-status-danger/30 dark:border-status-danger/40 rounded-xl p-4 mb-6 flex items-start gap-3 transition-colors duration-300"
        >
          <div className="w-10 h-10 rounded-lg bg-status-danger/10 dark:bg-status-danger/20 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
            <AlertTriangle className="w-5 h-5 text-status-danger" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-status-danger mb-1">
              {t("adminSustainability", "warningPrefix", language)}{" "}
              {criticalDestinations.length}{" "}
              {t("adminSustainability", "warningTitleSuffix", language)}
            </h4>
            <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed transition-colors duration-300">
              {criticalDestinations.map((d) => d.name).join(", ")}{" "}
              {t("adminSustainability", "warningBodySuffix", language)}
            </p>
          </div>
        </motion.div>
      )}

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Radar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <BarChart3 className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminSustainability", "radarTitle", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("adminSustainability", "radarSub", language)}
              </p>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-1 rounded-md transition-colors duration-300">
              {t("dashboard", "realTime", language)}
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
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <Gauge className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminSustainability", "pressureTitle", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("adminSustainability", "pressureSub", language)}
              </p>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-1 rounded-md transition-colors duration-300">
              {t("dashboard", "realTime", language)}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart
              data={sustainabilityData.map((d) => ({
                name: d.name.replace("Gua ", ""),
                kapasitas: (d.system_capacity || 0) * period,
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
                    kapasitas: t("adminSustainability", "totalCap", language),
                    aktual: t("adminSustainability", "actualVisits", language),
                    batas_aman: t("adminSustainability", "safeLimit", language),
                  };
                  return [
                    `${value} ${t("adminSustainability", "pplPerDay", language).split("/")[0]}`,
                    labels[name] || name,
                  ];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px", fontWeight: 500 }} />
              <Bar
                dataKey="kapasitas"
                fill="#E6E9E3"
                name={t("adminSustainability", "totalCap", language)}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="batas_aman"
                fill="#C75B55"
                name={t("adminSustainability", "safeLimit", language)}
                radius={[4, 4, 0, 0]}
                opacity={0.3}
              />
              <Bar
                dataKey="aktual"
                name={t("adminSustainability", "actualVisits", language)}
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
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 mb-6 transition-colors duration-300"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
              <Leaf className="w-4 h-4 text-forest dark:text-sand" />{" "}
              {t("adminSustainability", "perDestTitle", language)}
            </h3>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
              {t("adminSustainability", "perDestSub", language)}
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-1 rounded-md transition-colors duration-300">
            {t("dashboard", "realTime", language)}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {sustainabilityData.map((dest, idx) => {
            const pConfig =
              dest.pressure_level === "unknown"
                ? {
                    label: t("adminSustainability", "pUnknown", language),
                    color:
                      "bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 border-admin-border dark:border-gray-600",
                  }
                : pressureConfig[dest.pressure_level] || pressureConfig.low;
            return (
              <motion.div
                key={dest.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + idx * 0.05 }}
                className="p-4 rounded-lg border border-admin-border dark:border-gray-700 hover:shadow-soft transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-admin-bg dark:bg-gray-700 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                      <MapPin className="w-5 h-5 text-forest dark:text-sand" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 truncate transition-colors duration-300">
                        {dest.name}
                      </h4>
                      <p className="text-[10px] text-text-secondary dark:text-gray-400 font-mono transition-colors duration-300">
                        {dest.site_code} •{" "}
                        {t("adminSustainability", "assessment", language)}{" "}
                        {formatDate(dest.last_assessment)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-1 rounded-md border flex-shrink-0 transition-colors duration-300 ${pConfig.color}`}
                  >
                    {pConfig.label}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("adminSustainability", "sustScore", language)}
                    </span>
                    <span
                      className={`font-bold transition-colors duration-300 ${getScoreColor(dest.sustainability_score)}`}
                    >
                      {dest.sustainability_score === null
                        ? "—"
                        : `${dest.sustainability_score}/100`}
                    </span>
                  </div>
                  <div className="w-full bg-admin-bg dark:bg-gray-700 rounded-full h-2 overflow-hidden transition-colors duration-300">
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
                    <span className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("adminSustainability", "p95Capacity", language)}
                    </span>
                    <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                      {dest.system_capacity
                        ? `${dest.system_capacity} ${t("adminSustainability", "pplPerDay", language)}`
                        : t("adminSustainability", "noData", language)}
                    </span>
                  </div>
                  <p className="text-[10px] text-text-secondary dark:text-gray-400 italic mb-2 transition-colors duration-300">
                    {dest.capacity_source}
                  </p>

                  {dest.system_capacity && (
                    <>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                          {t("adminSustainability", "utilization", language)}
                        </span>
                        <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                          {dest.utilization}%
                        </span>
                      </div>
                      <div className="w-full bg-admin-bg dark:bg-gray-700 rounded-full h-1.5 overflow-hidden transition-colors duration-300">
                        <div
                          className="h-full bg-forest dark:bg-sand rounded-full transition-colors duration-300"
                          style={{ width: `${dest.utilization}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("adminSustainability", "status", language)}
                    </span>
                    <span
                      className={`font-semibold ${dest.recovery_status.includes("Kritis") ? "text-status-danger" : dest.recovery_status.includes("Waspada") ? "text-status-warning" : dest.recovery_status === "Stabil" ? "text-status-warning" : "text-status-success"}`}
                    >
                      {dest.recovery_status}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedDest(dest);
                      setIsDetailModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest dark:text-sand hover:text-forest-deep dark:hover:text-sand-light transition-colors duration-300"
                  >
                    <Eye className="w-3.5 h-3.5" />{" "}
                    {t("adminSustainability", "detailBtn", language)}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Sustainability Recommendations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
              <Target className="w-4 h-4 text-forest dark:text-sand" />{" "}
              {t("adminSustainability", "recTitle", language)}
            </h3>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
              {t("adminSustainability", "recSub", language)}
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-1 rounded-md transition-colors duration-300">
            {t("adminSustainability", "aiGenerated", language)}
          </span>
        </div>

        <div className="space-y-3">
          {dynamicRecommendations.length === 0 ? (
            <div className="text-center py-8 text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("adminSustainability", "noUrgentRec", language)}
            </div>
          ) : (
            dynamicRecommendations.map((rec, idx) => {
              const prioConfig = priorityConfig[rec.priority];
              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.9 + idx * 0.05 }}
                  className="p-4 rounded-lg border border-admin-border dark:border-gray-700 hover:border-sage/40 dark:hover:border-sage/60 transition-colors duration-300 flex items-start gap-4"
                >
                  <div className="w-8 h-8 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                    <Leaf className="w-4 h-4 text-forest dark:text-sand" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1.5 flex-wrap">
                      <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                        {rec.title}
                      </h4>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border transition-colors duration-300 ${prioConfig.color}`}
                      >
                        {prioConfig.label}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed mb-2 transition-colors duration-300">
                      {rec.desc}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs">
                      <TrendingDown className="w-3 h-3 text-status-success" />
                      <span className="text-status-success font-medium">
                        {t("adminSustainability", "impactLabel", language)}{" "}
                        {rec.expected_impact}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-status-info flex-shrink-0 mt-0.5" />
            <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed transition-colors duration-300">
              <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {t("adminSustainability", "importantNote", language)}
              </span>{" "}
              {t("adminSustainability", "auditDisclaimer", language)}
            </p>
          </div>
        </div>
      </motion.div>

      {/* MODAL: DETAIL DESTINASI */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={t("adminSustainability", "modalTitle", language)}
        size="lg"
      >
        {selectedDest &&
          (() => {
            const pConfig =
              selectedDest.pressure_level === "unknown"
                ? {
                    label: t("adminSustainability", "pUnknown", language),
                    color:
                      "bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 border-admin-border dark:border-gray-600",
                  }
                : pressureConfig[selectedDest.pressure_level] ||
                  pressureConfig.low;
            return (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                    <MapPin className="w-6 h-6 text-forest dark:text-sand" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-heading font-bold text-text-primary dark:text-gray-100 text-base mb-1 transition-colors duration-300">
                      {selectedDest.name}
                    </h3>
                    <p className="text-xs text-text-secondary dark:text-gray-400 font-mono mb-2 transition-colors duration-300">
                      {selectedDest.site_code}
                    </p>
                    <span
                      className={`inline-flex text-[10px] font-semibold px-2 py-1 rounded-md border transition-colors duration-300 ${pConfig.color}`}
                    >
                      {t("adminSustainability", "pressureLabel", language)}{" "}
                      {pConfig.label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center py-4 bg-admin-bg dark:bg-gray-700 rounded-xl border border-admin-border dark:border-gray-600 transition-colors duration-300">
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
                        className={`font-heading text-2xl font-bold transition-colors duration-300 ${getScoreColor(selectedDest.sustainability_score)}`}
                      >
                        {selectedDest.sustainability_score === null
                          ? "—"
                          : selectedDest.sustainability_score}
                      </span>
                      <span className="text-[10px] text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                        {t("adminSustainability", "scoreLabel", language)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                    <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                      {t("adminSustainability", "recoveryStatus", language)}
                    </p>
                    <p
                      className={`text-sm font-bold ${selectedDest.recovery_status.includes("Kritis") ? "text-status-danger" : selectedDest.recovery_status.includes("Waspada") ? "text-status-warning" : selectedDest.recovery_status === "Stabil" ? "text-status-warning" : "text-status-success"}`}
                    >
                      {selectedDest.recovery_status}
                    </p>
                  </div>
                  <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                    <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                      {t("adminSustainability", "p95Capacity", language)}
                    </p>
                    <p className="text-sm font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                      {selectedDest.system_capacity
                        ? `${selectedDest.system_capacity} ${t("adminSustainability", "pplPerDay", language)}`
                        : t("adminSustainability", "noData", language)}
                    </p>
                  </div>
                  <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                    <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                      {t("adminSustainability", "currentDailyAvg", language)}
                    </p>
                    <p className="text-sm font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                      {selectedDest.avg_daily_current}{" "}
                      {
                        t("adminSustainability", "pplPerDay", language).split(
                          "/",
                        )[0]
                      }
                    </p>
                  </div>
                  <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-3 transition-colors duration-300">
                    <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                      {t("adminSustainability", "calcMethod", language)}
                    </p>
                    <p className="text-xs text-text-primary dark:text-gray-100 font-medium leading-tight transition-colors duration-300">
                      {selectedDest.capacity_source}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-2 transition-colors duration-300">
                    {t("adminSustainability", "assessmentNotes", language)}
                  </p>
                  <p className="text-sm text-text-primary dark:text-gray-100 leading-relaxed bg-admin-bg dark:bg-gray-700 p-3 rounded-lg border border-admin-border dark:border-gray-600 transition-colors duration-300">
                    {selectedDest.notes}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                  <button
                    onClick={() => {
                      toast.info(
                        t("adminSustainability", "proposeToast", language),
                      );
                      setIsDetailModalOpen(false);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors duration-300"
                  >
                    <Shield className="w-4 h-4" />{" "}
                    {t("adminSustainability", "proposeFollowUp", language)}
                  </button>
                  <button
                    onClick={() => setIsDetailModalOpen(false)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 text-sm font-semibold hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300"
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
