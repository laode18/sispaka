import { Link, Outlet, useLocation } from "react-router-dom";
import { MapPin, QrCode, Home, Mail, Map } from "lucide-react";
import { useState, useEffect } from "react";

const PublicLayout = () => {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isPathActive = (path) => {
    const pathname = location.pathname;

    // Exact match untuk homepage
    if (path === "/") return pathname === "/";

    if (pathname === path) return true;
    if (pathname.startsWith(`${path}/`)) return true;

    return false;
  };

  const getNavClasses = (path) => {
    const active = isPathActive(path);
    return active
      ? "text-forest font-bold"
      : "text-text-secondary hover:text-forest transition-colors duration-200 font-medium";
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      {/* ==========================================
          NAVBAR PUBLIK
      ========================================== */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 border-b ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-soft border-softgray"
            : "bg-white/80 backdrop-blur-sm border-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 bg-forest rounded-lg flex items-center justify-center text-sand group-hover:bg-forest-deep transition-colors duration-300 shadow-sm">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-heading text-xl font-bold text-forest-deep leading-none tracking-tight">
                  SISPATA
                </h1>
                <p className="text-[10px] font-medium text-text-secondary tracking-[0.15em] uppercase mt-0.5">
                  Gua Liangkobori
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {/* Beranda */}
              <Link
                to="/"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/")}`}
              >
                <Home className="w-4 h-4" />
                Beranda
                {isPathActive("/") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest rounded-full" />
                )}
              </Link>

              {/* Destinasi - akan aktif di /destinations dan /destinations/:id */}
              <Link
                to="/destinations"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/destinations")}`}
              >
                <MapPin className="w-4 h-4" />
                Destinasi
                {isPathActive("/destinations") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest rounded-full" />
                )}
              </Link>

              {/* Peta Wisata */}
              <Link
                to="/map"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/map")}`}
              >
                <Map className="w-4 h-4" />
                Peta Wisata
                {isPathActive("/map") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest rounded-full" />
                )}
              </Link>

              {/* Kontak */}
              <Link
                to="/contact"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/contact")}`}
              >
                <Mail className="w-4 h-4" />
                Kontak
                {isPathActive("/contact") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest rounded-full" />
                )}
              </Link>

              <div className="w-px h-6 bg-softgray mx-2" />

              <Link
                to="/checkin"
                className="inline-flex items-center gap-2 bg-forest text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-forest-deep transition-all duration-300 shadow-soft hover:shadow-hover"
              >
                <QrCode className="w-4 h-4" /> Jelajahi Kawasan
              </Link>
            </div>

            {/* Mobile Menu Button (QR Shortcut) */}
            <div className="md:hidden">
              <Link
                to="/checkin"
                className="inline-flex items-center justify-center w-10 h-10 bg-forest text-white rounded-lg shadow-sm"
                aria-label="Jelajahi Kawasan"
              >
                <QrCode className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile Menu Bar (Scrollable Horizontal) */}
        <div className="md:hidden border-t border-softgray overflow-x-auto">
          <div className="flex items-center gap-1 px-4 py-2 min-w-max">
            <Link
              to="/"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                isPathActive("/")
                  ? "bg-forest text-white font-semibold"
                  : "text-text-secondary hover:bg-admin-hover"
              }`}
            >
              <Home className="w-3 h-3" /> Beranda
            </Link>
            <Link
              to="/destinations"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                isPathActive("/destinations")
                  ? "bg-forest text-white font-semibold"
                  : "text-text-secondary hover:bg-admin-hover"
              }`}
            >
              <MapPin className="w-3 h-3" /> Destinasi
            </Link>
            <Link
              to="/map"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                isPathActive("/map")
                  ? "bg-forest text-white font-semibold"
                  : "text-text-secondary hover:bg-admin-hover"
              }`}
            >
              <Map className="w-3 h-3" /> Peta
            </Link>
            <Link
              to="/contact"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                isPathActive("/contact")
                  ? "bg-forest text-white font-semibold"
                  : "text-text-secondary hover:bg-admin-hover"
              }`}
            >
              <Mail className="w-3 h-3" /> Kontak
            </Link>
          </div>
        </div>
      </nav>

      {/* ==========================================
          KONTEN HALAMAN
      ========================================== */}
      <main className="flex-grow">
        <Outlet />
      </main>

      {/* ==========================================
          FOOTER ELEGAN
      ========================================== */}
      <footer className="bg-forest-deep text-white pt-16 pb-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            {/* Brand & Deskripsi */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-sand rounded-md flex items-center justify-center text-forest-deep">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading text-sand text-lg font-bold leading-none">
                    SISPATA
                  </h2>
                  <p className="text-[10px] text-gray-400 tracking-widest uppercase">
                    Gua Liangkobori
                  </p>
                </div>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed max-w-sm">
                Sistem Pendukung Keputusan Pariwisata Berkelanjutan Berbasis
                Artificial Intelligence. Melestarikan warisan budaya melalui
                teknologi dan pengelolaan yang cerdas.
              </p>
            </div>

            {/* Navigasi Cepat */}
            <div>
              <h3 className="font-heading font-semibold text-sand mb-4 text-sm uppercase tracking-wider">
                Navigasi
              </h3>
              <ul className="space-y-3 text-sm text-gray-300">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link
                    to="/destinations"
                    className="hover:text-white transition-colors"
                  >
                    Destinasi
                  </Link>
                </li>
                <li>
                  <Link
                    to="/map"
                    className="hover:text-white transition-colors"
                  >
                    Peta Wisata
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-white transition-colors"
                  >
                    Hubungi Kami
                  </Link>
                </li>
              </ul>
            </div>

            {/* Informasi Kontak */}
            <div>
              <h3 className="font-heading font-semibold text-sand mb-4 text-sm uppercase tracking-wider">
                Informasi
              </h3>
              <ul className="space-y-3 text-sm text-gray-300">
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-sand flex-shrink-0" />
                  <span>
                    Kawasan Cagar Budaya Nasional Gua Liangkobori, Sulawesi
                    Tenggara
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-sand flex-shrink-0" />
                  <span>info@liangkobori.go.id</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright Bar */}
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-gray-400">
              © 2026 SISPATA. Hak Cipta Dilindungi.
            </p>
            <p className="text-xs text-gray-500">
              Dikembangkan untuk Pelestarian Warisan Budaya
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
