import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Users,
  MapPin,
  Clock,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Loader2,
  BarChart3,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";
import WeatherWidget from "../../components/WeatherWidget";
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

const AdminDashboard = () => {
  const { language } = useAppSettings();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    today_visits: 0,
    active_visits: 0,
    avg_duration: 0,
    active_destinations: 0,
    avg_rating: 0,
  });
  const [trends, setTrends] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [popularRoutes, setPopularRoutes] = useState([]);

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        const [statsRes, trendsRes, distRes, sessionsRes, routesRes] =
          await Promise.all([
            adminAPI.getDashboardStats(),
            adminAPI.getAnalyticsTrends(7),
            adminAPI.getDestDistribution(),
            adminAPI.getActiveSessions(),
            adminAPI.getPopularRoutes(3),
          ]);

        setStats(statsRes.data);
        setTrends(trendsRes.data);
        setDistribution(distRes.data);
        setActiveSessions(sessionsRes.data);
        setPopularRoutes(routesRes.data);
      } catch (error) {
        console.error("Gagal memuat dashboard:", error);
        toast.error(t("dashboard", "loadFail", language));
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
    const interval = setInterval(fetchAllData, 30000);
    return () => clearInterval(interval);
  }, [language]);

  const totalWeekVisits = useMemo(
    () => trends.reduce((sum, t) => sum + (t.actual || 0), 0),
    [trends],
  );

  const trendChange = useMemo(() => {
    if (trends.length < 2) return 0;
    const recent = trends.slice(-3).reduce((s, t) => s + (t.actual || 0), 0);
    const older = trends.slice(0, 3).reduce((s, t) => s + (t.actual || 0), 0);
    if (older === 0) return 0;
    return Math.round(((recent - older) / older) * 100);
  }, [trends]);

  if (loading && !stats.today_visits) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mb-4" />
        <p className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
          {t("dashboard", "loading", language)}
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t("dashboard", "title", language)}
        description={t("dashboard", "description", language)}
        breadcrumb={[{ label: t("nav", "adminDashboard", language) }]}
      />

      {/* KPI Cards + Weather Widget */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label={t("dashboard", "todayVisitors", language)}
          value={stats.today_visits.toLocaleString(
            language === "id" ? "id-ID" : "en-US",
          )}
          icon={<Users className="w-5 h-5" />}
          change={trendChange}
          trend={trendChange >= 0 ? "up" : "down"}
          delay={0}
        />

        <StatCard
          label={t("dashboard", "activeInArea", language)}
          value={stats.active_visits.toLocaleString(
            language === "id" ? "id-ID" : "en-US",
          )}
          icon={<Activity className="w-5 h-5" />}
          subtitle={t("dashboard", "realTime", language)}
          status="live"
          delay={0.1}
        />

        <StatCard
          label={t("dashboard", "avgDuration", language)}
          value={`${stats.avg_duration || 0} ${t("common", "minutes", language)}`}
          icon={<Clock className="w-5 h-5" />}
          delay={0.2}
        />

        <WeatherWidget variant="compact" />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Tren Kunjungan 7 Hari Terakhir */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
                <BarChart3 className="w-4 h-4 text-forest dark:text-sand" />{" "}
                {t("dashboard", "weeklyTrend", language)}
              </h3>
              <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                {t("dashboard", "totalPrefix", language)}{" "}
                {totalWeekVisits.toLocaleString(
                  language === "id" ? "id-ID" : "en-US",
                )}{" "}
                {t("dashboard", "totalThisWeek", language)}
              </p>
            </div>
            <button
              onClick={() => navigate("/admin/analytics")}
              className="text-xs font-semibold text-forest dark:text-sand hover:text-forest-deep dark:hover:text-sand-light flex items-center gap-1 transition-colors duration-300"
            >
              {t("dashboard", "detail", language)}{" "}
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {trends.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("dashboard", "noVisitData", language)}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(value) => [
                    `${value} ${t("dashboard", "visitorsTooltipUnit", language)}`,
                    t("dashboard", "visitorsTooltipLabel", language),
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#183D32"
                  fill="url(#colorVisits)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#183D32" }}
                  name={t("dashboard", "todayVisitors", language)}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Distribusi Destinasi */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
              <MapPin className="w-4 h-4 text-forest dark:text-sand" />{" "}
              {t("dashboard", "destDistribution", language)}
            </h3>
          </div>

          {distribution.length === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("dashboard", "noData", language)}
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {distribution.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {distribution.slice(0, 4).map((item, idx) => (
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
                      <span className="text-text-secondary dark:text-gray-400 truncate max-w-[100px] transition-colors duration-300">
                        {item.name.replace("Gua ", "")}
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

      {/* Bottom Row: Live Sessions & Popular Routes */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Live Sessions (Pengunjung Aktif) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden transition-colors duration-300"
        >
          <div className="p-5 border-b border-admin-border dark:border-gray-700 flex items-center justify-between transition-colors duration-300">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-forest dark:text-sand" />
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm transition-colors duration-300">
                {t("dashboard", "activeNow", language)}
              </h3>
              {activeSessions.length > 0 && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />
                  {activeSessions.length} {t("dashboard", "people", language)}
                </span>
              )}
            </div>
            <button
              onClick={() => navigate("/admin/visits")}
              className="text-xs font-semibold text-forest dark:text-sand hover:text-forest-deep dark:hover:text-sand-light flex items-center gap-1 transition-colors duration-300"
            >
              {t("dashboard", "viewAll", language)}{" "}
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="max-h-[300px] overflow-y-auto">
            {activeSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                <Users className="w-8 h-8 mx-auto mb-2 text-text-secondary/40 dark:text-gray-500" />
                {t("dashboard", "noActive", language)}
              </div>
            ) : (
              <div className="divide-y divide-admin-border dark:divide-gray-700 transition-colors duration-300">
                {activeSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="p-4 hover:bg-admin-hover/30 dark:hover:bg-gray-700/50 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-forest/10 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand flex-shrink-0 transition-colors duration-300">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary dark:text-gray-100 truncate transition-colors duration-300">
                          {session.session_token.slice(0, 12)}...
                        </p>
                        <p className="text-xs text-text-secondary dark:text-gray-400 truncate transition-colors duration-300">
                          📍{" "}
                          {session.current_location ||
                            t("dashboard", "justCheckedIn", language)}{" "}
                          • {session.group_size}{" "}
                          {t("dashboard", "people", language)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={t("dashboard", "active", language)}
                      variant="success"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Popular Routes (Rute Populer) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base flex items-center gap-2 transition-colors duration-300">
              <TrendingUp className="w-4 h-4 text-forest dark:text-sand" />{" "}
              {t("dashboard", "popularRoutes", language)}
            </h3>
            <button
              onClick={() => navigate("/admin/analytics")}
              className="text-xs font-semibold text-forest dark:text-sand hover:text-forest-deep dark:hover:text-sand-light flex items-center gap-1 transition-colors duration-300"
            >
              {t("dashboard", "analysis", language)}{" "}
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {popularRoutes.length === 0 || popularRoutes[0].count === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary dark:text-gray-400 text-sm transition-colors duration-300">
              {t("dashboard", "noRoutes", language)}
            </div>
          ) : (
            <div className="space-y-4">
              {popularRoutes.map((route, idx) => (
                <div key={idx} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded-full bg-forest/10 dark:bg-forest/20 flex items-center justify-center text-xs font-bold text-forest dark:text-sand flex-shrink-0 transition-colors duration-300">
                        {idx + 1}
                      </div>
                      <p
                        className="text-sm font-medium text-text-primary dark:text-gray-100 truncate transition-colors duration-300"
                        title={route.route}
                      >
                        {route.route}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-forest dark:text-sand ml-2 flex-shrink-0 transition-colors duration-300">
                      {route.count}x
                    </span>
                  </div>
                  <div className="w-full bg-admin-bg dark:bg-gray-700 rounded-full h-1.5 overflow-hidden ml-8 transition-colors duration-300">
                    <div
                      className="h-full bg-forest dark:bg-sand rounded-full transition-all duration-700"
                      style={{ width: `${route.percentage}%` }}
                    />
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

export default AdminDashboard;
