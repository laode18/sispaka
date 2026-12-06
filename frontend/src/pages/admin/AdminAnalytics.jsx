import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Users,
  Clock,
  MapPin,
  ArrowUpRight,
  Download,
  BarChart3,
  Activity,
  Loader2,
  CloudSun,
  Calendar,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";

const PIE_COLORS = [
  "#183D32",
  "#78917A",
  "#B99A6B",
  "#A5AE91",
  "#5282A8",
  "#C75B55",
];
const WEATHER_COLORS = [
  "#3B82F6",
  "#60A5FA",
  "#9CA3AF",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
];

const AdminAnalytics = () => {
  const [period, setPeriod] = useState("week");
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({ today_visits: 0, avg_duration: 0 });
  const [trends, setTrends] = useState([]);
  const [destDistribution, setDestDistribution] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [popularRoutes, setPopularRoutes] = useState([]);

  const [monthlyData, setMonthlyData] = useState([]);
  const [weatherData, setWeatherData] = useState([]);

  const periodLabels = {
    day: "Hari Ini",
    week: "7 Hari Terakhir",
    month: "30 Hari Terakhir",
    year: "Tahun Ini",
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const days =
          period === "week"
            ? 7
            : period === "month"
              ? 30
              : period === "year"
                ? 365
                : 1;

        const [
          statsRes,
          trendsRes,
          distRes,
          hourlyRes,
          routesRes,
          monthlyRes,
          weatherRes,
        ] = await Promise.all([
          adminAPI.getDashboardStats(),
          adminAPI.getAnalyticsTrends(days),
          adminAPI.getDestDistribution(),
          adminAPI.getHourlyPattern(),
          adminAPI.getPopularRoutes(4),
          adminAPI.getMonthlyVisits(),
          adminAPI.getWeatherVisits(),
        ]);

        setStats(statsRes.data);
        setTrends(trendsRes.data);
        setDestDistribution(distRes.data);
        setHourlyData(hourlyRes.data);
        setPopularRoutes(routesRes.data);
        setMonthlyData(monthlyRes.data);
        setWeatherData(weatherRes.data);
      } catch (error) {
        console.error("Gagal memuat analitik:", error);
        toast.error("Gagal memuat data analitik dari server.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period]);

  const totalVisitors = useMemo(
    () => trends.reduce((sum, item) => sum + (item.actual || 0), 0),
    [trends],
  );
  const peakHour = useMemo(
    () =>
      hourlyData.reduce(
        (max, item) => (item.visitors > max.visitors ? item : max),
        { hour: "-", visitors: 0 },
      ),
    [hourlyData],
  );
  const topDestination = useMemo(
    () =>
      destDistribution.length > 0
        ? destDistribution[0]
        : { name: "Belum ada data", percentage: 0 },
    [destDistribution],
  );

  const handleExport = async (format) => {
    try {
      const { exportToExcel, exportToCSV, exportToPDF } =
        await import("../../utils/exportUtils");

      const today = new Date().toISOString().split("T")[0];
      const filename = `Analitik_Kawasan_${today}`;

      const sections = [
        {
          name: "Tren Kunjungan",
          rows: trends.map((t) => ({
            Tanggal: t.date,
            "Pengunjung Aktual": t.actual ?? 0,
            "Prediksi AI": t.predicted ?? 0,
          })),
        },
        {
          name: "Tren Bulanan",
          rows: monthlyData.map((m) => ({
            Bulan: m.month,
            "Total Pengunjung": m.visitors,
          })),
        },
        {
          name: "Distribusi Cuaca",
          rows: weatherData.map((w) => ({
            "Kondisi Cuaca": w.weather,
            "Jumlah Kunjungan": w.visitors,
          })),
        },
        {
          name: "Distribusi Destinasi",
          rows: destDistribution.map((d) => ({
            Destinasi: d.name,
            "Jumlah Kunjungan": d.value,
            Persentase: `${d.percentage}%`,
          })),
        },
      ].filter((s) => s.rows.length > 0);

      if (sections.length === 0) {
        toast.warning("Tidak ada data analitik untuk diekspor.");
        return;
      }

      const options = {
        title: "Laporan Analisis Kunjungan Kawasan",
        sections,
        meta: [
          ["Periode", periodLabels[period]],
          ["Total Pengunjung", totalVisitors.toLocaleString("id-ID")],
        ],
      };

      if (format === "Excel") await exportToExcel(null, filename, options);
      else if (format === "PDF")
        exportToPDF(null, filename, "Laporan Analisis", options);
      else exportToCSV(sections[0].rows, filename);

      toast.success(`File analitik ${format} berhasil diunduh.`);
    } catch (error) {
      console.error("Gagal mengekspor analitik:", error);
      toast.error("Gagal mengekspor laporan analitik.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest animate-spin mb-4" />
        <p className="text-text-secondary font-medium">
          Memuat data analitik...
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Analisis Kunjungan"
        description="Analisis tren, pola, cuaca, dan perilaku wisatawan berbasis data real."
        breadcrumb={[
          { label: "Analisis & AI" },
          { label: "Analisis Kunjungan" },
        ]}
        action={
          <div className="flex items-center gap-2">
            {["Excel", "PDF", "CSV"].map((fmt) => (
              <button
                key={fmt}
                onClick={() => handleExport(fmt)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${fmt === "Excel" ? "bg-forest text-white hover:bg-forest-deep shadow-soft" : "bg-white border border-admin-border text-text-primary hover:bg-forest/5"}`}
              >
                <Download className="w-4 h-4" /> {fmt}
              </button>
            ))}
          </div>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white p-1 rounded-lg border border-admin-border">
          {[
            { value: "day", label: "Harian" },
            { value: "week", label: "Mingguan" },
            { value: "month", label: "Bulanan" },
            { value: "year", label: "Tahunan" },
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
        <p className="text-sm text-text-secondary">
          Periode:{" "}
          <span className="font-semibold text-text-primary">
            {periodLabels[period]}
          </span>
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Pengunjung"
          value={totalVisitors.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          delay={0}
        />
        <StatCard
          label="Rata-rata Durasi"
          value={`${stats.avg_duration || 0} mnt`}
          icon={<Clock className="w-5 h-5" />}
          delay={0.1}
        />
        <StatCard
          label="Destinasi Terpopuler"
          value={
            topDestination.name.length > 15
              ? topDestination.name.substring(0, 15) + "..."
              : topDestination.name
          }
          icon={<MapPin className="w-5 h-5" />}
          delay={0.2}
        />
        <StatCard
          label="Jam Tertinggi"
          value={peakHour.hour}
          icon={<Activity className="w-5 h-5" />}
          delay={0.3}
        />
      </div>

      {/* Charts Row 1: Tren & Distribusi */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-forest" /> Tren Kunjungan
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Jumlah pengunjung aktual vs prediksi AI
              </p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={trends}>
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#183D32" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#183D32" stopOpacity={0} />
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
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="actual"
                stroke="#183D32"
                fill="url(#colorActual)"
                name="Aktual"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#B99A6B"
                strokeDasharray="5 5"
                name="Prediksi AI"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-forest" /> Distribusi Destinasi
              </h3>
            </div>
          </div>
          {destDistribution.length === 0 ? (
            <div className="flex items-center justify-center h-[180px] text-text-secondary text-sm">
              Belum ada data
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={destDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {destDistribution.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {destDistribution.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                        }}
                      />
                      <span className="text-text-secondary truncate max-w-[120px]">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-semibold text-text-primary">
                      {item.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Charts Row 2: Bulanan & Cuaca */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-forest" /> Tren Kunjungan
                Bulanan
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Total pengunjung per bulan (2 tahun terakhir)
              </p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={monthlyData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E6E9E3"
                vertical={false}
              />
              <XAxis
                dataKey="month"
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
              />
              <Bar
                dataKey="visitors"
                fill="#78917A"
                radius={[6, 6, 0, 0]}
                name="Pengunjung"
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-forest" /> Pengunjung
                Berdasarkan Cuaca
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Korelasi kondisi cuaca saat check-in dengan jumlah kunjungan
              </p>
            </div>
          </div>
          {weatherData.length === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary text-sm">
              Belum ada data cuaca
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart layout="vertical" data={weatherData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E6E9E3"
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  type="number"
                  stroke="#727A73"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  dataKey="weather"
                  type="category"
                  stroke="#727A73"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={100}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #E6E9E3",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="visitors" name="Pengunjung">
                  {weatherData.map((_, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={WEATHER_COLORS[idx % WEATHER_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* Charts Row 3: Jam & Rute */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-forest" /> Pola Jam Kunjungan
              </h3>
            </div>
            <StatusBadge
              status={`Puncak: ${peakHour.hour}`}
              variant="warning"
            />
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={hourlyData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E6E9E3"
                vertical={false}
              />
              <XAxis
                dataKey="hour"
                stroke="#727A73"
                fontSize={10}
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
                formatter={(value) => [`${value} Pengunjung`, "Total"]}
              />
              <Bar
                dataKey="visitors"
                fill="#183D32"
                radius={[6, 6, 0, 0]}
                name="Pengunjung"
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-forest" /> Pola Rute Populer
              </h3>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
              REAL-TIME
            </span>
          </div>
          {popularRoutes.length === 0 || popularRoutes[0].count === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary text-sm">
              Belum ada data rute yang selesai.
            </div>
          ) : (
            <div className="space-y-3">
              {popularRoutes.map((route, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-admin-border hover:border-sage/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-forest/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-forest">
                          {route.rank}
                        </span>
                      </div>
                      <p
                        className="text-sm font-medium text-text-primary truncate"
                        title={route.route}
                      >
                        {route.route}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-forest bg-forest/10 px-2 py-1 rounded-md flex-shrink-0">
                      {route.percentage}%
                    </span>
                  </div>
                  <div className="ml-9">
                    <div className="flex items-center justify-between text-xs text-text-secondary mb-1.5">
                      <span>{route.count} sesi kunjungan</span>
                      <span>{route.percentage}% dari total</span>
                    </div>
                    <div className="w-full bg-admin-bg rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-forest rounded-full transition-all duration-500"
                        style={{ width: `${route.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AdminAnalytics;
