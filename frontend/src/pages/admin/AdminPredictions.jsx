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

const AdminPredictions = () => {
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
        toast.error("Gagal memuat data prediksi dari server.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period]);

  const futureTotal = trends
    .filter((t) => t.actual === null || t.actual === 0)
    .reduce((sum, t) => sum + (t.predicted || 0), 0);

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      await adminAPI.retrainAI();
      toast.success("✅ Model AI berhasil dilatih ulang dengan data terbaru!");

      // Refresh data setelah retrain
      const [trendsRes, metricsRes] = await Promise.all([
        adminAPI.getAnalyticsTrends(period),
        adminAPI.getModelMetrics(),
      ]);
      setTrends(trendsRes.data || []);
      setModelMetrics(metricsRes.data);
    } catch (error) {
      console.error("Gagal retrain:", error);
      toast.error("Gagal melatih ulang model AI.");
    } finally {
      setIsRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest animate-spin mb-4" />
        <p className="text-text-secondary font-medium">
          Memuat data prediksi AI...
        </p>
      </div>
    );
  }

  // Format tanggal training terakhir
  const formatLastTrained = (isoString) => {
    if (!isoString) return "Belum pernah";
    return new Date(isoString).toLocaleString("id-ID", {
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
        title="Prediksi Kunjungan AI"
        description="Estimasi jumlah pengunjung dan kepadatan kawasan berbasis machine learning."
        breadcrumb={[{ label: "Analisis & AI" }, { label: "Prediksi AI" }]}
        action={
          <button
            onClick={handleRetrain}
            disabled={isRetraining}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRetraining ? "animate-spin" : ""}`}
            />
            {isRetraining ? "Melatih Model..." : "Retrain Model"}
          </button>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white p-1 rounded-lg border border-admin-border">
          {[
            { value: 7, label: "7 Hari" },
            { value: 14, label: "14 Hari" },
            { value: 30, label: "30 Hari" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setPeriod(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                period === tab.value
                  ? "bg-forest text-white shadow-soft"
                  : "text-text-secondary hover:text-text-primary hover:bg-admin-hover"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-secondary flex items-center gap-2">
          <Brain className="w-4 h-4 text-forest" />
          <span className="font-semibold text-text-primary">
            Model: {modelMetrics.model_type} (Production)
          </span>
        </p>
      </div>

      {/* KPI Cards (Data dari Backend, Bukan Hitungan Frontend) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Akurasi Model (dari backend) */}
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-forest/5 flex items-center justify-center text-forest">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Akurasi Model
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
                {modelMetrics.status === "insufficient_data"
                  ? "-"
                  : `${modelMetrics.accuracy}%`}
              </p>
              <p className="text-[10px] text-text-secondary">
                MAE: ±{modelMetrics.mae} orang/hari
              </p>
            </div>
          </div>
        </div>

        {/* R² Score (Indikator Kualitas Model) */}
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-info/10 flex items-center justify-center text-status-info">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                R² Score
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
                {modelMetrics.status === "insufficient_data"
                  ? "-"
                  : modelMetrics.r2_score.toFixed(2)}
              </p>
              <p className="text-[10px] text-text-secondary">
                Koefisien determinasi
              </p>
            </div>
          </div>
        </div>

        {/* Total Prediksi Masa Depan */}
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sand/10 flex items-center justify-center text-sand">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Total Prediksi
              </p>
              <p className="font-heading text-xl font-bold text-text-primary">
                {futureTotal.toLocaleString()}
              </p>
              <p className="text-[10px] text-text-secondary">
                Dalam {period} hari ke depan
              </p>
            </div>
          </div>
        </div>

        {/* Status Model & Data Points */}
        <div className="bg-white rounded-xl border border-admin-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-status-success/10 flex items-center justify-center text-status-success">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                Status Model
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
                  ? "Aktif"
                  : modelMetrics.status === "insufficient_data"
                    ? "Data Kurang"
                    : "Error"}
              </p>
              <p className="text-[10px] text-text-secondary">
                {modelMetrics.data_points} data points •{" "}
                {modelMetrics.total_training_samples} sampel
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
        className="bg-white rounded-xl border border-admin-border p-6 mb-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
              <Brain className="w-4 h-4 text-forest" />
              Aktual vs Prediksi Kunjungan
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Area berwarna menunjukkan interval kepercayaan (±20%) dari
              prediksi AI.
            </p>
          </div>
          <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
            REAL-TIME DATA
          </span>
        </div>

        {trends.length === 0 ? (
          <div className="flex items-center justify-center h-[350px] text-text-secondary">
            Belum ada data yang cukup untuk menampilkan grafik prediksi.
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
                    actual: "Aktual",
                    predicted: "Prediksi AI",
                    upper: "Batas Atas",
                    lower: "Batas Bawah",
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
                name="Batas Atas"
                legendType="none"
              />
              <Area
                type="monotone"
                dataKey="lower"
                stroke="none"
                fill="#FFFFFF"
                name="Batas Bawah"
                legendType="none"
              />

              <Line
                type="monotone"
                dataKey="actual"
                stroke="#183D32"
                strokeWidth={2.5}
                dot={{ fill: "#183D32", r: 4 }}
                activeDot={{ r: 6 }}
                name="Aktual"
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
                name="Prediksi AI"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </motion.div>

      {/* Info Box: Training Terakhir */}
      {modelMetrics.last_trained && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-status-info/5 border border-status-info/20 rounded-xl p-4 mb-6 flex items-center gap-3"
        >
          <Info className="w-5 h-5 text-status-info flex-shrink-0" />
          <p className="text-sm text-text-primary">
            Model terakhir dilatih pada{" "}
            <strong>{formatLastTrained(modelMetrics.last_trained)}</strong>{" "}
            menggunakan{" "}
            <strong>{modelMetrics.total_training_samples} hari</strong> data
            historis.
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
              Metodologi Prediksi (Explainable AI)
            </h3>
            <p className="text-xs text-gray-300 mt-0.5">
              Bagaimana sistem menghitung angka di atas?
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" /> 1. Basis Data Historis
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              Sistem mengambil data kunjungan harian aktual dari database
              (minimal 1 tahun terakhir) sebagai fondasi perhitungan yang solid.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <CloudSun className="w-4 h-4" /> 2. Feature Engineering &
              Algoritma
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              Menggunakan <strong>Random Forest Regressor</strong> dengan fitur:
              Bulan, Hari dalam Minggu, Status Akhir Pekan, dan Kondisi Cuaca
              (Weather Encoding).
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-semibold text-sand mb-2 flex items-center gap-2">
              <Target className="w-4 h-4" /> 3. Evaluasi & Interval
            </h4>
            <p className="text-xs text-gray-200 leading-relaxed">
              Model dievaluasi menggunakan <strong>MAE</strong> dan{" "}
              <strong>R² Score</strong> pada data test (20%). Batas kepercayaan:{" "}
              <strong>±20%</strong> dari nilai prediksi.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminPredictions;
