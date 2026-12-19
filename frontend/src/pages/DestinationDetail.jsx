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
import { Award, Shield } from "lucide-react";
import { visitorAPI } from "../services/api";
import { getFullImageUrl } from "../utils/helpers";
import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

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
    cls: "bg-admin-bg dark:bg-gray-800 text-text-secondary dark:text-gray-400 border-admin-border dark:border-gray-700",
  },
};

const SentimentBadge = ({ category }) => {
  const s = SENTIMENT[category] || SENTIMENT.neutral;
  return (
    <span
      className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors duration-300 ${s.cls}`}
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
    className="rounded-2xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-soft transition-colors duration-300"
  >
    <h2 className="mb-4 flex items-center gap-2 font-heading text-xl font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
      {icon} {title}
    </h2>
    {children}
  </motion.section>
);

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
          className="flex items-center gap-3 text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300"
        >
          <span className="flex w-6 items-center gap-1">
            {star}
            <FaStar className="text-sand" />
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-softgray dark:bg-gray-700 transition-colors duration-300">
            <motion.div
              initial={reduceMotion ? false : { width: 0 }}
              whileInView={{ width: `${(counts[star] / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full bg-sand"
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
  const { language } = useAppSettings();

  const [destination, setDestination] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [guidelines, setGuidelines] = useState([]);
  const [galleries, setGalleries] = useState([]);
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

        try {
          const guideRes = await visitorAPI.getGuidelines(null, id);
          if (!cancelled) setGuidelines(guideRes.data || []);
        } catch (err) {
          console.warn("Gagal memuat guidelines:", err);
        }

        try {
          const galleryRes = await visitorAPI.getDestinationGalleries(id);
          if (!cancelled) setGalleries(galleryRes.data || []);
        } catch (err) {
          console.warn("Gagal memuat galeri:", err);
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
      <div className="min-h-screen bg-ivory dark:bg-gray-900 transition-colors duration-300">
        <div className="h-64 animate-pulse bg-softgray dark:bg-gray-800 md:h-96 transition-colors duration-300" />
        <div className="mx-auto mt-8 grid max-w-5xl gap-8 px-4 md:grid-cols-3">
          <div className="space-y-6 md:col-span-2">
            <div className="h-40 animate-pulse rounded-2xl bg-softgray dark:bg-gray-800 transition-colors duration-300" />
            <div className="h-56 animate-pulse rounded-2xl bg-softgray dark:bg-gray-800 transition-colors duration-300" />
          </div>
          <div className="h-72 animate-pulse rounded-2xl bg-softgray dark:bg-gray-800 transition-colors duration-300" />
        </div>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-ivory dark:bg-gray-900 px-4 transition-colors duration-300">
        <div className="text-center">
          <h2 className="mb-3 font-heading text-2xl font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
            {t("destinationDetail", "notFoundTitle", language)}
          </h2>
          <p className="mb-6 text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("destinationDetail", "notFoundDesc", language)}
          </p>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-2 rounded-xl bg-forest dark:bg-sand px-6 py-3 font-semibold text-white dark:text-forest-deep transition-colors hover:bg-forest-deep dark:hover:bg-sand-light"
          >
            <FaArrowLeft /> {t("destinationDetail", "backToList", language)}
          </Link>
        </div>
      </div>
    );
  }

  const visibleReviews = reviews.slice(0, visibleCount);
  const ratingText =
    avgRating > 0
      ? avgRating.toFixed(1)
      : t("destinationDetail", "noRating", language);

  return (
    <div className="min-h-screen bg-ivory dark:bg-gray-900 pb-16 transition-colors duration-300">
      {/* Hero */}
      <div className="relative h-64 overflow-hidden bg-softgray dark:bg-gray-800 md:h-96 transition-colors duration-300">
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
              <FaArrowLeft className="text-xs" />{" "}
              {t("destinationDetail", "allDestinations", language)}
            </Link>
            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mb-4 font-heading text-3xl font-bold md:text-5xl"
            >
              <span className="inline-block rounded-xl border-2 border-sand/50 bg-forest-deep px-4 py-2 text-sand shadow-md">
                {destination.name}
              </span>
            </motion.h1>
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center gap-3 text-sm md:gap-5"
            >
              <span className="flex items-center gap-2 text-sand">
                <FaMapMarkerAlt />{" "}
                {destination.location ||
                  t("destinationDetail", "defaultLocation", language)}
              </span>
              <span className="flex items-center gap-2 text-sand">
                <FaClock /> ~{destination.estimated_duration}{" "}
                {t("destinationDetail", "minutes", language)}
              </span>
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/20 px-3 py-1.5 backdrop-blur-sm">
                <FaStar className="text-sand" />{" "}
                <span className="font-bold">{ratingText}</span>
                <span className="text-xs text-gray-200">
                  ({totalReviews}{" "}
                  {t("destinationDetail", "reviewsUnit", language)})
                </span>
              </span>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-5xl gap-8 px-4 md:grid-cols-3">
        {/* Kolom kiri */}
        <div className="space-y-6 md:col-span-2">
          <Card
            title={t("destinationDetail", "aboutDest", language)}
            reduceMotion={reduceMotion}
          >
            <p className="whitespace-pre-line leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {destination.description ||
                t("destinationDetail", "noDesc", language)}
            </p>
          </Card>

          {destination.history_info && (
            <Card
              title={t("destinationDetail", "historyValue", language)}
              reduceMotion={reduceMotion}
            >
              <p className="whitespace-pre-line leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {destination.history_info}
              </p>
            </Card>
          )}

          {destination.facilities && (
            <Card
              title={t("destinationDetail", "availableFacilities", language)}
              reduceMotion={reduceMotion}
            >
              <p className="leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {destination.facilities}
              </p>
            </Card>
          )}

          {guidelines.length > 0 && (
            <Card
              title={t("destinationDetail", "guidelinesTitle", language)}
              reduceMotion={reduceMotion}
            >
              <div className="grid gap-4 md:grid-cols-2">
                {guidelines.map((guide, idx) => {
                  const isAchievement = guide.guideline_type === "achievement";
                  return (
                    <motion.div
                      key={guide.id}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1 }}
                      className={`flex gap-4 p-4 rounded-xl border transition-colors duration-300 ${isAchievement ? "bg-sand/5 dark:bg-sand/10 border-sand/20 dark:border-sand/30" : "bg-forest/5 dark:bg-forest/10 border-forest/20 dark:border-forest/30"}`}
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${isAchievement ? "bg-sand/20 text-sand" : "bg-forest/20 text-forest dark:text-sand"}`}
                      >
                        {isAchievement ? (
                          <Award className="w-5 h-5" />
                        ) : (
                          <Shield className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-heading font-bold text-text-primary dark:text-gray-100 text-sm mb-1">
                          {guide.title}
                        </h4>
                        <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed">
                          {guide.description}
                        </p>
                        {guide.source_link && (
                          <a
                            href={guide.source_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-forest dark:text-sand hover:underline"
                          >
                            {t("destinationDetail", "viewSource", language)}{" "}
                            <FaArrowRight className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* SECTION BARU: Galeri Destinasi */}
          {galleries.length > 0 && (
            <Card
              title={t("destinationDetail", "galleryTitle", language)}
              reduceMotion={reduceMotion}
            >
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {galleries.map((img, idx) => (
                  <motion.div
                    key={img.id || idx}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.05 }}
                    className="aspect-square rounded-xl overflow-hidden border border-admin-border dark:border-gray-700 group cursor-pointer"
                  >
                    <img
                      src={getFullImageUrl(img.image_url)}
                      alt={img.caption || `Gallery ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </motion.div>
                ))}
              </div>
            </Card>
          )}

          <Card
            title={`${t("destinationDetail", "visitorReviews", language)} (${totalReviews})`}
            icon={<FaStar className="text-sand" />}
            reduceMotion={reduceMotion}
          >
            {totalReviews === 0 ? (
              <div className="rounded-xl border border-dashed border-softgray dark:border-gray-700 bg-ivory dark:bg-gray-800 py-8 text-center text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("destinationDetail", "noReviewsYet", language)}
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
                        className="border-b border-softgray dark:border-gray-700 pb-4 last:border-0 last:pb-0 transition-colors duration-300"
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
                                    ? "text-sand"
                                    : "text-gray-300 dark:text-gray-600"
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
                            <span className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                              {review.created_at}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm italic leading-relaxed text-text-primary dark:text-gray-100 transition-colors duration-300">
                          “
                          {review.comments ||
                            t("destinationDetail", "noComment", language)}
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
                        className="rounded-xl border border-forest/30 dark:border-sand/30 px-5 py-2.5 text-sm font-semibold text-forest dark:text-sand transition-colors hover:bg-forest hover:text-white dark:hover:bg-sand dark:hover:text-forest-deep focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
                      >
                        {t("destinationDetail", "showMore", language)}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVisibleCount(REVIEWS_PER_PAGE)}
                        className="text-sm font-semibold text-forest dark:text-sand hover:underline transition-colors duration-300"
                      >
                        {t("destinationDetail", "showLess", language)}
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
          <div className="sticky top-28 rounded-2xl border border-forest/30 dark:border-gray-700 bg-forest-deep dark:bg-gray-800 p-6 text-white shadow-lg transition-colors duration-300">
            <h3 className="mb-6 font-heading text-lg font-bold text-sand">
              {t("destinationDetail", "visitInfo", language)}
            </h3>
            <ul className="mb-6 space-y-4">
              <li className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sand">
                  <FaClock size={20} />
                </span>
                <div>
                  <span className="mb-0.5 block text-sm text-gray-300">
                    {t("destinationDetail", "estimatedVisit", language)}
                  </span>
                  <span className="block text-lg font-bold">
                    {destination.estimated_duration}{" "}
                    {t("destinationDetail", "minutes", language)}
                  </span>
                </div>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sand">
                  <FaUsers size={20} />
                </span>
                <div>
                  <span className="mb-0.5 block text-sm text-gray-300">
                    {t("destinationDetail", "avgRating", language)}
                  </span>
                  <span className="block text-lg font-bold">
                    {avgRating > 0
                      ? `${ratingText} / 5`
                      : t("destinationDetail", "noRating", language)}
                  </span>
                </div>
              </li>
            </ul>
            <div className="my-6 border-t border-white/20" />
            <p className="mb-6 text-sm leading-relaxed text-gray-300">
              {t("destinationDetail", "readyDesc", language)}
            </p>
            <Link
              to="/checkin"
              className="group flex w-full items-center justify-center gap-2 rounded-xl border border-sand/50 bg-sand px-4 py-3.5 text-sm font-bold text-forest-deep shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-sand-light hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sand focus-visible:ring-offset-2 focus-visible:ring-offset-forest-deep"
            >
              {t("destinationDetail", "startVisit", language)}{" "}
              <FaArrowRight className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.aside>
      </div>
    </div>
  );
};

export default DestinationDetail;
