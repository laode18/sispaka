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
        <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider text-forest uppercase bg-sage/20 rounded-full">
          {badge}
        </span>
      )}
      <h2 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
        {title}
      </h2>
      {description && (
        <p className="text-text-secondary text-lg leading-relaxed">
          {description}
        </p>
      )}
    </motion.div>
  );
};
