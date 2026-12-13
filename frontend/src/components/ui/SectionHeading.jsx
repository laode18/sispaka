import { motion } from "framer-motion";

export const SectionHeading = ({
  badge,
  title,
  description,
  align = "center",
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6 }}
      className={`mb-12 ${align === "center" ? "text-center" : "text-left"} max-w-3xl mx-auto`}
    >
      {badge && (
        <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider text-forest dark:text-sand uppercase bg-sage/20 dark:bg-sand/10 rounded-full transition-colors duration-300">
          {badge}
        </span>
      )}
      <h2 className="text-3xl md:text-4xl font-bold mb-4 leading-tight text-forest-deep dark:text-gray-100 transition-colors duration-300">
        {title}
      </h2>
      {description && (
        <p className="text-text-secondary dark:text-gray-400 text-lg leading-relaxed transition-colors duration-300">
          {description}
        </p>
      )}
    </motion.div>
  );
};
