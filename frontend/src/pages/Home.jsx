import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  MapPin,
  ArrowRight,
  ShieldCheck,
  Trees,
  Clock,
  QrCode,
  Compass,
  Sparkles,
  Landmark,
  Award as AwardIcon,
  ExternalLink,
} from "lucide-react";

import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

import { SectionHeading } from "../components/ui/SectionHeading";
import { DestinationCard } from "../components/ui/DestinationCard";
import { visitorAPI } from "../services/api";
import WeatherWidget from "../components/WeatherWidget";
import RecommendationSection from "../components/RecommendationSection";
import { getFullImageUrl } from "../utils/helpers";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?q=80&w=2000&auto=format&fit=crop";
const ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1518182170546-0766bc6f9213?q=80&w=1000&auto=format&fit=crop";
const FALLBACK_IMAGE = "https://picsum.photos/seed/sispata-heritage/1920/1080";
const DEFAULT_ACHIEVEMENT_IMAGE =
  "https://images.unsplash.com/photo-1567427017947-678e2cbec655?q=800&auto=format&fit=crop";

const handleImageError = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_IMAGE;
};

const Reveal = ({ children, delay = 0, x = 0, y = 24, className = "" }) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const DestinationSkeleton = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-softgray bg-ivory dark:bg-gray-800 dark:border-gray-700 transition-colors duration-300">
    <div className="aspect-[4/3] bg-softgray dark:bg-gray-700" />
    <div className="space-y-3 p-6">
      <div className="h-5 w-2/3 rounded bg-softgray dark:bg-gray-700" />
      <div className="h-4 w-full rounded bg-softgray dark:bg-gray-700" />
      <div className="h-4 w-4/5 rounded bg-softgray dark:bg-gray-700" />
    </div>
  </div>
);

const Home = () => {
  const { language } = useAppSettings();

  const [destinations, setDestinations] = useState([]);
  const [siteContents, setSiteContents] = useState({});
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const reduceMotion = useReducedMotion();

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? ["0%", "0%"] : ["0%", "18%"],
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [destRes, contentRes, achieveRes] = await Promise.all([
          visitorAPI.getDestinations(),
          visitorAPI.getSiteContents(),
          visitorAPI.getGuidelines("achievement", null),
        ]);
        setDestinations(destRes.data.slice(0, 3));

        const contentsMap = {};
        contentRes.data.forEach((item) => {
          contentsMap[item.section] = item;
        });
        setSiteContents(contentsMap);
        setAchievements(achieveRes.data || []);
      } catch (error) {
        console.error("Gagal memuat data home:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const heroItem = {
    hidden: reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } },
  };

  const getContent = (section, field, fallbackKey) =>
    siteContents[section]?.[field] || t("home", fallbackKey, language);

  return (
    <div className="overflow-x-hidden bg-ivory dark:bg-gray-900 transition-colors duration-300">
      {/* 1. HERO */}
      <section
        ref={heroRef}
        className="relative flex min-h-[92vh] items-end overflow-hidden"
      >
        <motion.div
          style={{ y: heroImageY }}
          className="absolute inset-0 -top-[10%] h-[120%]"
        >
          <img
            src={HERO_IMAGE}
            alt="Hero"
            className="h-full w-full object-cover"
            onError={handleImageError}
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/60 to-forest-deep/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/70 via-transparent to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-36 pt-40">
          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              show: {
                transition: { staggerChildren: 0.14, delayChildren: 0.1 },
              },
            }}
            className="max-w-3xl"
          >
            <motion.span
              variants={heroItem}
              className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md"
            >
              <Landmark className="h-4 w-4 text-sand" />{" "}
              {t("home", "badge", language)}
            </motion.span>
            <motion.h1
              variants={heroItem}
              className="text-5xl font-bold leading-[1.05] tracking-tight text-white md:text-7xl"
            >
              {getContent("hero", "title", "heroTitle")}
            </motion.h1>
            <motion.p
              variants={heroItem}
              className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 md:text-xl"
            >
              {getContent("hero", "content", "heroDesc")}
            </motion.p>
            <motion.div
              variants={heroItem}
              className="mt-10 flex flex-col gap-4 sm:flex-row"
            >
              <Link
                to="/checkin"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-sand px-8 py-4 font-semibold text-forest-deep shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sand/50"
              >
                {t("home", "startCheckin", language)}{" "}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/destinations"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/5 px-8 py-4 font-semibold text-white backdrop-blur-sm transition-colors duration-300 hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                {t("home", "viewDestinations", language)}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 2. CUACA */}
      <section className="relative z-20 -mt-24 px-4">
        <Reveal className="mx-auto max-w-7xl">
          <div className="grid overflow-hidden rounded-3xl border border-softgray bg-white dark:bg-gray-800 dark:border-gray-700 shadow-hover md:grid-cols-5 transition-colors duration-300">
            <div className="border-softgray dark:border-gray-700 bg-forest-deep/[0.03] dark:bg-gray-900/50 p-4 md:col-span-2 md:border-r md:p-6 transition-colors duration-300">
              <WeatherWidget variant="large" />
            </div>
            <div className="flex flex-col justify-center p-8 md:col-span-3 md:p-12">
              <h2 className="text-3xl font-bold leading-tight text-forest-deep dark:text-gray-100 md:text-4xl transition-colors duration-300">
                {t("home", "weatherTitle", language)}
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("home", "weatherDesc", language)}
              </p>
              <div className="mt-6 flex items-center gap-3 text-forest dark:text-sand transition-colors duration-300">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest/10 dark:bg-sand/10">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="font-medium">
                  {t("home", "weatherTip", language)}
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3. REKOMENDASI */}
      <div className="mt-16 md:mt-24">
        <RecommendationSection />
      </div>

      {/* 4. PRESTASI KAWASAN */}
      {achievements.length > 0 && (
        <section className="bg-forest-deep dark:bg-gray-900 px-4 py-24 md:py-32 transition-colors duration-300">
          <div className="mx-auto max-w-7xl">
            <div className="text-center mb-12">
              <span className="inline-flex items-center gap-2 rounded-full border border-sand/30 bg-sand/10 px-4 py-1.5 text-sm font-medium text-sand mb-4">
                <AwardIcon className="h-4 w-4" />{" "}
                {t("home", "achievementBadge", language)}
              </span>
              <h2 className="font-heading text-4xl md:text-5xl font-bold text-white mb-4">
                {t("home", "achievementTitle", language)}
              </h2>
              <p className="text-lg text-gray-300 max-w-2xl mx-auto">
                {t("home", "achievementDesc", language)}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {achievements.map((ach, idx) => (
                <motion.div
                  key={ach.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden hover:bg-white/10 hover:border-sand/30 transition-all duration-300"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={
                        ach.image_url
                          ? getFullImageUrl(ach.image_url)
                          : DEFAULT_ACHIEVEMENT_IMAGE
                      }
                      alt={ach.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_ACHIEVEMENT_IMAGE;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/30 to-transparent" />
                    {ach.source_link && (
                      <a
                        href={ach.source_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute top-3 right-3 w-9 h-9 bg-white/90 backdrop-blur rounded-full flex items-center justify-center text-forest-deep hover:bg-sand hover:text-white transition-colors shadow-lg"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="font-heading text-xl font-bold text-white mb-2 line-clamp-2">
                      {ach.title}
                    </h3>
                    <p className="text-sm text-gray-300 leading-relaxed line-clamp-3 mb-4">
                      {ach.description}
                    </p>
                    {ach.source_link && (
                      <a
                        href={ach.source_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-sand hover:text-white transition-colors"
                      >
                        {t("home", "viewSourceLink", language)}{" "}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. TENTANG KAWASAN */}
      <section className="px-4 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <Reveal x={-40} y={0} className="relative">
            <div className="group aspect-[4/5] overflow-hidden rounded-3xl bg-softgray dark:bg-gray-800 shadow-hover transition-colors duration-300">
              <img
                src={ABOUT_IMAGE}
                alt="About"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={handleImageError}
              />
            </div>
            <div className="absolute -bottom-6 -right-6 -z-10 hidden h-2/3 w-2/3 rounded-3xl bg-sage/20 dark:bg-sage/10 md:block transition-colors duration-300" />
            <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 rounded-2xl bg-white/95 dark:bg-gray-800/95 p-4 shadow-soft backdrop-blur md:right-auto md:max-w-xs transition-colors duration-300">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/10 dark:bg-forest/20">
                <Landmark className="h-5 w-5 text-forest dark:text-sand" />
              </span>
              <p className="text-sm font-medium text-forest-deep dark:text-gray-100 transition-colors duration-300">
                {t("home", "protected", language)}
              </p>
            </div>
          </Reveal>

          <Reveal x={40} y={0}>
            <h2 className="text-4xl font-bold leading-tight text-forest-deep dark:text-gray-100 md:text-5xl transition-colors duration-300">
              {getContent("about", "title", "aboutTitle")}
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-secondary dark:text-gray-400 whitespace-pre-line transition-colors duration-300">
              {getContent("about", "content", "aboutDesc")}
            </p>

            <ul className="mt-10 space-y-6">
              <Reveal delay={0.15} y={16}>
                <li className="group flex gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-forest text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <ShieldCheck className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                      {t("home", "protected", language)}
                    </h3>
                    <p className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("home", "protectedDesc", language)}
                    </p>
                  </div>
                </li>
              </Reveal>
              <Reveal delay={0.27} y={16}>
                <li className="group flex gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-forest text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    <Trees className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                      {t("home", "ecotourism", language)}
                    </h3>
                    <p className="text-text-secondary dark:text-gray-400 transition-colors duration-300">
                      {t("home", "ecotourismDesc", language)}
                    </p>
                  </div>
                </li>
              </Reveal>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 6. DESTINASI UNGGULAN */}
      <section className="bg-white dark:bg-gray-800 px-4 py-24 md:py-32 transition-colors duration-300">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            badge={t("home", "featuredDest", language)}
            title={t("home", "featuredTitle", language)}
            description={t("home", "featuredDesc", language)}
          />
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {loading
              ? [0, 1, 2].map((i) => <DestinationSkeleton key={i} />)
              : destinations.map((dest, idx) => (
                  <DestinationCard key={dest.id} dest={dest} index={idx} />
                ))}
          </div>
          {!loading && destinations.length === 0 && (
            <p className="py-12 text-center text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("common", "noData", language)}
            </p>
          )}
          <Reveal className="mt-14 text-center">
            <Link
              to="/destinations"
              className="group inline-flex items-center gap-2 rounded-xl border border-forest/30 dark:border-sand/30 px-6 py-3 font-semibold text-forest dark:text-sand transition-colors duration-300 hover:bg-forest hover:text-white dark:hover:bg-sand dark:hover:text-forest-deep focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
            >
              {t("home", "viewAll", language)}{" "}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 7. WISATA CERDAS */}
      <section className="bg-softgray dark:bg-gray-900 px-4 py-24 md:py-32 transition-colors duration-300">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            badge={t("home", "smartTourism", language)}
            title={getContent("smart_tourism", "title", "smartTitle")}
            description={getContent("smart_tourism", "content", "smartDesc")}
          />
          <div className="grid gap-6 md:grid-cols-3">
            <Reveal delay={0}>
              <div className="group h-full rounded-2xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 p-8 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-hover">
                <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-deep text-sand transition-colors duration-300 group-hover:bg-forest">
                  <Clock className="h-7 w-7" />
                </span>
                <h3 className="mb-3 text-xl font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                  {t("home", "feature1Title", language)}
                </h3>
                <p className="leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                  {t("home", "feature1Desc", language)}
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="group h-full rounded-2xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 p-8 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-hover">
                <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-deep text-sand transition-colors duration-300 group-hover:bg-forest">
                  <MapPin className="h-7 w-7" />
                </span>
                <h3 className="mb-3 text-xl font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                  {t("home", "feature2Title", language)}
                </h3>
                <p className="leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                  {t("home", "feature2Desc", language)}
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="group h-full rounded-2xl border border-softgray dark:border-gray-700 bg-white dark:bg-gray-800 p-8 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-hover">
                <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-deep text-sand transition-colors duration-300 group-hover:bg-forest">
                  <Trees className="h-7 w-7" />
                </span>
                <h3 className="mb-3 text-xl font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                  {t("home", "feature3Title", language)}
                </h3>
                <p className="leading-relaxed text-text-secondary dark:text-gray-400 transition-colors duration-300">
                  {t("home", "feature3Desc", language)}
                </p>
              </div>
            </Reveal>
          </div>

          <ol className="relative mt-20 grid gap-10 md:grid-cols-3">
            <motion.div
              aria-hidden="true"
              initial={reduceMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{ originX: 0 }}
              className="absolute left-[16%] right-[16%] top-6 hidden border-t-2 border-dashed border-forest/30 dark:border-sand/30 md:block transition-colors duration-300"
            />
            <motion.li
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative text-center"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sand font-bold text-forest-deep ring-8 ring-softgray dark:ring-gray-800 transition-colors duration-300">
                1
              </span>
              <QrCode className="mx-auto mt-5 h-6 w-6 text-forest dark:text-sand transition-colors duration-300" />
              <h3 className="mt-3 text-lg font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                {t("home", "step1", language)}
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("home", "step1Desc", language)}
              </p>
            </motion.li>
            <motion.li
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="relative text-center"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sand font-bold text-forest-deep ring-8 ring-softgray dark:ring-gray-800 transition-colors duration-300">
                2
              </span>
              <Sparkles className="mx-auto mt-5 h-6 w-6 text-forest dark:text-sand transition-colors duration-300" />
              <h3 className="mt-3 text-lg font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                {t("home", "step2", language)}
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("home", "step2Desc", language)}
              </p>
            </motion.li>
            <motion.li
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="relative text-center"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sand font-bold text-forest-deep ring-8 ring-softgray dark:ring-gray-800 transition-colors duration-300">
                3
              </span>
              <Compass className="mx-auto mt-5 h-6 w-6 text-forest dark:text-sand transition-colors duration-300" />
              <h3 className="mt-3 text-lg font-semibold text-forest-deep dark:text-gray-100 transition-colors duration-300">
                {t("home", "step3", language)}
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
                {t("home", "step3Desc", language)}
              </p>
            </motion.li>
          </ol>
        </div>
      </section>

      {/* 8. CALL TO ACTION */}
      <section className="relative overflow-hidden px-4 py-28 text-center text-white md:py-36">
        <img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={handleImageError}
        />
        <div className="absolute inset-0 bg-forest-deep/85" />
        <Reveal className="relative mx-auto max-w-3xl">
          <h2 className="text-4xl font-bold leading-tight text-sand md:text-6xl">
            {t("home", "ctaTitle", language)}
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-white/80 md:text-xl">
            {t("home", "ctaDesc", language)}
          </p>
          <Link
            to="/checkin"
            className="group mt-10 inline-flex items-center justify-center gap-2 rounded-xl bg-sand px-10 py-4 text-lg font-semibold text-forest-deep shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sand/50"
          >
            {t("home", "ctaButton", language)}{" "}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;
