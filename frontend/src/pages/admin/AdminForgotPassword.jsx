import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaEnvelope, FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminForgotPassword = () => {
  const { language } = useAppSettings();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/api/auth/forgot-password", { email });
      setSuccess(true);
      toast.success(t("forgotPassword", "toastSuccess", language));
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("forgotPassword", "toastFail", language),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory dark:bg-gray-900 px-4 transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-soft border border-admin-border dark:border-gray-700 p-8 transition-colors duration-300"
      >
        <Link
          to="/admin/login"
          className="inline-flex items-center gap-2 text-sm text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand mb-6 transition-colors duration-300"
        >
          <FaArrowLeft /> {t("forgotPassword", "backToLogin", language)}
        </Link>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-forest/10 dark:bg-forest/20 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
            <FaEnvelope className="w-8 h-8 text-forest dark:text-sand transition-colors duration-300" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
            {t("forgotPassword", "title", language)}
          </h1>
          <p className="text-sm text-text-secondary dark:text-gray-400 mt-2 transition-colors duration-300">
            {t("forgotPassword", "desc", language)}
          </p>
        </div>

        {success ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            <div className="bg-status-success/10 border border-status-success/20 text-status-success p-4 rounded-xl mb-6 flex items-start gap-3 text-left">
              <FaCheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-sm">
                  {t("forgotPassword", "successTitle", language)}
                </p>
                <p className="text-xs mt-1">
                  {t("forgotPassword", "successDesc", language)}
                </p>
              </div>
            </div>
            <Link
              to="/admin/login"
              className="text-forest dark:text-sand font-semibold hover:underline text-sm transition-colors duration-300"
            >
              {t("forgotPassword", "backToLoginLink", language)}
            </Link>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("forgotPassword", "emailLabel", language)}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-xl text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                placeholder="admin@liangkobori.go.id"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest dark:bg-sand text-white dark:text-forest-deep py-3 rounded-xl font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-all duration-300 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white dark:border-forest-deep"></div>
              ) : (
                t("forgotPassword", "sendBtn", language)
              )}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default AdminForgotPassword;
