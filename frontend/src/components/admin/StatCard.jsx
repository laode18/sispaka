import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const StatCard = ({
  label,
  value,
  icon,
  change,
  trend,
  status,
  subtitle,
  delay = 0,
}) => {
  const { language } = useAppSettings();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-5 hover:shadow-soft transition-all duration-300"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand transition-colors duration-300">
          {icon}
        </div>
        {change !== undefined && change !== 0 && (
          <div
            className={`flex items-center gap-0.5 text-xs font-semibold ${trend === "up" ? "text-status-success" : "text-status-danger"}`}
          >
            {trend === "up" ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
            {Math.abs(change)}%
          </div>
        )}
        {status === "live" && (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-status-success bg-status-success/10 dark:bg-status-success/20 px-2 py-0.5 rounded-full transition-colors duration-300">
            <span className="w-1.5 h-1.5 bg-status-success rounded-full animate-pulse" />
            {t("weather", "live", language)}
          </span>
        )}
      </div>

      <p className="text-xs font-medium text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        <h3 className="font-heading text-2xl font-bold text-text-primary dark:text-gray-100 transition-colors duration-300">
          {value}
        </h3>
        {subtitle && (
          <span className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {subtitle}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default StatCard;
