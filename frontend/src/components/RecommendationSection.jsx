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

const FALLBACK_IMAGE = "https://picsum.photos/seed/liangkobori-rec/800/600";

const RANK_STYLES = [
  { badge: "bg-heritage-gold text-forest-deep", label: "Pilihan utama" },
  { badge: "bg-gray-200 text-gray-800", label: "Peringkat 2" },
  { badge: "bg-amber-700 text-white", label: "Peringkat 3" },
];

const formatNumber = (n) =>
  new Intl.NumberFormat("id-ID").format(Number(n) || 0);

const formatRating = (n) => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v.toFixed(1) : "–";
};

// Bintang dengan pengisian parsial (mis. 4.3 → 4 bintang penuh + 30%)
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
              className="absolute inset-0 overflow-hidden text-heritage-gold"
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
  <div className="animate-pulse overflow-hidden rounded-2xl border border-softgray bg-white">
    <div className="h-52 bg-softgray" />
    <div className="space-y-3 p-5">
      <div className="h-5 w-2/3 rounded bg-softgray" />
      <div className="h-4 w-full rounded bg-softgray" />
      <div className="h-4 w-4/5 rounded bg-softgray" />
      <div className="h-10 rounded-xl bg-softgray" />
    </div>
  </div>
);

const RecommendationCard = ({ dest, idx, reduceMotion }) => {
  const rank = RANK_STYLES[idx] || RANK_STYLES[2];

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
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-soft transition-shadow duration-300 hover:shadow-hover ${
        idx === 0 ? "border-heritage-gold/60 md:-mt-4" : "border-softgray"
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
              Skor {dest.recommendation_score}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="mb-2 line-clamp-1 font-display text-xl font-bold text-forest-deep">
          {dest.name}
        </h3>
        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-text-secondary">
          {dest.description ||
            "Destinasi dengan pengalaman wisata yang berkesan."}
        </p>

        <div className="mb-4 flex items-center justify-between border-t border-softgray pt-4 text-xs text-text-secondary">
          <span className="flex items-center gap-1.5">
            <FaUsers className="text-forest" />
            {formatNumber(dest.visit_count)} kunjungan
          </span>
          <span className="flex items-center gap-1.5">
            <FaClock className="text-forest" />~{dest.avg_duration || "–"} menit
          </span>
        </div>

        <Link
          to={`/destinations/${dest.id}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-2.5 text-sm font-semibold text-white transition-colors duration-300 hover:bg-forest-deep focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
        >
          Lihat detail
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

  // Tidak ada data & tidak error → bagian ini disembunyikan
  if (!loading && !error && recommendations.length === 0) return null;

  return (
    <section
      aria-labelledby="rekomendasi-heading"
      className={`relative overflow-hidden bg-heritage-cream/40 px-4 py-16 sm:px-6 lg:px-8 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-heritage-gold/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-forest/10 px-4 py-1.5 text-sm font-semibold text-forest">
            <FaAward className="text-heritage-gold" /> Rekomendasi wisatawan
          </span>
          <h2
            id="rekomendasi-heading"
            className="mb-3 font-display text-3xl font-bold text-forest-deep md:text-4xl"
          >
            Pilihan terbaik dari pengunjung sebelumnya
          </h2>
          <p className="text-text-secondary">
            Dipilih dari rating tertinggi, jumlah kunjungan, dan durasi wisata
            yang nyaman.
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
              className="rounded-2xl border border-dashed border-softgray bg-white py-12 text-center"
            >
              <p className="mb-4 text-text-secondary">
                Rekomendasi belum dapat dimuat.
              </p>
              <button
                type="button"
                onClick={fetchData}
                className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-deep focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
              >
                Muat ulang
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
