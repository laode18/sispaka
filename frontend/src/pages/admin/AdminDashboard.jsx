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

const PIE_COLORS = [
  "#183D32",
  "#78917A",
  "#B99A6B",
  "#A5AE91",
  "#5282A8",
  "#C75B55",
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  // State untuk data real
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
        // Fetch paralel untuk performa optimal
        const [statsRes, trendsRes, distRes, sessionsRes, routesRes] =
          await Promise.all([
            adminAPI.getDashboardStats(),
            adminAPI.getAnalyticsTrends(7), // 7 hari terakhir
            adminAPI.getDestDistribution(),
            adminAPI.getActiveSessions(),
            adminAPI.getPopularRoutes(3), // Top 3 rute
          ]);

        setStats(statsRes.data);
        setTrends(trendsRes.data);
        setDistribution(distRes.data);
        setActiveSessions(sessionsRes.data);
        setPopularRoutes(routesRes.data);
      } catch (error) {
        console.error("Gagal memuat dashboard:", error);
        toast.error("Gagal memuat data dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();

    // Auto-refresh setiap 30 detik untuk data real-time
    const interval = setInterval(fetchAllData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Hitung total pengunjung dari tren 7 hari
  const totalWeekVisits = useMemo(
    () => trends.reduce((sum, t) => sum + (t.actual || 0), 0),
    [trends],
  );

  // Hitung perubahan tren (minggu ini vs minggu lalu - simplified)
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
        <Loader2 className="w-10 h-10 text-forest animate-spin mb-4" />
        <p className="text-text-secondary font-medium">
          Memuat data dashboard...
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Dashboard Utama"
        description="Pantau performa kawasan dan aktivitas pengunjung secara real-time."
        breadcrumb={[{ label: "Dashboard" }]}
      />

      {/* KPI Cards + Weather Widget */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Pengunjung Hari Ini"
          value={stats.today_visits.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          change={trendChange}
          trend={trendChange >= 0 ? "up" : "down"}
          delay={0}
        />

        <StatCard
          label="Sedang di Kawasan"
          value={stats.active_visits.toLocaleString()}
          icon={<Activity className="w-5 h-5" />}
          subtitle="Real-time"
          status="live"
          delay={0.1}
        />

        <StatCard
          label="Rata-rata Durasi"
          value={`${stats.avg_duration || 0} mnt`}
          icon={<Clock className="w-5 h-5" />}
          delay={0.2}
        />

        {/* Widget Cuaca Compact */}
        <WeatherWidget variant="compact" />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Tren Kunjungan 7 Hari Terakhir */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-forest" /> Tren Kunjungan (7
                Hari)
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Total {totalWeekVisits.toLocaleString()} pengunjung minggu ini
              </p>
            </div>
            <button
              onClick={() => navigate("/admin/analytics")}
              className="text-xs font-semibold text-forest hover:text-forest-deep flex items-center gap-1"
            >
              Detail <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {trends.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-text-secondary text-sm">
              Belum ada data kunjungan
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
                  formatter={(value) => [`${value} orang`, "Pengunjung"]}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#183D32"
                  fill="url(#colorVisits)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#183D32" }}
                  name="Jumlah Pengunjung"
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
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-forest" /> Distribusi Destinasi
            </h3>
          </div>

          {distribution.length === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary text-sm">
              Belum ada data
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
                      <span className="text-text-secondary truncate max-w-[100px]">
                        {item.name.replace("Gua ", "")}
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

      {/* Bottom Row: Live Sessions & Popular Routes */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Live Sessions (Pengunjung Aktif) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl border border-admin-border overflow-hidden"
        >
          <div className="p-5 border-b border-admin-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-text-primary text-sm">
                Pengunjung Aktif Sekarang
              </h3>
              {activeSessions.length > 0 && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-status-success bg-status-success/10 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />
                  {activeSessions.length} orang
                </span>
              )}
            </div>
            <button
              onClick={() => navigate("/admin/visits")}
              className="text-xs font-semibold text-forest hover:text-forest-deep flex items-center gap-1"
            >
              Lihat Semua <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="max-h-[300px] overflow-y-auto">
            {activeSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-text-secondary">
                <Users className="w-8 h-8 mx-auto mb-2 text-text-secondary/40" />
                Tidak ada pengunjung aktif saat ini
              </div>
            ) : (
              <div className="divide-y divide-admin-border">
                {activeSessions.slice(0, 5).map((session) => (
                  <div
                    key={session.id}
                    className="p-4 hover:bg-admin-hover/30 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-forest/10 flex items-center justify-center text-forest flex-shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">
                          {session.session_token.slice(0, 12)}...
                        </p>
                        <p className="text-xs text-text-secondary truncate">
                          📍 {session.current_location || "Baru check-in"} •{" "}
                          {session.group_size} orang
                        </p>
                      </div>
                    </div>
                    <StatusBadge status="Aktif" variant="success" />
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
          className="bg-white rounded-xl border border-admin-border p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-heading font-semibold text-text-primary text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-forest" /> Rute Terpopuler
            </h3>
            <button
              onClick={() => navigate("/admin/analytics")}
              className="text-xs font-semibold text-forest hover:text-forest-deep flex items-center gap-1"
            >
              Analisis <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {popularRoutes.length === 0 || popularRoutes[0].count === 0 ? (
            <div className="flex items-center justify-center h-[200px] text-text-secondary text-sm">
              Belum ada data rute yang selesai
            </div>
          ) : (
            <div className="space-y-4">
              {popularRoutes.map((route, idx) => (
                <div key={idx} className="group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded-full bg-forest/10 flex items-center justify-center text-xs font-bold text-forest flex-shrink-0">
                        {idx + 1}
                      </div>
                      <p
                        className="text-sm font-medium text-text-primary truncate"
                        title={route.route}
                      >
                        {route.route}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-forest ml-2 flex-shrink-0">
                      {route.count}x
                    </span>
                  </div>
                  <div className="w-full bg-admin-bg rounded-full h-1.5 overflow-hidden ml-8">
                    <div
                      className="h-full bg-forest rounded-full transition-all duration-700"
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
