import { Link, Outlet, useLocation } from "react-router-dom";
import { MapPin, QrCode, Home, Mail, Map } from "lucide-react";
import { useState, useEffect } from "react";

import { useAppSettings } from "../context/AppSettingsContext";
import { t } from "../locales/translations";

const PublicLayout = () => {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const { language } = useAppSettings();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isPathActive = (path) => {
    const pathname = location.pathname;
    if (path === "/") return pathname === "/";
    if (pathname === path) return true;
    if (pathname.startsWith(`${path}/`)) return true;
    return false;
  };

  const getNavClasses = (path) => {
    const active = isPathActive(path);
    return active
      ? "text-forest dark:text-sand font-bold"
      : "text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-200 font-medium";
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory dark:bg-gray-900 transition-colors duration-300">
      {/* NAVBAR PUBLIK */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 border-b ${
          isScrolled
            ? "bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-soft border-softgray dark:border-gray-700"
            : "bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 bg-forest rounded-lg flex items-center justify-center text-sand group-hover:bg-forest-deep transition-colors duration-300 shadow-sm">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-heading text-xl font-bold text-forest-deep dark:text-gray-100 leading-none tracking-tight transition-colors duration-300">
                  SISPATA
                </h1>
                <p className="text-[10px] font-medium text-text-secondary dark:text-gray-400 tracking-[0.15em] uppercase mt-0.5 transition-colors duration-300">
                  {t("nav", "brandSub", language)}
                </p>
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <Link
                to="/"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/")}`}
              >
                <Home className="w-4 h-4" />
                {t("nav", "home", language)}
                {isPathActive("/") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest dark:bg-sand rounded-full" />
                )}
              </Link>

              <Link
                to="/destinations"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/destinations")}`}
              >
                <MapPin className="w-4 h-4" />
                {t("nav", "destinations", language)}
                {isPathActive("/destinations") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest dark:bg-sand rounded-full" />
                )}
              </Link>

              <Link
                to="/map"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/map")}`}
              >
                <Map className="w-4 h-4" />
                {t("nav", "tourismMap", language)}
                {isPathActive("/map") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest dark:bg-sand rounded-full" />
                )}
              </Link>

              <Link
                to="/contact"
                className={`relative flex items-center gap-2 text-sm ${getNavClasses("/contact")}`}
              >
                <Mail className="w-4 h-4" />
                {t("nav", "contact", language)}
                {isPathActive("/contact") && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-forest dark:bg-sand rounded-full" />
                )}
              </Link>

              <div className="w-px h-6 bg-softgray dark:bg-gray-700 mx-2 transition-colors duration-300" />

              <Link
                to="/checkin"
                className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-all duration-300 shadow-soft hover:shadow-hover"
              >
                <QrCode className="w-4 h-4" />{" "}
                {t("nav", "exploreArea", language)}
              </Link>
            </div>

            <div className="md:hidden">
              <Link
                to="/checkin"
                className="inline-flex items-center justify-center w-10 h-10 bg-forest dark:bg-sand text-white dark:text-forest-deep rounded-lg shadow-sm transition-colors duration-300"
                aria-label={t("nav", "exploreArea", language)}
              >
                <QrCode className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="md:hidden border-t border-softgray dark:border-gray-700 overflow-x-auto transition-colors duration-300">
          <div className="flex items-center gap-1 px-4 py-2 min-w-max">
            <Link
              to="/"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${isPathActive("/") ? "bg-forest dark:bg-sand text-white dark:text-forest-deep font-semibold" : "text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-800"}`}
            >
              <Home className="w-3 h-3" /> {t("nav", "home", language)}
            </Link>
            <Link
              to="/destinations"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${isPathActive("/destinations") ? "bg-forest dark:bg-sand text-white dark:text-forest-deep font-semibold" : "text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-800"}`}
            >
              <MapPin className="w-3 h-3" />{" "}
              {t("nav", "destinations", language)}
            </Link>
            <Link
              to="/map"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${isPathActive("/map") ? "bg-forest dark:bg-sand text-white dark:text-forest-deep font-semibold" : "text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-800"}`}
            >
              <Map className="w-3 h-3" /> {t("nav", "map", language)}
            </Link>
            <Link
              to="/contact"
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${isPathActive("/contact") ? "bg-forest dark:bg-sand text-white dark:text-forest-deep font-semibold" : "text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-800"}`}
            >
              <Mail className="w-3 h-3" /> {t("nav", "contact", language)}
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-grow">
        <Outlet />
      </main>

      <footer className="bg-forest-deep text-white pt-16 pb-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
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
                    {t("nav", "brandSub", language)}
                  </p>
                </div>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed max-w-sm">
                {t("footer", "description", language)}
              </p>
            </div>

            <div>
              <h3 className="font-heading font-semibold text-sand mb-4 text-sm uppercase tracking-wider">
                {t("footer", "navigation", language)}
              </h3>
              <ul className="space-y-3 text-sm text-gray-300">
                <li>
                  <Link to="/" className="hover:text-white transition-colors">
                    {t("nav", "home", language)}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/destinations"
                    className="hover:text-white transition-colors"
                  >
                    {t("nav", "destinations", language)}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/map"
                    className="hover:text-white transition-colors"
                  >
                    {t("nav", "tourismMap", language)}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-white transition-colors"
                  >
                    {t("footer", "contactUs", language)}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-heading font-semibold text-sand mb-4 text-sm uppercase tracking-wider">
                {t("footer", "information", language)}
              </h3>
              <ul className="space-y-3 text-sm text-gray-300">
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-sand flex-shrink-0" />
                  <span>{t("footer", "address", language)}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-sand flex-shrink-0" />
                  <span>info@liangkobori.go.id</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-gray-400">
              {t("footer", "rights", language)}
            </p>
            <p className="text-xs text-gray-500">
              {t("footer", "tagline", language)}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
