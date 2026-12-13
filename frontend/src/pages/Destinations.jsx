import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  FaMapMarkerAlt,
  FaClock,
  FaArrowRight,
  FaSearch,
  FaTimes,
} from "react-icons/fa";
import { visitorAPI } from "../services/api";
import { getFullImageUrl } from "../utils/helpers";
import RecommendationSection from "../components/RecommendationSection";
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const FALLBACK_IMAGE = "https://picsum.photos/seed/liangkobori-dest/800/600";

const CardSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-3xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 transition-colors duration-300">
    <div className="h-56 bg-softgray dark:bg-gray-700 transition-colors duration-300" />
    <div className="space-y-3 p-6">
      <div className="h-4 w-full rounded bg-softgray dark:bg-gray-700 transition-colors duration-300" />
      <div className="h-4 w-3/4 rounded bg-softgray dark:bg-gray-700 transition-colors duration-300" />
      <div className="h-11 rounded-xl bg-softgray dark:bg-gray-700 transition-colors duration-300" />
    </div>
  </div>
);

const Destinations = () => {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const reduceMotion = useReducedMotion();
  const { language } = useAppSettings();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await visitorAPI.getDestinations();
        setDestinations(response.data || []);
      } catch (err) {
        console.error("Gagal memuat destinasi:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredDestinations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return destinations;
    return destinations.filter(
      (dest) =>
        dest.name?.toLowerCase().includes(q) ||
        dest.description?.toLowerCase().includes(q),
    );
  }, [destinations, searchTerm]);

  return (
    <div className="min-h-[calc(100vh-64px)] bg-ivory dark:bg-gray-900 px-4 py-12 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-10 text-center"
        >
          <h1 className="mb-4 font-heading text-4xl font-bold text-forest-deep dark:text-gray-100 md:text-5xl transition-colors duration-300">
            {t("destinations", "title", language)}
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("destinations", "subtitle", language)}
          </p>
        </motion.div>

        {/* Rekomendasi */}
        <div className="mb-14 overflow-hidden rounded-3xl">
          <RecommendationSection />
        </div>

        {/* Pencarian */}
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="relative w-full max-w-md">
            <FaSearch
              aria-hidden="true"
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-500 transition-colors duration-300"
            />
            <input
              type="search"
              aria-label={t("destinations", "searchPlaceholder", language)}
              placeholder={t("destinations", "searchPlaceholder", language)}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-full border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 py-3 pl-12 pr-11 text-text-primary dark:text-gray-100 shadow-sm outline-none transition-all duration-300 focus:border-transparent focus:ring-2 focus:ring-sand focus:shadow-md [&::-webkit-search-cancel-button]:appearance-none"
            />
            <AnimatePresence>
              {searchTerm && (
                <motion.button
                  type="button"
                  aria-label="Hapus pencarian"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-text-secondary hover:bg-ivory dark:hover:bg-gray-700 transition-colors duration-300"
                >
                  <FaTimes className="text-xs" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {!loading && !error && (
            <p
              className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300"
              aria-live="polite"
            >
              {filteredDestinations.length}{" "}
              {t("destinations", "countSuffix", language)}
              {searchTerm.trim() &&
                ` ${t("destinations", "forQuery", language)} “${searchTerm.trim()}”`}
            </p>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="py-20 text-center text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("destinations", "loadError", language)}
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredDestinations.map((dest, idx) => (
                <motion.article
                  key={dest.id}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, y: 30 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      delay: Math.min(idx, 6) * 0.07,
                      duration: 0.5,
                    },
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.92,
                    transition: { duration: 0.2 },
                  }}
                  whileHover={reduceMotion ? undefined : { y: -8 }}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg transition-all duration-300 hover:shadow-2xl"
                >
                  <div className="relative h-56 overflow-hidden">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <h3 className="absolute inset-x-4 bottom-4 font-heading text-2xl font-bold leading-tight text-white">
                      {dest.name}
                    </h3>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <p className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {dest.description}
                    </p>

                    <div className="mb-6 flex flex-wrap gap-3">
                      {dest.estimated_duration && (
                        <span className="flex items-center gap-1.5 rounded-full bg-ivory dark:bg-gray-700 px-3 py-1.5 text-xs font-bold text-forest-deep dark:text-gray-200 transition-colors duration-300">
                          <FaClock className="text-sand" />
                          {dest.estimated_duration}{" "}
                          {t("destinations", "minutes", language)}
                        </span>
                      )}
                      {dest.facilities && (
                        <span className="flex items-center gap-1.5 rounded-full bg-ivory dark:bg-gray-700 px-3 py-1.5 text-xs font-bold text-forest-deep dark:text-gray-200 transition-colors duration-300">
                          <FaMapMarkerAlt className="text-sand" />
                          {t("destinations", "facilitiesAvailable", language)}
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/destinations/${dest.id}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest dark:bg-sand py-3 font-bold text-white dark:text-forest-deep transition-colors duration-300 hover:bg-forest-deep dark:hover:bg-sand-light focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
                    >
                      {t("destinations", "viewDetail", language)}
                      <FaArrowRight className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Hasil kosong */}
        <AnimatePresence>
          {!loading && !error && filteredDestinations.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="py-20 text-center"
            >
              <p className="mb-4 text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("destinations", "noMatch", language)}
              </p>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="rounded-xl border border-forest/30 dark:border-sand/30 px-5 py-2.5 font-semibold text-forest dark:text-sand transition-colors hover:bg-forest hover:text-white dark:hover:bg-sand dark:hover:text-forest-deep"
                >
                  {t("destinations", "showAll", language)}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Destinations;
