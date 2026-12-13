import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  FaStar,
  FaUsers,
  FaClock,
  FaAward,
  FaArrowRight,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { visitorAPI } from "../services/api";
import { getFullImageUrl } from "../utils/helpers";
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const FALLBACK_IMAGE = "https://picsum.photos/seed/liangkobori-rec/800/600";

const formatNumber = (n) =>
  new Intl.NumberFormat("id-ID").format(Number(n) || 0);
const formatRating = (n) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v.toFixed(1) : "–";
};

const Stars = ({ value }) => {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="flex gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, v - i));
        return (
          <span key={i} className="relative inline-block text-sm text-white/30">
            <FaStar />
            <span
              className="absolute inset-0 overflow-hidden text-sand"
              style={{ width: `${fill * 100}%` }}
            >
              <FaStar />
            </span>
          </span>
        );
      })}
    </div>
  );
};

const CardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-softgray bg-white dark:bg-gray-800 dark:border-gray-700 transition-colors duration-300">
    <div className="h-52 bg-softgray dark:bg-gray-700 transition-colors duration-300" />
    <div className="space-y-3 p-5">
      <div className="h-5 w-2/3 rounded bg-softgray dark:bg-gray-700 transition-colors duration-300" />
      <div className="h-4 w-full rounded bg-softgray dark:bg-gray-700 transition-colors duration-300" />
      <div className="h-4 w-4/5 rounded bg-softgray dark:bg-gray-700 transition-colors duration-300" />
      <div className="h-10 rounded-xl bg-softgray dark:bg-gray-700 transition-colors duration-300" />
    </div>
  </div>
);

const RecommendationCard = ({ dest, idx, reduceMotion, language }) => {
  const rankStyles = [
    {
      badge: "bg-sand text-forest-deep dark:bg-sand/90",
      label: t("recommendations", "rank1", language),
    },
    {
      badge: "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
      label: t("recommendations", "rank2", language),
    },
    {
      badge: "bg-amber-700 text-white dark:bg-amber-800",
      label: t("recommendations", "rank3", language),
    },
  ];
  const rank = rankStyles[idx] || rankStyles[2];

  return (
    <motion.article
      variants={{
        hidden: reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: "easeOut" },
        },
      }}
      whileHover={reduceMotion ? undefined : { y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-soft transition-all duration-300 hover:shadow-hover dark:bg-gray-800 dark:border-gray-700 ${
        idx === 0
          ? "border-sand/60 dark:border-sand/40 md:-mt-4"
          : "border-softgray dark:border-gray-700"
      }`}
    >
      <div className="relative h-52 overflow-hidden">
        <img
          src={getFullImageUrl(dest.image_url)}
          alt={dest.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/20 to-transparent" />

        <span
          className={`absolute left-4 top-4 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-md ${rank.badge}`}
        >
          <FaAward /> #{idx + 1} · {rank.label}
        </span>

        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold leading-none">
                {formatRating(dest.avg_rating)}
              </span>
              <Stars value={dest.avg_rating} />
            </div>
          </div>
          {dest.recommendation_score != null && (
            <span className="rounded-md bg-white/20 px-2 py-1 text-xs backdrop-blur-sm">
              {t("recommendations", "score", language)}{" "}
              {dest.recommendation_score}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="mb-2 line-clamp-1 font-heading text-xl font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
          {dest.name}
        </h3>
        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
          {dest.description || t("recommendations", "defaultDesc", language)}
        </p>

        <div className="mb-4 flex items-center justify-between border-t border-softgray dark:border-gray-700 pt-4 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
          <span className="flex items-center gap-1.5">
            <FaUsers className="text-forest dark:text-sand" />
            {formatNumber(dest.visit_count)} {t("common", "visits", language)}
          </span>
          <span className="flex items-center gap-1.5">
            <FaClock className="text-forest dark:text-sand" />~
            {dest.avg_duration || "–"} {t("common", "minutes", language)}
          </span>
        </div>

        <Link
          to={`/destinations/${dest.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest dark:bg-sand py-2.5 text-sm font-semibold text-white dark:text-forest-deep transition-colors duration-300 hover:bg-forest-deep dark:hover:bg-sand-light focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
        >
          {t("destinationCard", "viewDetail", language)}
          <FaArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </motion.article>
  );
};

const RecommendationSection = ({ className = "" }) => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const reduceMotion = useReducedMotion();
  const { language } = useAppSettings();

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await visitorAPI.getTopRecommendations();
      setRecommendations(Array.isArray(res.data) ? res.data.slice(0, 3) : []);
    } catch (err) {
      console.error("Gagal memuat rekomendasi:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (!loading && !error && recommendations.length === 0) return null;

  return (
    <section
      aria-labelledby="rekomendasi-heading"
      className={`relative overflow-hidden bg-ivory dark:bg-gray-900 px-4 py-16 sm:px-6 lg:px-8 transition-colors duration-300 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sand/10 dark:bg-sand/5 blur-3xl transition-colors duration-300"
      />

      <div className="relative mx-auto max-w-6xl">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-forest/10 dark:bg-sand/10 px-4 py-1.5 text-sm font-semibold text-forest dark:text-sand transition-colors duration-300">
            <FaAward className="text-sand dark:text-forest-deep" />{" "}
            {t("recommendations", "title", language)}
          </span>
          <h2
            id="rekomendasi-heading"
            className="mb-3 font-heading text-3xl font-bold text-forest-deep dark:text-gray-100 md:text-4xl transition-colors duration-300"
          >
            {t("recommendations", "subtitle", language)}
          </h2>
          <p className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("recommendations", "description", language)}
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              exit={{ opacity: 0 }}
              className="grid gap-6 md:grid-cols-3"
              aria-busy="true"
            >
              {[0, 1, 2].map((i) => (
                <CardSkeleton key={i} />
              ))}
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-dashed border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 py-12 text-center transition-colors duration-300"
            >
              <p className="mb-4 text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("common", "errorLoading", language)}
              </p>
              <button
                type="button"
                onClick={fetchData}
                className="rounded-xl bg-forest dark:bg-sand px-5 py-2.5 text-sm font-semibold text-white dark:text-forest-deep transition-colors hover:bg-forest-deep dark:hover:bg-sand-light focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
              >
                {t("common", "reload", language)}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              variants={{ show: { transition: { staggerChildren: 0.12 } } }}
              className="grid gap-6 md:grid-cols-3"
            >
              {recommendations.map((dest, idx) => (
                <RecommendationCard
                  key={dest.id}
                  dest={dest}
                  idx={idx}
                  reduceMotion={reduceMotion}
                  language={language}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

export default RecommendationSection;
