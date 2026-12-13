import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  CloudFog,
  Sun,
  CloudSun,
  Loader2,
  MapPin,
} from "lucide-react";
import { visitorAPI } from "../services/api";
import { useAppSettings } from "../context/AppSettingsContext"; // ✅ BARU
import { t } from "../locales/translations";

const WeatherWidget = ({ variant = "large" }) => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const { language } = useAppSettings();

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await visitorAPI.getCurrentWeather();
        setWeather(res.data);
      } catch (err) {
        console.error("Gagal memuat cuaca:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 900000);
    return () => clearInterval(interval);
  }, []);

  const getWeatherIcon = (condition) => {
    const cond = condition?.toLowerCase() || "";
    if (cond.includes("cerah") && !cond.includes("berawan"))
      return <Sun className="w-8 h-8 text-yellow-500" />;
    if (cond.includes("cerah berawan"))
      return <CloudSun className="w-8 h-8 text-yellow-400" />;
    if (cond.includes("berawan"))
      return <Cloud className="w-8 h-8 text-gray-400" />;
    if (cond.includes("hujan"))
      return <CloudRain className="w-8 h-8 text-blue-500" />;
    if (cond.includes("salju"))
      return <CloudSnow className="w-8 h-8 text-blue-300" />;
    if (cond.includes("badai"))
      return <CloudLightning className="w-8 h-8 text-purple-500" />;
    if (cond.includes("kabut"))
      return <CloudFog className="w-8 h-8 text-gray-500" />;
    return <Cloud className="w-8 h-8 text-gray-400" />;
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-admin-border dark:border-gray-700 p-6 flex items-center justify-center min-h-[180px] transition-colors duration-300">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin mx-auto mb-2" />
          <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("common", "loading", language)}
          </p>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-admin-border dark:border-gray-700 p-6 text-center transition-colors duration-300">
        <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
          {t("weather", "unavailable", language)}
        </p>
      </div>
    );
  }

  const rec = weather.recommendation;

  // ==========================================
  // VARIANT: LARGE (Untuk Home.jsx)
  // ==========================================
  if (variant === "large") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-forest-deep to-forest text-white rounded-2xl p-6 shadow-elevated relative overflow-hidden"
      >
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute -left-8 -bottom-8 w-32 h-32 bg-sand/10 rounded-full blur-2xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-sand" />
            <span className="text-xs font-semibold text-sand uppercase tracking-wider">
              {t("weather", "currentWeather", language)}
            </span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                {getWeatherIcon(weather.weather_condition)}
                <div>
                  <p className="font-heading text-3xl font-bold">
                    {weather.temperature}°C
                  </p>
                  <p className="text-sm text-gray-200">
                    {weather.weather_condition}
                  </p>
                </div>
              </div>
            </div>
            <div className="text-4xl">{rec.icon}</div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10 mb-3">
            <p className="text-sm font-medium text-sand mb-1">{rec.message}</p>
            <p className="text-xs text-gray-200">
              <span className="font-semibold">
                {t("weather", "bestTime", language)}:
              </span>{" "}
              {rec.best_time}
            </p>
          </div>

          <p className="text-xs text-gray-300 italic">
            💡 {t("weather", "tip", language)}: {rec.tip}
          </p>
        </div>
      </motion.div>
    );
  }

  // ==========================================
  // VARIANT: COMPACT (Untuk Admin Dashboard)
  // ==========================================
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 transition-colors duration-300">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
          {t("weather", "currentWeather", language)}
        </p>
        <span className="text-[10px] text-status-success bg-status-success/10 px-2 py-0.5 rounded-full font-semibold">
          LIVE
        </span>
      </div>
      <div className="flex items-center gap-3">
        {getWeatherIcon(weather.weather_condition)}
        <div>
          <p className="font-heading text-xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
            {weather.temperature}°C
          </p>
          <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {weather.weather_condition}
          </p>
        </div>
      </div>
      <p className="text-[11px] text-text-secondary dark:text-gray-400 mt-2 pt-2 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
        {rec.icon} {rec.message}
      </p>
    </div>
  );
};

export default WeatherWidget;
