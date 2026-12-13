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
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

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
  const { language } = useAppSettings();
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
    day: t("adminAnalytics", "periodDay", language),
    week: t("adminAnalytics", "period7d", language),
    month: t("adminAnalytics", "period30d", language),
    year: t("adminAnalytics", "period1y", language),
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
        toast.error(t("adminAnalytics", "loadFail", language));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, language]);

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
        : { name: t("adminAnalytics", "noData", language), percentage: 0 },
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
          name: t("adminAnalytics", "visitTrendTitle", language),
          rows: trends.map((t) => ({
            Tanggal: t.date,
            [t("adminAnalytics", "actual", language)]: t.actual ?? 0,
            [t("adminAnalytics", "predictedAI", language)]: t.predicted ?? 0,
          })),
        },
        {
          name: t("adminAnalytics", "monthlyTitle", language),
          rows: monthlyData.map((m) => ({
            Bulan: m.month,
            [t("adminAnalytics", "totalVisitors", language)]: m.visitors,
          })),
        },
        {
          name: t("adminAnalytics", "weatherTitle", language),
          rows: weatherData.map((w) => ({
            [t("contact", "catOther", language) === "Lainnya"
              ? "Kondisi Cuaca"
              : t("adminAnalytics", "weatherTitle", language).split(" ")[0] +
                " " +
                w.weather]: w.weather,
            [t("adminAnalytics", "totalVisitors", language)]: w.visitors,
          })),
        },
        {
          name: t("adminAnalytics", "destDistTitle", language),
          rows: destDistribution.map((d) => ({
            [t("adminDestinations", "colDest", language)]: d.name,
            [t("adminAnalytics", "totalVisitors", language)]: d.value,
            Persentase: `${d.percentage}%`,
          })),
        },
      ].filter((s) => s.rows.length > 0);

      if (sections.length === 0) {
        toast.warning(t("adminAnalytics", "noExportData", language));
        return;
      }

      const options = {
        title: t("adminAnalytics", "title", language),
        sections,
        meta: [
          [
            t("adminAnalytics", "periodPrefix", language).replace(":", ""),
            periodLabels[period],
          ],
          [
            t("adminAnalytics", "totalVisitors", language),
            totalVisitors.toLocaleString(language === "id" ? "id-ID" : "en-US"),
          ],
        ],
      };

      if (format === "Excel") await exportToExcel(null, filename, options);
      else if (format === "PDF")
        exportToPDF(
          null,
          filename,
          t("adminAnalytics", "title", language),
          options,
        );
      else exportToCSV(sections[0].rows, filename);

      toast.success(t("adminAnalytics", "exportSuccess", language));
    } catch (error) {
      console.error("Gagal mengekspor analitik:", error);
      toast.error(t("adminAnalytics", "exportFail", language));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mb-4" />
        <p className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
          {t("adminAnalytics", "loading", language)}
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t("adminAnalytics", "title", language)}
        description={t("adminAnalytics", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupAI", language) },
          { label: t("adminAnalytics", "title", language) },
        ]}
        action={
          <div className="flex items-center gap-2">
            {["Excel", "PDF", "CSV"].map((fmt) => (
              <button
                key={fmt}
                onClick={() => handleExport(fmt)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  fmt === "Excel"
                    ? "bg-forest dark:bg-sand text-white dark:text-forest-deep hover:bg-forest-deep dark:hover:bg-sand-light shadow-soft"
                    : "bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 text-text-primary dark:text-gray-100 hover:bg-forest/5 dark:hover:bg-gray-700"
                }`}
              >
                <Download className="w-4 h-4" /> {fmt}
              </button>
            ))}
          </div>
        }
      />

      {/* Period Filter */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex bg-white dark:bg-gray-800 p-1 rounded-lg border border-admin-border dark:border-gray-700 transition-colors duration-300">
          {[
            { value: "day", label: t("adminAnalytics", "periodDay", language) },
            { value: "week", label: t("adminAnalytics", "period7d", language) },
            {
              value: "month",
              label: t("adminAnalytics", "period30d", language),
            },
            { value: "year", label: t("adminAnalytics", "period1y", language) },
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
        <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
          {t("adminAnalytics", "periodPrefix", language)}{" "}
          <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
            {periodLabels[period]}
          </span>
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label={t("adminAnalytics", "totalVisitors", language)}
          value={totalVisitors.toLocaleString(
            language === "id" ? "id-ID" : "en-US",
          )}
          icon={<Users className="w-5 h-5" />}
          delay={0}
        />
        <StatCard
          label={t("adminAnalytics", "avgDuration", language)}
          value={`${stats.avg_duration || 0} ${t("common", "minutes", language)}`}
          icon={<Clock className="w-5 h-5" />}
          delay={0.1}
        />
        <StatCard
          label={t("adminAnalytics", "topDest", language)}
          value={
            topDestination.name.length > 15
              ? topDestination.name.substring(0, 15) + "..."
              : topDestination.name
          }
          icon={<MapPin className="w-5 h-5" />}
          delay={0.2}
        />
        <StatCard
          label={t("adminAnalytics", "peakHour", language)}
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
          className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <TrendingUp className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "visitTrendTitle", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("adminAnalytics", "visitTrendSub", language)}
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
                name={t("adminAnalytics", "actual", language)}
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#B99A6B"
                strokeDasharray="5 5"
                name={t("adminAnalytics", "predictedAI", language)}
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
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <MapPin className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "destDistTitle", language)}
              </h3>
            </div>
          </div>
          {destDistribution.length === 0 ? (
            <div className="flex items-center justify-center h-[180px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("adminAnalytics", "noData", language)}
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
                      <span className="text-text-secondary dark:text-gray-400 truncate max-w-[120px] transition-colors duration-300">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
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
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <Calendar className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "monthlyTitle", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("adminAnalytics", "monthlySub", language)}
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
                name={t("adminAnalytics", "totalVisitors", language)}
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <CloudSun className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "weatherTitle", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("adminAnalytics", "weatherSub", language)}
              </p>
            </div>
          </div>
          {weatherData.length === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("adminAnalytics", "noWeatherData", language)}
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
                <Bar
                  dataKey="visitors"
                  name={t("adminAnalytics", "totalVisitors", language)}
                >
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
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <Clock className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "hourlyTitle", language)}
              </h3>
            </div>
            <StatusBadge
              status={`${t("adminAnalytics", "peakBadge", language)} ${peakHour.hour}`}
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
                formatter={(value) => [
                  `${value} ${t("dashboard", "visitorsTooltipUnit", language)}`,
                  t("dashboard", "visitorsTooltipLabel", language),
                ]}
              />
              <Bar
                dataKey="visitors"
                fill="#183D32"
                radius={[6, 6, 0, 0]}
                name={t("adminAnalytics", "totalVisitors", language)}
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <Activity className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("adminAnalytics", "routesTitle", language)}
              </h3>
            </div>
            <span className="text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-1 rounded-md">
              {t("dashboard", "realTime", language)}
            </span>
          </div>
          {popularRoutes.length === 0 || popularRoutes[0].count === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("adminAnalytics", "noCompletedRoutes", language)}
            </div>
          ) : (
            <div className="space-y-3">
              {popularRoutes.map((route, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-admin-border dark:border-gray-700 hover:border-sage/40 dark:hover:border-sage/60 transition-colors duration-300"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-forest/10 dark:bg-forest/20 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                        <span className="text-xs font-bold text-forest dark:text-sand transition-colors duration-300">
                          {route.rank}
                        </span>
                      </div>
                      <p
                        className="text-sm font-medium text-text-primary dark:text-gray-100 truncate transition-colors duration-300"
                        title={route.route}
                      >
                        {route.route}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-forest dark:text-sand bg-forest/10 dark:bg-sand/10 px-2 py-1 rounded-md flex-shrink-0 transition-colors duration-300">
                      {route.percentage}%
                    </span>
                  </div>
                  <div className="ml-9">
                    <div className="flex items-center justify-between text-xs text-text-secondary dark:text-gray-400 mb-1.5 transition-colors duration-300">
                      <span>
                        {route.count}{" "}
                        {t("adminAnalytics", "sessionsUnit", language)}
                      </span>
                      <span>
                        {route.percentage}%{" "}
                        {t("adminAnalytics", "ofTotal", language)}
                      </span>
                    </div>
                    <div className="w-full bg-admin-bg dark:bg-gray-700 rounded-full h-1.5 overflow-hidden transition-colors duration-300">
                      <div
                        className="h-full bg-forest dark:bg-sand rounded-full transition-all duration-500"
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
