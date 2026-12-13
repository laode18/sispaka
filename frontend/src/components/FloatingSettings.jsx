import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, Globe, Sun, Moon, X, Check } from "lucide-react";
import { useAppSettings } from "../context/AppSettingsContext"; // ✅ Pastikan path ini sesuai
import { t } from "../locales/translations";
import { toast } from "react-toastify";

const FloatingSettings = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("language");
  const panelRef = useRef(null);
  const buttonRef = useRef(null);

  const { language, setLanguage, currentLanguage, languages, theme, setTheme } =
    useAppSettings();

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on ESC key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const handleLanguageChange = (langCode) => {
    setLanguage(langCode);
    // Tampilkan toast dalam bahasa yang BARU dipilih
    toast.success(`✅ ${t("settings", "languageChanged", langCode)}`);
    setIsOpen(false);
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    toast.success(`✅ ${t("settings", "themeChanged", language)}`);
  };

  return (
    <>
      {/* Floating Action Button */}
      <motion.button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full shadow-elevated flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
        style={{
          background:
            theme === "dark"
              ? "linear-gradient(135deg, #183D32 0%, #244D3C 100%)"
              : "linear-gradient(135deg, #183D32 0%, #0F2820 100%)",
        }}
        whileHover={{ rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        aria-label="Open settings"
      >
        <Settings className="w-6 h-6 text-sand" />
      </motion.button>

      {/* Floating Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop (mobile only) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setIsOpen(false)}
            />

            {/* Panel */}
            <motion.div
              ref={panelRef}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-elevated border border-admin-border dark:border-gray-700 overflow-hidden transition-colors duration-300"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-forest-deep to-forest p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-sand" />
                  <h3 className="font-heading font-bold text-white text-base">
                    {t("settings", "title", language)}
                  </h3>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
                <button
                  onClick={() => setActiveTab("language")}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-all ${
                    activeTab === "language"
                      ? "text-forest dark:text-sand border-b-2 border-forest dark:border-sand bg-forest/5 dark:bg-forest/10"
                      : "text-text-secondary hover:text-text-primary hover:bg-admin-hover dark:hover:bg-gray-800"
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  {t("settings", "language", language)}
                </button>
                <button
                  onClick={() => setActiveTab("theme")}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-all ${
                    activeTab === "theme"
                      ? "text-forest dark:text-sand border-b-2 border-forest dark:border-sand bg-forest/5 dark:bg-forest/10"
                      : "text-text-secondary hover:text-text-primary hover:bg-admin-hover dark:hover:bg-gray-800"
                  }`}
                >
                  {theme === "dark" ? (
                    <Moon className="w-4 h-4" />
                  ) : (
                    <Sun className="w-4 h-4" />
                  )}
                  {t("settings", "theme", language)}
                </button>
              </div>

              {/* Content */}
              <div className="p-4 max-h-96 overflow-y-auto">
                <AnimatePresence mode="wait">
                  {activeTab === "language" ? (
                    <motion.div
                      key="language"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="space-y-2"
                    >
                      {languages.map((lang) => {
                        const isSelected = language === lang.code;
                        return (
                          <motion.button
                            key={lang.code}
                            onClick={() => handleLanguageChange(lang.code)}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                              isSelected
                                ? "bg-forest/10 dark:bg-forest/20 border-2 border-forest dark:border-sand"
                                : "bg-admin-bg dark:bg-gray-800 border-2 border-transparent hover:border-forest/30 dark:hover:border-sand/30"
                            }`}
                          >
                            <span className="text-2xl">{lang.flag}</span>
                            <div className="flex-1 text-left">
                              <p
                                className={`text-sm font-semibold ${isSelected ? "text-forest dark:text-sand" : "text-text-primary dark:text-gray-100"}`}
                              >
                                {lang.nativeName}
                              </p>
                              <p className="text-xs text-text-secondary dark:text-gray-400">
                                {lang.name}
                              </p>
                            </div>
                            {isSelected && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-6 h-6 rounded-full bg-forest dark:bg-sand flex items-center justify-center"
                              >
                                <Check className="w-4 h-4 text-white dark:text-forest-deep" />
                              </motion.div>
                            )}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="theme"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="grid grid-cols-2 gap-3"
                    >
                      {/* Light Theme */}
                      <motion.button
                        onClick={() => handleThemeChange("light")}
                        whileHover={{ y: -4 }}
                        whileTap={{ scale: 0.95 }}
                        className={`relative p-4 rounded-xl border-2 transition-all ${
                          theme === "light"
                            ? "border-forest dark:border-sand shadow-soft"
                            : "border-admin-border dark:border-gray-700 hover:border-forest/50 dark:hover:border-sand/50"
                        }`}
                      >
                        <div className="w-full aspect-video rounded-lg bg-gradient-to-br from-ivory to-white mb-3 flex items-center justify-center shadow-inner">
                          <Sun className="w-8 h-8 text-sand" />
                        </div>
                        <p className="text-sm font-semibold text-text-primary dark:text-gray-100 text-left">
                          {t("settings", "light", language)}
                        </p>
                        <p className="text-xs text-text-secondary dark:text-gray-400 text-left mt-0.5">
                          {t("settings", "lightDesc", language)}
                        </p>
                        {theme === "light" && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-forest flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </motion.button>

                      {/* Dark Theme */}
                      <motion.button
                        onClick={() => handleThemeChange("dark")}
                        whileHover={{ y: -4 }}
                        whileTap={{ scale: 0.95 }}
                        className={`relative p-4 rounded-xl border-2 transition-all ${
                          theme === "dark"
                            ? "border-sand shadow-soft"
                            : "border-admin-border dark:border-gray-700 hover:border-sand/50"
                        }`}
                      >
                        <div className="w-full aspect-video rounded-lg bg-gradient-to-br from-gray-800 to-gray-900 mb-3 flex items-center justify-center shadow-inner">
                          <Moon className="w-8 h-8 text-sand" />
                        </div>
                        <p className="text-sm font-semibold text-text-primary dark:text-gray-100 text-left">
                          {t("settings", "dark", language)}
                        </p>
                        <p className="text-xs text-text-secondary dark:text-gray-400 text-left mt-0.5">
                          {t("settings", "darkDesc", language)}
                        </p>
                        {theme === "dark" && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-sand flex items-center justify-center">
                            <Check className="w-3 h-3 text-forest-deep" />
                          </div>
                        )}
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="px-4 py-3 bg-admin-bg dark:bg-gray-800 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                <p className="text-[10px] text-text-secondary dark:text-gray-400 text-center">
                  SISPATA © 2026 • Liangkobori Cultural Heritage
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingSettings;
