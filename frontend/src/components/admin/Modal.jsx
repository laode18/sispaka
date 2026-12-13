import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle, CheckCircle, Info } from "lucide-react";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  onConfirm,
  confirmText = "common.save",
  cancelText = "common.cancel",
  variant = "default",
  loading = false,
  size = "md",
}) => {
  const { language } = useAppSettings();

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
  };

  const variantConfig = {
    default: {
      icon: <Info className="w-5 h-5 text-status-info" />,
      bg: "bg-status-info/10 dark:bg-status-info/20",
    },
    danger: {
      icon: <AlertTriangle className="w-5 h-5 text-status-danger" />,
      bg: "bg-status-danger/10 dark:bg-status-danger/20",
    },
    success: {
      icon: <CheckCircle className="w-5 h-5 text-status-success" />,
      bg: "bg-status-success/10 dark:bg-status-success/20",
    },
  };

  const config = variantConfig[variant];

  const resolvedConfirmText = confirmText.includes(".")
    ? t(...confirmText.split("."), language)
    : confirmText;
  const resolvedCancelText = cancelText.includes(".")
    ? t(...cancelText.split("."), language)
    : cancelText;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-forest-deep/60 dark:bg-black/70 backdrop-blur-sm transition-colors duration-300"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className={`relative bg-white dark:bg-gray-800 rounded-2xl shadow-elevated w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col transition-colors duration-300`}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-lg ${config.bg} flex items-center justify-center transition-colors duration-300`}
              >
                {config.icon}
              </div>
              <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 text-base transition-colors duration-300">
                {title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-admin-hover dark:hover:bg-gray-700 flex items-center justify-center text-text-secondary dark:text-gray-400 transition-colors duration-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-6 py-5 overflow-y-auto flex-1 text-text-primary dark:text-gray-200 transition-colors duration-300">
            {children}
          </div>

          <div className="px-6 py-4 border-t border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 flex items-center justify-end gap-3 transition-colors duration-300">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-admin-hover dark:hover:bg-gray-700 rounded-lg transition-colors duration-300"
            >
              {resolvedCancelText}
            </button>
            {onConfirm && (
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                  variant === "danger"
                    ? "bg-status-danger text-white hover:bg-status-danger/90"
                    : "bg-forest dark:bg-sand text-white dark:text-forest-deep hover:bg-forest-deep dark:hover:bg-sand-light"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading && (
                  <div className="w-4 h-4 border-2 border-white/30 dark:border-forest-deep/30 border-t-white dark:border-t-forest-deep rounded-full animate-spin" />
                )}
                {resolvedConfirmText}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default Modal;
