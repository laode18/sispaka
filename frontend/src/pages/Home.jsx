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
} from "lucide-react";
import { SectionHeading } from "../components/ui/SectionHeading";
import { DestinationCard } from "../components/ui/DestinationCard";
import { visitorAPI } from "../services/api";
import WeatherWidget from "../components/WeatherWidget";
import RecommendationSection from "../components/RecommendationSection";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?q=80&w=2000&auto=format&fit=crop";
const ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1518182170546-0766bc6f9213?q=80&w=1000&auto=format&fit=crop";
const FALLBACK_IMAGE = "https://picsum.photos/seed/sispata-heritage/1920/1080";

const handleImageError = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_IMAGE;
};

const FEATURES = [
  {
    icon: Clock,
    title: "Prediksi kepadatan",
    desc: "Lihat perkiraan jumlah pengunjung di tiap lokasi, lalu pilih waktu yang lebih lengang.",
  },
  {
    icon: MapPin,
    title: "Rekomendasi rute",
    desc: "Dapatkan urutan kunjungan terbaik sesuai durasi dan minat Anda.",
  },
  {
    icon: Trees,
    title: "Wisata berkelanjutan",
    desc: "Arus pengunjung diatur merata agar setiap situs tetap terjaga.",
  },
];

const STEPS = [
  {
    icon: QrCode,
    title: "Check-in",
    desc: "Daftarkan kunjungan Anda sebelum memasuki kawasan.",
  },
  {
    icon: Sparkles,
    title: "Terima rekomendasi",
    desc: "AI menyusun rute dan waktu kunjungan yang sesuai untuk Anda.",
  },
  {
    icon: Compass,
    title: "Jelajahi kawasan",
    desc: "Ikuti peta digital dan catat perjalanan Anda dengan mudah.",
  },
];

const ABOUT_POINTS = [
  {
    icon: ShieldCheck,
    title: "Dilindungi negara",
    desc: "Berstatus resmi sebagai cagar budaya nasional.",
  },
  {
    icon: Trees,
    title: "Ekowisata",
    desc: "Dikelola dengan prinsip ramah lingkungan.",
  },
];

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
  <div className="animate-pulse overflow-hidden rounded-2xl border border-softgray bg-ivory">
    <div className="aspect-[4/3] bg-softgray" />
    <div className="space-y-3 p-6">
      <div className="h-5 w-2/3 rounded bg-softgray" />
      <div className="h-4 w-full rounded bg-softgray" />
      <div className="h-4 w-4/5 rounded bg-softgray" />
    </div>
  </div>
);

const Home = () => {
  const [destinations, setDestinations] = useState([]);
  const [siteContents, setSiteContents] = useState({});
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
        const [destRes, contentRes] = await Promise.all([
          visitorAPI.getDestinations(),
          visitorAPI.getSiteContents(),
        ]);
        setDestinations(destRes.data.slice(0, 3));

        // Map konten berdasarkan section
        const contentsMap = {};
        contentRes.data.forEach((item) => {
          contentsMap[item.section] = item;
        });
        setSiteContents(contentsMap);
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

  const getContent = (section, field, fallback) =>
    siteContents[section]?.[field] || fallback;

  return (
    <div className="overflow-x-hidden bg-ivory">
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
            alt="Kawasan alam Gua Liangkobori"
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
              <Landmark className="h-4 w-4 text-sand" /> Kawasan Cagar Budaya
              Nasional
            </motion.span>
            <motion.h1
              variants={heroItem}
              className="text-5xl font-bold leading-[1.05] tracking-tight text-white md:text-7xl"
            >
              {getContent(
                "hero",
                "title",
                "Menyusuri jejak prasejarah di Gua Liangkobori",
              )}
            </motion.h1>
            <motion.p
              variants={heroItem}
              className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 md:text-xl"
            >
              {getContent(
                "hero",
                "content",
                "Jelajahi gua dan lanskap alamnya dengan panduan kecerdasan buatan yang membantu Anda berkunjung dengan nyaman dan bertanggung jawab.",
              )}
            </motion.p>
            <motion.div
              variants={heroItem}
              className="mt-10 flex flex-col gap-4 sm:flex-row"
            >
              <Link
                to="/checkin"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-sand px-8 py-4 font-semibold text-forest-deep shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sand/50"
              >
                Mulai check-in{" "}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/destinations"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/5 px-8 py-4 font-semibold text-white backdrop-blur-sm transition-colors duration-300 hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                Lihat destinasi
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 2. CUACA */}
      <section className="relative z-20 -mt-24 px-4">
        <Reveal className="mx-auto max-w-7xl">
          <div className="grid overflow-hidden rounded-3xl border border-softgray bg-white shadow-hover md:grid-cols-5">
            <div className="border-softgray bg-forest-deep/[0.03] p-4 md:col-span-2 md:border-r md:p-6">
              <WeatherWidget variant="large" />
            </div>
            <div className="flex flex-col justify-center p-8 md:col-span-3 md:p-12">
              <h2 className="text-3xl font-bold leading-tight text-forest-deep md:text-4xl">
                Cek cuaca sebelum berangkat
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-text-secondary">
                Kondisi cuaca memengaruhi keamanan dan kenyamanan perjalanan ke
                kawasan gua. Pantau prakiraan terbaru agar Anda bisa menyiapkan
                perlengkapan dengan tepat.
              </p>
              <div className="mt-6 flex items-center gap-3 text-forest">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest/10">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="font-medium">
                  Perjalanan yang siap adalah perjalanan yang aman.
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

      {/* 4. TENTANG KAWASAN (DINAMIS) */}
      <section className="px-4 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <Reveal x={-40} y={0} className="relative">
            <div className="group aspect-[4/5] overflow-hidden rounded-3xl bg-softgray shadow-hover">
              <img
                src={ABOUT_IMAGE}
                alt="Interior Gua Liangkobori"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={handleImageError}
              />
            </div>
            <div className="absolute -bottom-6 -right-6 -z-10 hidden h-2/3 w-2/3 rounded-3xl bg-sage/20 md:block" />
            <div className="absolute bottom-6 left-6 right-6 flex items-center gap-3 rounded-2xl bg-white/95 p-4 shadow-soft backdrop-blur md:right-auto md:max-w-xs">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest/10">
                <Landmark className="h-5 w-5 text-forest" />
              </span>
              <p className="text-sm font-medium text-forest-deep">
                Situs prasejarah yang dilindungi sebagai cagar budaya nasional
              </p>
            </div>
          </Reveal>

          <Reveal x={40} y={0}>
            <h2 className="text-4xl font-bold leading-tight text-forest-deep md:text-5xl">
              {getContent(
                "about",
                "title",
                "Menjaga warisan, menyambut masa depan",
              )}
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-secondary whitespace-pre-line">
              {getContent(
                "about",
                "content",
                "Gua Liangkobori menyimpan jejak peradaban prasejarah yang berusia ribuan tahun. Kami melestarikan nilai arkeologis dan ekologisnya lewat pengelolaan pariwisata yang cerdas dan berkelanjutan.",
              )}
            </p>

            <ul className="mt-10 space-y-6">
              {ABOUT_POINTS.map(({ icon: Icon, title, desc }, i) => (
                <Reveal key={title} delay={0.15 + i * 0.12} y={16}>
                  <li className="group flex gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-forest text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-forest-deep">
                        {title}
                      </h3>
                      <p className="text-text-secondary">{desc}</p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 5. DESTINASI UNGGULAN */}
      <section className="bg-white px-4 py-24 md:py-32">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            badge="Destinasi Unggulan"
            title="Jelajahi keajaiban bawah tanah"
            description="Temukan formasi batuan unik dan sejarah peradaban awal di setiap sudut kawasan."
          />
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {loading
              ? [0, 1, 2].map((i) => <DestinationSkeleton key={i} />)
              : destinations.map((dest, idx) => (
                  <DestinationCard key={dest.id} dest={dest} index={idx} />
                ))}
          </div>
          {!loading && destinations.length === 0 && (
            <p className="py-12 text-center text-text-secondary">
              Destinasi belum dapat dimuat.
            </p>
          )}
          <Reveal className="mt-14 text-center">
            <Link
              to="/destinations"
              className="group inline-flex items-center gap-2 rounded-xl border border-forest/30 px-6 py-3 font-semibold text-forest transition-colors duration-300 hover:bg-forest hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-forest/30"
            >
              Lihat semua destinasi{" "}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 6. WISATA CERDAS (DINAMIS) */}
      <section className="bg-softgray px-4 py-24 md:py-32">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            badge="Wisata Cerdas"
            title={getContent(
              "smart_tourism",
              "title",
              "Rencanakan kunjungan dengan bantuan AI",
            )}
            description={getContent(
              "smart_tourism",
              "content",
              "Sistem kami membaca data real-time agar pengalaman wisata terasa nyaman dan merata.",
            )}
          />
          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }, i) => (
              <Reveal key={title} delay={i * 0.1}>
                <div className="group h-full rounded-2xl border border-softgray bg-white p-8 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-hover">
                  <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-deep text-sand transition-colors duration-300 group-hover:bg-forest">
                    <Icon className="h-7 w-7" />
                  </span>
                  <h3 className="mb-3 text-xl font-semibold text-forest-deep">
                    {title}
                  </h3>
                  <p className="leading-relaxed text-text-secondary">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {/* Steps tetap statis karena ini adalah alur penggunaan sistem */}
          <ol className="relative mt-20 grid gap-10 md:grid-cols-3">
            <motion.div
              aria-hidden="true"
              initial={reduceMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{ originX: 0 }}
              className="absolute left-[16%] right-[16%] top-6 hidden border-t-2 border-dashed border-forest/30 md:block"
            />
            {STEPS.map(({ icon: Icon, title, desc }, i) => (
              <motion.li
                key={title}
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2 + i * 0.2 }}
                className="relative text-center"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sand font-bold text-forest-deep ring-8 ring-softgray">
                  {i + 1}
                </span>
                <Icon className="mx-auto mt-5 h-6 w-6 text-forest" />
                <h3 className="mt-3 text-lg font-semibold text-forest-deep">
                  {title}
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-text-secondary">
                  {desc}
                </p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. CALL TO ACTION */}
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
            Siap memulai petualangan?
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-white/80 md:text-xl">
            Daftarkan kunjungan Anda untuk mengakses peta digital, rekomendasi
            AI, dan pencatatan perjalanan yang mulus.
          </p>
          <Link
            to="/checkin"
            className="group mt-10 inline-flex items-center justify-center gap-2 rounded-xl bg-sand px-10 py-4 text-lg font-semibold text-forest-deep shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sand/50"
          >
            Mulai check-in sekarang{" "}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;
