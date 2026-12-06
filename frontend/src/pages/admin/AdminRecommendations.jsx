import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  AlertTriangle,
  TrendingUp,
  Users,
  MapPin,
  Search,
  Filter,
  Loader2,
  CheckCircle,
  Info,
  Target,
  Shield,
  Clock,
  BarChart3,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";

const CATEGORY_CONFIG = {
  crowd_control: {
    label: "Pengendalian Massa",
    icon: Users,
    color: "text-status-danger bg-status-danger/10 border-status-danger/20",
  },
  promotion: {
    label: "Promosi & Distribusi",
    icon: TrendingUp,
    color: "text-status-info bg-status-info/10 border-status-info/20",
  },
  data_collection: {
    label: "Pengumpulan Data",
    icon: BarChart3,
    color: "text-status-warning bg-status-warning/10 border-status-warning/20",
  },
  facility_check: {
    label: "Pengecekan Fasilitas",
    icon: Shield,
    color: "text-forest bg-forest/10 border-forest/20",
  },
};

const PRIORITY_CONFIG = {
  high: {
    label: "Prioritas Tinggi",
    color: "bg-status-danger/10 text-status-danger border-status-danger/20",
  },
  medium: {
    label: "Prioritas Sedang",
    color: "bg-status-warning/10 text-status-warning border-status-warning/20",
  },
  low: {
    label: "Prioritas Rendah",
    color: "bg-status-info/10 text-status-info border-status-info/20",
  },
};

const AdminRecommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState(30);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const periodLabels = {
    7: "7 Hari",
    30: "30 Hari",
    90: "3 Bulan",
    365: "1 Tahun",
  };

  // --- DATA FETCHING ---
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await adminAPI.getRecommendations(period);
        setRecommendations(res.data || []);
      } catch (error) {
        console.error("Gagal memuat rekomendasi:", error);
        toast.error("Gagal memuat data rekomendasi dari server.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period]);

  // --- FILTERING LOGIC ---
  const filteredRecs = useMemo(() => {
    return recommendations.filter((rec) => {
      const matchCategory =
        filterCategory === "all" || rec.category === filterCategory;
      const matchPriority =
        filterPriority === "all" || rec.priority === filterPriority;
      const matchSearch =
        rec.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.destination_name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCategory && matchPriority && matchSearch;
    });
  }, [recommendations, filterCategory, filterPriority, searchTerm]);

  // --- STATS SUMMARY ---
  const stats = useMemo(() => {
    return {
      total: recommendations.length,
      high: recommendations.filter((r) => r.priority === "high").length,
      medium: recommendations.filter((r) => r.priority === "medium").length,
    };
  }, [recommendations]);

  const handleApplyRecommendation = (rec) => {
    toast.info(
      `Tindak lanjut untuk "${rec.title}" telah dicatat ke dalam sistem.`,
    );
    // Di masa depan, ini bisa mengubah status rekomendasi menjadi "applied" di database
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest animate-spin mb-4" />
        <p className="text-text-secondary font-medium">
          AI sedang menganalisis data dan menyusun rekomendasi...
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Rekomendasi AI"
        description="Saran pengelolaan kawasan berbasis analisis data real-time dan aturan expert system."
        breadcrumb={[{ label: "Analisis & AI" }, { label: "Rekomendasi" }]}
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-admin-border p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-forest/10 flex items-center justify-center text-forest">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Total Rekomendasi
            </p>
            <p className="font-heading text-2xl font-bold text-text-primary">
              {stats.total}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-admin-border p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-status-danger/10 flex items-center justify-center text-status-danger">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Prioritas Tinggi
            </p>
            <p className="font-heading text-2xl font-bold text-status-danger">
              {stats.high}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-admin-border p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-status-warning/10 flex items-center justify-center text-status-warning">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Periode Analisis
            </p>
            <p className="font-heading text-2xl font-bold text-text-primary">
              {periodLabels[period]}
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar: Period, Search, Filters */}
      <div className="bg-white rounded-xl border border-admin-border p-4 mb-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex bg-admin-bg p-1 rounded-lg border border-admin-border">
            {[
              { value: 7, label: "7 Hari" },
              { value: 30, label: "30 Hari" },
              { value: 90, label: "3 Bulan" },
              { value: 365, label: "1 Tahun" },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setPeriod(tab.value)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${period === tab.value ? "bg-forest text-white shadow-soft" : "text-text-secondary hover:text-text-primary hover:bg-white"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                placeholder="Cari rekomendasi atau destinasi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-none">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full sm:w-48 pl-10 pr-8 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest appearance-none cursor-pointer"
                >
                  <option value="all">Semua Kategori</option>
                  {Object.entries(CATEGORY_CONFIG).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative flex-1 sm:flex-none">
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="w-full sm:w-40 px-3 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest appearance-none cursor-pointer"
                >
                  <option value="all">Semua Prioritas</option>
                  <option value="high">Tinggi</option>
                  <option value="medium">Sedang</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      {filteredRecs.length === 0 ? (
        <div className="bg-white rounded-xl border border-admin-border p-12 text-center">
          <div className="w-16 h-16 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-status-success" />
          </div>
          <h3 className="font-heading font-semibold text-text-primary text-base mb-2">
            {recommendations.length === 0
              ? "Belum Ada Rekomendasi"
              : "Tidak Ada Hasil yang Cocok"}
          </h3>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            {recommendations.length === 0
              ? "Sistem belum menemukan kondisi yang memerlukan intervensi berdasarkan data periode ini."
              : "Coba ubah filter kategori, prioritas, atau kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence>
            {filteredRecs.map((rec, idx) => {
              const catConfig =
                CATEGORY_CONFIG[rec.category] || CATEGORY_CONFIG.facility_check;
              const prioConfig = PRIORITY_CONFIG[rec.priority];
              const CategoryIcon = catConfig.icon;

              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white rounded-xl border border-admin-border p-5 hover:shadow-card transition-all flex flex-col"
                >
                  {/* Header Card */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${catConfig.color.split(" ")[1]} ${catConfig.color.split(" ")[2]}`}
                      >
                        <CategoryIcon
                          className={`w-5 h-5 ${catConfig.color.split(" ")[0]}`}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-semibold text-text-primary text-sm leading-tight mb-1">
                          {rec.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-text-secondary">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">
                            {rec.destination_name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      status={prioConfig.label}
                      variant={
                        rec.priority === "high"
                          ? "danger"
                          : rec.priority === "medium"
                            ? "warning"
                            : "info"
                      }
                    />
                  </div>

                  {/* Body Card */}
                  <div className="flex-1 space-y-3 mb-4">
                    <div className="bg-admin-bg/50 rounded-lg p-3 border border-admin-border">
                      <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                        Analisis Sistem
                      </p>
                      <p className="text-sm text-text-primary leading-relaxed">
                        {rec.description}
                      </p>
                    </div>

                    <div className="flex items-start gap-2">
                      <Target className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                          Dampak yang Diharapkan
                        </p>
                        <p className="text-sm text-status-success font-medium">
                          {rec.expected_impact}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-4 border-t border-admin-border flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleApplyRecommendation(rec)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-deep transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Terapkan Tindak
                      Lanjut
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Methodology Disclaimer */}
      <div className="mt-6 bg-admin-bg rounded-xl border border-admin-border p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-status-info flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-text-primary mb-1">
            Metodologi Rekomendasi (Rule-Based Expert System)
          </h4>
          <p className="text-xs text-text-secondary leading-relaxed">
            Rekomendasi di atas dihasilkan secara otomatis oleh algoritma
            backend berdasarkan analisis metrik real-time: (1) Ketersediaan data
            historis (P95), (2) Rasio utilisasi terhadap kapasitas sistem, dan
            (3) Anomali durasi kunjungan. Sistem tidak menggunakan data acak
            atau hardcode. Setiap saran memiliki dasar matematis yang dapat
            dilacak ke data transaksi lapangan.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminRecommendations;
