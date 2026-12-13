import { Link } from "react-router-dom";
import { Clock, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { getFullImageUrl } from "../../utils/helpers";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

export const DestinationCard = ({ dest, index }) => {
  const { language } = useAppSettings();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-softgray bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-elevated dark:border-gray-700 dark:bg-gray-800"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={getFullImageUrl(dest.image_url)}
          alt={dest.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="mb-2 text-xl font-bold text-forest-deep transition-colors duration-300 dark:text-gray-100">
          {dest.name}
        </h3>
        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-text-secondary transition-colors duration-300 dark:text-gray-400">
          {dest.description}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-softgray pt-4 transition-colors duration-300 dark:border-gray-700">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary dark:text-gray-400">
            <Clock className="h-4 w-4 text-sand" />
            <span>
              {dest.estimated_duration}{" "}
              {t("destinationCard", "minutes", language)}
            </span>
          </div>
          <Link
            to={`/destinations/${dest.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-forest transition-colors duration-300 hover:text-sand dark:text-sand dark:hover:text-forest-deep"
          >
            {t("destinationCard", "viewDetail", language)}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};
