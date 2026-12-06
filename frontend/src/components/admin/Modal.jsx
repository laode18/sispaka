import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle, CheckCircle, Info } from "lucide-react";

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  onConfirm,
  confirmText = "Simpan",
  cancelText = "Batal",
  variant = "default", // 'default' | 'danger' | 'success'
  loading = false,
  size = "md", // 'sm' | 'md' | 'lg'
}) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
  };

  const variantConfig = {
    default: {
      icon: <Info className="w-5 h-5 text-status-info" />,
      bg: "bg-status-info/10",
    },
    danger: {
      icon: <AlertTriangle className="w-5 h-5 text-status-danger" />,
      bg: "bg-status-danger/10",
    },
    success: {
      icon: <CheckCircle className="w-5 h-5 text-status-success" />,
      bg: "bg-status-success/10",
    },
  };

  const config = variantConfig[variant];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-forest-deep/40 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className={`relative bg-white rounded-2xl shadow-elevated w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-admin-border">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-lg ${config.bg} flex items-center justify-center`}
              >
                {config.icon}
              </div>
              <h3 className="font-heading font-semibold text-text-primary text-base">
                {title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-admin-hover flex items-center justify-center text-text-secondary transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-admin-border bg-admin-bg/50 flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-admin-hover rounded-lg transition-colors"
            >
              {cancelText}
            </button>
            {onConfirm && (
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
                  variant === "danger"
                    ? "bg-status-danger text-white hover:bg-status-danger/90"
                    : "bg-forest text-white hover:bg-forest-deep"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading && (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
