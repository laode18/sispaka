import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminResetPassword = () => {
  const { language } = useAppSettings();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [formData, setFormData] = useState({ password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isValidToken, setIsValidToken] = useState(true);

  useEffect(() => {
    if (!token) {
      setIsValidToken(false);
      toast.error(t("resetPassword", "invalidToast", language));
    }
  }, [token, language]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm) {
      return toast.error(t("resetPassword", "mismatch", language));
    }
    if (formData.password.length < 6) {
      return toast.error(t("resetPassword", "minLen", language));
    }

    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", {
        token,
        new_password: formData.password,
      });
      toast.success(t("resetPassword", "successToast", language));
      navigate("/admin/login");
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("resetPassword", "failToast", language),
      );
      setIsValidToken(false);
    } finally {
      setLoading(false);
    }
  };

  if (!isValidToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory dark:bg-gray-900 px-4 transition-colors duration-300">
        <div className="text-center bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-soft border border-admin-border dark:border-gray-700 max-w-md w-full transition-colors duration-300">
          <h2 className="font-heading text-xl font-bold text-status-danger mb-2">
            {t("resetPassword", "invalidTitle", language)}
          </h2>
          <p className="text-sm text-text-secondary dark:text-gray-400 mb-6 transition-colors duration-300">
            {t("resetPassword", "invalidDesc", language)}
          </p>
          <button
            onClick={() => navigate("/admin/forgot-password")}
            className="text-forest dark:text-sand font-semibold hover:underline transition-colors duration-300"
          >
            {t("resetPassword", "requestNew", language)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory dark:bg-gray-900 px-4 transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-soft border border-admin-border dark:border-gray-700 p-8 transition-colors duration-300"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-forest/10 dark:bg-forest/20 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors duration-300">
            <FaLock className="w-8 h-8 text-forest dark:text-sand transition-colors duration-300" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-forest-deep dark:text-gray-100 transition-colors duration-300">
            {t("resetPassword", "title", language)}
          </h1>
          <p className="text-sm text-text-secondary dark:text-gray-400 mt-2 transition-colors duration-300">
            {t("resetPassword", "desc", language)}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("resetPassword", "newPassword", language)}
            </label>
            <input
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
              className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-xl text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all pr-10 duration-300"
              placeholder={t("resetPassword", "newHint", language)}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 transition-colors duration-300"
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("resetPassword", "confirmPassword", language)}
            </label>
            <input
              type="password"
              value={formData.confirm}
              onChange={(e) =>
                setFormData({ ...formData, confirm: e.target.value })
              }
              required
              className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-xl text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              placeholder={t("resetPassword", "confirmHint", language)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-forest dark:bg-sand text-white dark:text-forest-deep py-3 rounded-xl font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-all duration-300 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white dark:border-forest-deep"></div>
            ) : (
              t("resetPassword", "saveBtn", language)
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default AdminResetPassword;
