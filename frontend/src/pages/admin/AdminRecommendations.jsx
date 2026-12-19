import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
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
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminRecommendations = () => {
  const { language } = useAppSettings();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState(30);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const periodLabels = {
    7: t("adminAnalytics", "period7d", language),
    30: t("adminAnalytics", "period30d", language),
    90: t("adminRecommendations", "months3", language),
    365: t("adminRecommendations", "year1", language),
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await adminAPI.getRecommendations(period);
        setRecommendations(res.data || []);
      } catch (error) {
        console.error("Gagal memuat rekomendasi:", error);
        toast.error(t("adminRecommendations", "loadFail", language));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [period, language]);

  const filteredRecs = useMemo(() => {
    return recommendations.filter((rec) => {
      const matchCategory =
        filterCategory === "all" || rec.category === filterCategory;
      const matchPriority =
        filterPriority === "all" || rec.priority === filterPriority;
      const matchSearch =
        rec.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (rec.destination_name || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      return matchCategory && matchPriority && matchSearch;
    });
  }, [recommendations, filterCategory, filterPriority, searchTerm]);

  const stats = useMemo(() => {
    return {
      total: recommendations.length,
      high: recommendations.filter((r) => r.priority === "high").length,
      medium: recommendations.filter((r) => r.priority === "medium").length,
    };
  }, [recommendations]);

  const handleApplyRecommendation = (rec) => {
    if (rec.category === "facility_check") {
      navigate("/admin/facilities");
      toast.info(
        t("adminRecommendations", "redirectFacility", language) ||
          "Mengarahkan ke halaman pengelolaan fasilitas untuk menerapkan rekomendasi ini...",
      );
    } else {
      navigate("/admin/destinations");
      toast.info(
        t("adminRecommendations", "redirectDest", language) ||
          "Mengarahkan ke halaman pengelolaan destinasi untuk menerapkan rekomendasi ini...",
      );
    }
  };

  const getCategoryConfig = (cat) => {
    const configs = {
      crowd_control: {
        label: t("adminRecommendations", "catCrowd", language),
        icon: Users,
        color:
          "text-status-danger bg-status-danger/10 border-status-danger/20 dark:bg-status-danger/20 dark:text-status-danger dark:border-status-danger/30",
      },
      promotion: {
        label: t("adminRecommendations", "catUnder", language),
        icon: TrendingUp,
        color:
          "text-status-info bg-status-info/10 border-status-info/20 dark:bg-status-info/20 dark:text-status-info dark:border-status-info/30",
      },
      data_collection: {
        label: t("adminRecommendations", "catData", language),
        icon: BarChart3,
        color:
          "text-status-warning bg-status-warning/10 border-status-warning/20 dark:bg-status-warning/20 dark:text-status-warning dark:border-status-warning/30",
      },
      facility_check: {
        label: t("adminRecommendations", "catFacility", language),
        icon: Shield,
        color:
          "text-forest dark:text-sand bg-forest/10 dark:bg-forest/20 border-forest/20 dark:border-forest/30",
      },
    };
    return configs[cat] || configs.facility_check;
  };

  const getPriorityConfig = (prio) => {
    const configs = {
      high: {
        label: t("adminRecommendations", "prioHighOpt", language),
        color:
          "bg-status-danger/10 text-status-danger border-status-danger/20 dark:bg-status-danger/20 dark:text-status-danger dark:border-status-danger/30",
      },
      medium: {
        label: t("adminRecommendations", "prioMedOpt", language),
        color:
          "bg-status-warning/10 text-status-warning border-status-warning/20 dark:bg-status-warning/20 dark:text-status-warning dark:border-status-warning/30",
      },
      low: {
        label: t("adminRecommendations", "prioLow", language),
        color:
          "bg-status-info/10 text-status-info border-status-info/20 dark:bg-status-info/20 dark:text-status-info dark:border-status-info/30",
      },
    };
    return configs[prio] || configs.low;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mb-4" />
        <p className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
          {t("adminRecommendations", "loading", language)}
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t("adminRecommendations", "title", language)}
        description={t("adminRecommendations", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupAI", language) },
          { label: t("adminRecommendations", "title", language) },
        ]}
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 flex items-center gap-4 transition-colors duration-300">
          <div className="w-12 h-12 rounded-lg bg-forest/10 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand transition-colors duration-300">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
              {t("adminRecommendations", "totalRecs", language)}
            </p>
            <p className="font-heading text-2xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
              {stats.total}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 flex items-center gap-4 transition-colors duration-300">
          <div className="w-12 h-12 rounded-lg bg-status-danger/10 dark:bg-status-danger/20 flex items-center justify-center text-status-danger transition-colors duration-300">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
              {t("adminRecommendations", "highPriority", language)}
            </p>
            <p className="font-heading text-2xl font-bold text-status-danger">
              {stats.high}
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 flex items-center gap-4 transition-colors duration-300">
          <div className="w-12 h-12 rounded-lg bg-status-warning/10 dark:bg-status-warning/20 flex items-center justify-center text-status-warning transition-colors duration-300">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
              {t("adminRecommendations", "analysisPeriod", language)}
            </p>
            <p className="font-heading text-2xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
              {periodLabels[period]}
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 mb-6 space-y-4 transition-colors duration-300">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex bg-admin-bg dark:bg-gray-700 p-1 rounded-lg border border-admin-border dark:border-gray-600 transition-colors duration-300">
            {[
              { value: 7, label: t("adminAnalytics", "period7d", language) },
              { value: 30, label: t("adminAnalytics", "period30d", language) },
              {
                value: 90,
                label: t("adminRecommendations", "months3", language),
              },
              {
                value: 365,
                label: t("adminRecommendations", "year1", language),
              },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setPeriod(tab.value)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${period === tab.value ? "bg-forest dark:bg-sand text-white dark:text-forest-deep shadow-soft" : "text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-white dark:hover:bg-gray-600"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
              <input
                type="text"
                placeholder={t(
                  "adminRecommendations",
                  "searchPlaceholder",
                  language,
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-none">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full sm:w-48 pl-10 pr-8 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand appearance-none cursor-pointer transition-all duration-300"
                >
                  <option value="all">
                    {t("adminRecommendations", "allCats", language)}
                  </option>
                  <option value="crowd_control">
                    {t("adminRecommendations", "catCrowd", language)}
                  </option>
                  <option value="promotion">
                    {t("adminRecommendations", "catUnder", language)}
                  </option>
                  <option value="data_collection">
                    {t("adminRecommendations", "catData", language)}
                  </option>
                  <option value="facility_check">
                    {t("adminRecommendations", "catFacility", language)}
                  </option>
                </select>
              </div>

              <div className="relative flex-1 sm:flex-none">
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="w-full sm:w-40 px-3 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand appearance-none cursor-pointer transition-all duration-300"
                >
                  <option value="all">
                    {t("adminRecommendations", "allPrios", language)}
                  </option>
                  <option value="high">
                    {t("adminRecommendations", "prioHighOpt", language)}
                  </option>
                  <option value="medium">
                    {t("adminRecommendations", "prioMedOpt", language)}
                  </option>
                  <option value="low">
                    {t("adminRecommendations", "prioLow", language)}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      {filteredRecs.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-12 text-center transition-colors duration-300">
          <div className="w-16 h-16 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
            <CheckCircle className="w-8 h-8 text-status-success" />
          </div>
          <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base mb-2 transition-colors duration-300">
            {recommendations.length === 0
              ? t("adminRecommendations", "noRecsTitle", language)
              : t("adminRecommendations", "noMatchTitle", language)}
          </h3>
          <p className="text-sm text-text-secondary dark:text-gray-400 max-w-md mx-auto transition-colors duration-300">
            {recommendations.length === 0
              ? t("adminRecommendations", "noRecsDesc", language)
              : t("adminRecommendations", "noMatchDesc", language)}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence>
            {filteredRecs.map((rec, idx) => {
              const catConfig = getCategoryConfig(rec.category);
              const prioConfig = getPriorityConfig(rec.priority);
              const CategoryIcon = catConfig.icon;

              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-5 hover:shadow-card transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${catConfig.color}`}
                      >
                        <CategoryIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-sm leading-tight mb-1 transition-colors duration-300">
                          {rec.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">
                            {rec.destination_name || "Umum"}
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

                  <div className="flex-1 space-y-3 mb-4">
                    <div className="bg-admin-bg/50 dark:bg-gray-700/50 rounded-lg p-3 border border-admin-border dark:border-gray-600 transition-colors duration-300">
                      <p className="text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                        {t("adminRecommendations", "sysAnalysis", language)}
                      </p>
                      <p className="text-sm text-text-primary dark:text-gray-100 leading-relaxed transition-colors duration-300">
                        {rec.description}
                      </p>
                    </div>

                    <div className="flex items-start gap-2">
                      <Target className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                          {t(
                            "adminRecommendations",
                            "expectedImpact",
                            language,
                          )}
                        </p>
                        <p className="text-sm text-status-success font-medium">
                          {rec.expected_impact}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-admin-border dark:border-gray-700 flex items-center justify-end gap-2 transition-colors duration-300">
                    <button
                      onClick={() => handleApplyRecommendation(rec)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-xs font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors duration-300"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      {t("adminRecommendations", "applyBtn", language)}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Methodology Disclaimer */}
      <div className="mt-6 bg-admin-bg dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 flex items-start gap-3 transition-colors duration-300">
        <Info className="w-5 h-5 text-status-info flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-1 transition-colors duration-300">
            {t("adminRecommendations", "methodTitle", language)}
          </h4>
          <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed transition-colors duration-300">
            {t("adminRecommendations", "methodDesc", language)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminRecommendations;
