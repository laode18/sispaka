import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  onConfirm,
  confirmText = "Simpan",
  cancelText = "Batal",
  variant = "default", // default, danger, warning, success
  loading = false,
  size = "md", // sm, md, lg
  formId,
}) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
  };

  const variantConfig = {
    default: {
      bg: "bg-admin-bg dark:bg-gray-800",
      text: "text-text-primary dark:text-gray-100",
    },
    danger: {
      bg: "bg-status-danger/10 dark:bg-status-danger/20",
      text: "text-status-danger",
    },
    warning: {
      bg: "bg-status-warning/10 dark:bg-status-warning/20",
      text: "text-status-warning",
    },
    success: {
      bg: "bg-status-success/10 dark:bg-status-success/20",
      text: "text-status-success",
    },
  };

  const config = variantConfig[variant] || variantConfig.default;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm transition-colors duration-300"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className={`relative bg-white dark:bg-gray-900 rounded-2xl shadow-elevated w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col transition-colors duration-300`}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between px-6 py-4 border-b border-admin-border dark:border-gray-700 ${config.bg} transition-colors duration-300`}
          >
            <h3
              className={`font-heading font-semibold text-base ${config.text}`}
            >
              {title}
            </h3>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-text-secondary dark:text-gray-400 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5 overflow-y-auto flex-1 text-text-primary dark:text-gray-200 transition-colors duration-300">
            {children}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-800/50 flex items-center justify-end gap-3 transition-colors duration-300">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-lg bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 text-text-secondary dark:text-gray-300 text-sm font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              {cancelText}
            </button>
            {(onConfirm || formId) && (
              <button
                type={formId ? "submit" : "button"}
                form={formId}
                onClick={formId ? undefined : onConfirm}
                disabled={loading}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                  variant === "danger"
                    ? "bg-status-danger hover:bg-status-danger/90"
                    : variant === "warning"
                      ? "bg-status-warning hover:bg-status-warning/90"
                      : "bg-forest dark:bg-sand dark:text-forest-deep hover:bg-forest-deep dark:hover:bg-sand-light"
                }`}
              >
                {loading && (
                  <div className="w-4 h-4 border-2 border-white/30 dark:border-forest-deep/30 border-t-white dark:border-t-forest-deep rounded-full animate-spin" />
                )}
                {confirmText}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default Modal;
