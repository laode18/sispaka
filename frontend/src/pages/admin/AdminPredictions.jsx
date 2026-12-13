import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Brain,
  TrendingUp,
  Target,
  RefreshCw,
  Calendar,
  Info,
  CheckCircle,
  Loader2,
  CloudSun,
  Award,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t, getDateLocale } from "../../locales/translations";

const AdminPredictions = () => {
  const { language } = useAppSettings();
  const [period, setPeriod] = useState(14);
  const [loading, setLoading] = useState(true);
  const [isRetraining, setIsRetraining] = useState(false);
  const [trends, setTrends] = useState([]);

  const [modelMetrics, setModelMetrics] = useState({
    mae: 0,
    accuracy: 0,
    r2_score: 0,
    data_points: 0,
    total_training_samples: 0,
    model_type: "Random Forest Regressor",
    last_trained: null,
    status: "loading",
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [trendsRes, metricsRes] = await Promise.all([
          adminAPI.getAnalyticsTrends(period),
          adminAPI.getModelMetrics(),
        ]);
        setTrends(trendsRes.data || []);
        setModelMetrics(metricsRes.data);
      } catch (error) {
        console.error("Gagal memuat data prediksi:", error);
        toast.error(t("adminPredictions", "loadFail", language));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, language]);

  const futureTotal = trends
    .filter((t) => t.actual === null || t.actual === 0)
    .reduce((sum, t) => sum + (t.predicted || 0), 0);

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      await adminAPI.retrainAI();
      toast.success(t("adminPredictions", "retrainSuccess", language));

      const [trendsRes, metricsRes] = await Promise.all([
        adminAPI.getAnalyticsTrends(period),
        adminAPI.getModelMetrics(),
      ]);
      setTrends(trendsRes.data || []);
      setModelMetrics(metricsRes.data);
    } catch (error) {
      console.error("Gagal retrain:", error);
      toast.error(t("adminPredictions", "retrainFail", language));
    } finally {
      setIsRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mb-4" />
        <p className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
          {t("adminPredictions", "loading", language)}
        </p>
      </div>
    );
  }

  const formatLastTrained = (isoString) => {
    if (!isoString) return t("adminPredictions", "neverTrained", language);
    return new Date(isoString).toLocaleString(getDateLocale(language), {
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
        title={t("adminPredictions", "title", language)}
        description={t("adminPredictions", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupAI", language) },
          { label: t("adminPredictions", "title", language) },
        ]}
        action={
          <button
            onClick={handleRetrain}
            disabled={isRetraining}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft disabled:opacity-50 duration-300"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRetraining ? "animate-spin" : ""}`}
            />
            {isRetraining
              ? t("adminPredictions", "retrainingBtn", language)
              : t("adminPredictions", "retrainBtn", language)}
          </button>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white dark:bg-gray-800 p-1 rounded-lg border border-admin-border dark:border-gray-700 transition-colors duration-300">
          {[
            { value: 7, label: t("adminPredictions", "days7", language) },
            { value: 14, label: t("adminPredictions", "days14", language) },
            { value: 30, label: t("adminPredictions", "days30", language) },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setPeriod(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                period === tab.value
                  ? "bg-forest dark:bg-sand text-white dark:text-forest-deep shadow-soft"
                  : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-admin-hover dark:hover:bg-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-secondary dark:text-gray-400 flex items-center gap-2 transition-colors duration-300">
          <Brain className="w-4 h-4 text-forest dark:text-sand" />
          <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
            {t("adminPredictions", "modelLabel", language)}{" "}
            {modelMetrics.model_type} (
            {t("adminPredictions", "production", language)})
          </span>
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand transition-colors duration-300">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminPredictions", "accuracy", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {modelMetrics.status === "insufficient_data"
                  ? "-"
                  : `${modelMetrics.accuracy}%`}
              </p>
              <p className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                MAE: ±{modelMetrics.mae}{" "}
                {t("adminPredictions", "peoplePerDay", language)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-info/10 dark:bg-status-info/20 flex items-center justify-center text-status-info transition-colors duration-300">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminPredictions", "r2Score", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {modelMetrics.status === "insufficient_data"
                  ? "-"
                  : modelMetrics.r2_score.toFixed(2)}
              </p>
              <p className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("adminPredictions", "r2Sub", language)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sand/10 dark:bg-sand/20 flex items-center justify-center text-sand transition-colors duration-300">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminPredictions", "totalPred", language)}
              </p>
              <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
                {futureTotal.toLocaleString(
                  language === "id" ? "id-ID" : "en-US",
                )}
              </p>
              <p className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("adminPredictions", "inDaysPrefix", language)} {period}{" "}
                {t("adminPredictions", "daysSuffix", language)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-success/10 dark:bg-status-success/20 flex items-center justify-center text-status-success transition-colors duration-300">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                {t("adminPredictions", "modelStatus", language)}
              </p>
              <p
                className={`font-heading text-xl font-bold ${
                  modelMetrics.status === "active"
                    ? "text-status-success"
                    : modelMetrics.status === "insufficient_data"
                      ? "text-status-warning"
                      : "text-status-danger"
                }`}
              >
                {modelMetrics.status === "active"
                  ? t("adminPredictions", "statusActive", language)
                  : modelMetrics.status === "insufficient_data"
                    ? t("adminPredictions", "statusInsufficient", language)
                    : t("adminPredictions", "statusError", language)}
              </p>
              <p className="text-[10px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {modelMetrics.data_points}{" "}
                {t("adminPredictions", "dataPoints", language)} •{" "}
                {modelMetrics.total_training_samples}{" "}
                {t("adminPredictions", "samples", language)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 mb-6 transition-colors duration-300"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
              <Brain className="w-4 h-4 text-forest dark:text-sand" />
              {t("adminPredictions", "chartTitle", language)}
            </h3>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
              {t("adminPredictions", "chartSub", language)}
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-1 rounded-md transition-colors duration-300">
            {t("dashboard", "realTime", language)}
          </span>
        </div>

        {trends.length === 0 ? (
          <div className="flex items-center justify-center h-[350px] text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("adminPredictions", "noChartData", language)}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart
              data={trends}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="colorConfidence"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#B99A6B" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#B99A6B" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E6E9E3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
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
                    actual: t("adminPredictions", "actual", language),
                    predicted: t("adminPredictions", "predictedAI", language),
                    upper: t("adminPredictions", "upper", language),
                    lower: t("adminPredictions", "lower", language),
                  };
                  return [value, labels[name] || name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", fontWeight: 500 }} />
              <Area
                type="monotone"
                dataKey="upper"
                stroke="none"
                fill="url(#colorConfidence)"
                name={t("adminPredictions", "upper", language)}
                legendType="none"
              />
              <Area
                type="monotone"
                dataKey="lower"
                stroke="none"
                fill="#FFFFFF"
                name={t("adminPredictions", "lower", language)}
                legendType="none"
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#183D32"
                strokeWidth={2.5}
                dot={{ fill: "#183D32", r: 4 }}
                activeDot={{ r: 6 }}
                name={t("adminPredictions", "actual", language)}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#B99A6B"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ fill: "#B99A6B", r: 4 }}
                activeDot={{ r: 6 }}
                name={t("adminPredictions", "predictedAI", language)}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </motion.div>

      {modelMetrics.last_trained && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-status-info/5 dark:bg-status-info/10 border border-status-info/20 dark:border-status-info/30 rounded-xl p-4 mb-6 flex items-center gap-3 transition-colors duration-300"
        >
          <Info className="w-5 h-5 text-status-info flex-shrink-0" />
          <p className="text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
            {t("adminPredictions", "lastTrainedPrefix", language)}{" "}
            <strong>{formatLastTrained(modelMetrics.last_trained)}</strong>{" "}
            {t("adminPredictions", "usingDays", language)}{" "}
            <strong>{modelMetrics.total_training_samples}</strong>{" "}
            {t("adminPredictions", "histDays", language)}
          </p>
        </motion.div>
      )}

      {/* Methodology Explanation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-gradient-to-br from-forest-deep to-forest text-white rounded-xl p-6 shadow-elevated"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
            <Info className="w-5 h-5 text-sand" />
          </div>
          <div>
            <h3 className="font-heading font-semibold text-base">
              {t("adminPredictions", "methodTitle", language)}
            </h3>
            <p className="text-xs text-gray-300 mt-0.5">
              {t("adminPredictions", "methodSub", language)}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" />{" "}
              {t("adminPredictions", "step1Title", language)}
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              {t("adminPredictions", "step1Desc", language)}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <CloudSun className="w-4 h-4" />{" "}
              {t("adminPredictions", "step2Title", language)}
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              {t("adminPredictions", "step2Desc", language)}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <Target className="w-4 h-4" />{" "}
              {t("adminPredictions", "step3Title", language)}
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              {t("adminPredictions", "step3Desc", language)}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminPredictions;
