import { motion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { getFullImageUrl } from "../../utils/helpers";

export const DestinationCard = ({ dest, index }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group bg-white rounded-xl border border-softgray overflow-hidden shadow-soft hover:shadow-hover transition-all duration-300"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={getFullImageUrl(dest.image_url)}
          alt={dest.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      <div className="p-6">
        <h3 className="text-xl font-semibold mb-2 group-hover:text-forest transition-colors">
          {dest.name}
        </h3>
        <p className="text-text-secondary text-sm leading-relaxed mb-4 line-clamp-2">
          {dest.description}
        </p>

        <div className="flex items-center justify-between pt-4 border-t border-softgray">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Clock className="w-4 h-4 text-sand" />
            <span>{dest.estimated_duration} Menit</span>
          </div>
          <Link
            to={`/destinations/${dest.id}`}
            className="flex items-center gap-1 text-sm font-semibold text-forest hover:text-sand transition-colors group/link"
          >
            Lihat Detail
            <ArrowRight className="w-4 h-4 transition-transform group-hover/link:translate-x-1" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};
