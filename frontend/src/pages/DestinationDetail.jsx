import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  FaStar,
  FaMapMarkerAlt,
  FaClock,
  FaUsers,
  FaArrowLeft,
  FaArrowRight,
} from "react-icons/fa";
import { visitorAPI } from "../services/api";
import { getFullImageUrl } from "../utils/helpers";

const FALLBACK_IMAGE = "https://picsum.photos/seed/liangkobori-detail/1600/800";
const REVIEWS_PER_PAGE = 4;

const SENTIMENT = {
  positive: {
    label: "Positif 😊",
    cls: "bg-status-success/10 text-status-success border-status-success/20",
  },
  negative: {
    label: "Negatif 😞",
    cls: "bg-status-danger/10 text-status-danger border-status-danger/20",
  },
  neutral: {
    label: "Netral 😐",
    cls: "bg-admin-bg text-text-secondary border-admin-border",
  },
};

const SentimentBadge = ({ category }) => {
  const s = SENTIMENT[category] || SENTIMENT.neutral;
  return (
    <span
      className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${s.cls}`}
    >
      {s.label}
    </span>
  );
};

const Card = ({ title, icon, children, delay = 0, reduceMotion }) => (
  <motion.section
    initial={reduceMotion ? false : { opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-40px" }}
    transition={{ duration: 0.55, delay, ease: "easeOut" }}
    className="rounded-2xl border border-softgray bg-white p-6 shadow-soft"
  >
    <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-heritage-earth">
      {icon}
      {title}
    </h2>
    {children}
  </motion.section>
);

// Distribusi rating 5 → 1, dihitung dari ulasan yang dimuat
const RatingBars = ({ reviews, reduceMotion }) => {
  const counts = useMemo(() => {
    const c = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const k = Math.round(Number(r.rating));
      if (c[k] !== undefined) c[k] += 1;
    });
    return c;
  }, [reviews]);
  const max = Math.max(1, ...Object.values(counts));

  return (
    <div className="mb-6 space-y-1.5" aria-label="Distribusi rating">
      {[5, 4, 3, 2, 1].map((star) => (
        <div
          key={star}
          className="flex items-center gap-3 text-xs text-text-secondary"
        >
          <span className="flex w-6 items-center gap-1">
            {star}
            <FaStar className="text-heritage-gold" />
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-softgray">
            <motion.div
              initial={reduceMotion ? false : { width: 0 }}
              whileInView={{ width: `${(counts[star] / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full bg-heritage-gold"
            />
          </div>
          <span className="w-6 text-right">{counts[star]}</span>
        </div>
      ))}
    </div>
  );
};

const DestinationDetail = () => {
  const { id } = useParams();
  const reduceMotion = useReducedMotion();
  const [destination, setDestination] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(REVIEWS_PER_PAGE);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setVisibleCount(REVIEWS_PER_PAGE);
      try {
        const destRes = await visitorAPI.getDestinationDetail(id);
        if (cancelled) return;
        setDestination(destRes.data);

        try {
          const reviewRes = await visitorAPI.getDestinationReviews(id);
          if (cancelled) return;
          setAvgRating(Number(reviewRes.data.average_rating) || 0);
          setTotalReviews(reviewRes.data.total_reviews || 0);
          setReviews(reviewRes.data.reviews || []);
        } catch (reviewError) {
          console.warn("Gagal memuat ulasan:", reviewError);
        }
      } catch (error) {
        console.error("Gagal memuat data destinasi:", error);
        if (!cancelled) setDestination(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();
    window.scrollTo({ top: 0 });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <div className="h-64 animate-pulse bg-softgray md:h-96" />
        <div className="mx-auto mt-8 grid max-w-5xl gap-8 px-4 md:grid-cols-3">
          <div className="space-y-6 md:col-span-2">
            <div className="h-40 animate-pulse rounded-2xl bg-softgray" />
            <div className="h-56 animate-pulse rounded-2xl bg-softgray" />
          </div>
          <div className="h-72 animate-pulse rounded-2xl bg-softgray" />
        </div>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-ivory px-4">
        <div className="text-center">
          <h2 className="mb-3 font-display text-2xl font-bold text-heritage-earth">
            Destinasi tidak ditemukan
          </h2>
          <p className="mb-6 text-text-secondary">
            Destinasi ini mungkin sudah tidak aktif, atau tautannya keliru.
          </p>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-6 py-3 font-semibold text-white transition-colors hover:bg-forest-deep"
          >
            <FaArrowLeft /> Kembali ke daftar destinasi
          </Link>
        </div>
      </div>
    );
  }

  const visibleReviews = reviews.slice(0, visibleCount);
  const ratingText = avgRating > 0 ? avgRating.toFixed(1) : "Belum ada";

  return (
    <div className="min-h-screen bg-ivory pb-16">
      {/* Hero */}
      <div className="relative h-64 overflow-hidden bg-heritage-stone md:h-96">
        <motion.img
          initial={reduceMotion ? false : { scale: 1.12 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
          src={getFullImageUrl(destination.image_url)}
          alt={destination.name}
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-forest-deep/95 via-forest-deep/30 to-transparent">
          <div className="mx-auto w-full max-w-5xl p-6 text-white md:p-10">
            <Link
              to="/destinations"
              className="mb-4 inline-flex items-center gap-2 text-sm text-white/80 transition-colors hover:text-white"
            >
              <FaArrowLeft className="text-xs" /> Semua destinasi
            </Link>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mb-4 font-display text-3xl font-bold md:text-5xl"
            >
              <span className="inline-block rounded-xl border-2 border-[#8F7849] bg-[#173D32] px-4 py-2 text-[#D9B66F] shadow-md">
                {destination.name}
              </span>
            </motion.h1>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center gap-3 text-sm md:gap-5"
            >
              <span className="flex items-center gap-2 text-heritage-gold">
                <FaMapMarkerAlt />
                {destination.location || "Kawasan Liangkobori"}
              </span>
              <span className="flex items-center gap-2 text-heritage-gold">
                <FaClock />~{destination.estimated_duration} menit
              </span>
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/20 px-3 py-1.5 backdrop-blur-sm">
                <FaStar className="text-heritage-gold" />
                <span className="font-bold">{ratingText}</span>
                <span className="text-xs text-gray-200">
                  ({totalReviews} ulasan)
                </span>
              </span>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-5xl gap-8 px-4 md:grid-cols-3">
        {/* Kolom kiri */}
        <div className="space-y-6 md:col-span-2">
          <Card title="Tentang destinasi" reduceMotion={reduceMotion}>
            <p className="whitespace-pre-line leading-relaxed text-text-secondary">
              {destination.description ||
                "Belum ada deskripsi untuk destinasi ini."}
            </p>
          </Card>

          {destination.history_info && (
            <Card title="Nilai sejarah" reduceMotion={reduceMotion}>
              <p className="whitespace-pre-line leading-relaxed text-text-secondary">
                {destination.history_info}
              </p>
            </Card>
          )}

          {destination.facilities && (
            <Card title="Fasilitas tersedia" reduceMotion={reduceMotion}>
              <p className="leading-relaxed text-text-secondary">
                {destination.facilities}
              </p>
            </Card>
          )}

          <Card
            title={`Ulasan pengunjung (${totalReviews})`}
            icon={<FaStar className="text-heritage-gold" />}
            reduceMotion={reduceMotion}
          >
            {totalReviews === 0 ? (
              <div className="rounded-xl border border-dashed border-softgray bg-heritage-cream/30 py-8 text-center text-text-secondary">
                Belum ada ulasan. Jadilah yang pertama setelah berkunjung.
              </div>
            ) : (
              <>
                <RatingBars reviews={reviews} reduceMotion={reduceMotion} />

                <div className="space-y-4">
                  <AnimatePresence initial={false}>
                    {visibleReviews.map((review) => (
                      <motion.div
                        key={review.id}
                        layout={!reduceMotion}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="border-b border-softgray pb-4 last:border-0 last:pb-0"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <div
                            className="flex gap-0.5 text-sm"
                            role="img"
                            aria-label={`Rating ${review.rating} dari 5`}
                          >
                            {[...Array(5)].map((_, i) => (
                              <FaStar
                                key={i}
                                className={
                                  i < review.rating
                                    ? "text-heritage-gold"
                                    : "text-gray-300"
                                }
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            {review.sentiment_category && (
                              <SentimentBadge
                                category={review.sentiment_category}
                              />
                            )}
                            <span className="text-xs text-text-secondary">
                              {review.created_at}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm italic leading-relaxed text-text-primary">
                          “
                          {review.comments ||
                            "Pengunjung tidak meninggalkan komentar tertulis."}
                          ”
                        </p>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {reviews.length > REVIEWS_PER_PAGE && (
                  <div className="mt-6 text-center">
                    {visibleCount < reviews.length ? (
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleCount((c) => c + REVIEWS_PER_PAGE)
                        }
                        className="rounded-xl border border-forest/30 px-5 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
                      >
                        Tampilkan ulasan lainnya
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVisibleCount(REVIEWS_PER_PAGE)}
                        className="text-sm font-semibold text-forest hover:underline"
                      >
                        Tampilkan lebih sedikit
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </Card>
        </div>

        {/* Kolom kanan */}
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="space-y-6"
        >
          <div className="sticky top-28 rounded-2xl border border-[#245344] bg-[#173D32] p-6 text-white shadow-lg">
            <h3 className="mb-6 font-display text-lg text-sand font-bold">
              Informasi kunjungan
            </h3>

            <ul className="mb-6 space-y-4">
              <li className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#D9B66F]">
                  <FaClock size={20} />
                </span>
                <div>
                  <span className="mb-0.5 block text-sm text-[#C5D2CB]">
                    Estimasi kunjungan
                  </span>
                  <span className="block text-lg font-bold">
                    {destination.estimated_duration} menit
                  </span>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#D9B66F]">
                  <FaUsers size={20} />
                </span>
                <div>
                  <span className="mb-0.5 block text-sm text-[#C5D2CB]">
                    Rata-rata rating
                  </span>
                  <span className="block text-lg font-bold">
                    {avgRating > 0 ? `${ratingText} / 5` : "Belum ada"}
                  </span>
                </div>
              </li>
            </ul>

            <div className="my-6 border-t border-white/20" />

            <p className="mb-6 text-sm leading-relaxed text-[#D8E0DB]">
              Siap menjelajahi destinasi ini? Mulai dengan check-in terlebih
              dahulu.
            </p>

            <Link
              to="/checkin"
              className="group flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8D5A5] bg-[#D9B66F] px-4 py-3.5 text-sm font-bold text-[#173D32] shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#E8D5A5] hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B66F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#173D32]"
            >
              Mulai kunjungan (check-in)
              <FaArrowRight className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.aside>
      </div>
    </div>
  );
};

export default DestinationDetail;
