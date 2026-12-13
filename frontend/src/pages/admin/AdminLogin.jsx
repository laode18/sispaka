import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { motion } from "framer-motion";
import {
  Lock,
  User,
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Eye,
  EyeOff,
  Leaf,
} from "lucide-react";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminLogin = () => {
  const { language } = useAppSettings();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate("/admin", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(username, password, rememberMe);
    setLoading(false);

    if (result.success) {
      navigate("/admin");
    } else {
      setError(result.message || t("login", "invalidCreds", language));
    }
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-gray-900 transition-colors duration-300">
      {/* LEFT PANEL - Branding & Visual */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-forest-deep overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-sand rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-sage rounded-full blur-3xl" />
        </div>

        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-3"
          >
            <div className="w-11 h-11 bg-sand rounded-xl flex items-center justify-center text-forest-deep shadow-lg">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold leading-none">
                SISPATA
              </h1>
              <p className="text-[10px] text-gray-400 tracking-widest uppercase mt-1">
                {t("nav", "adminSub", language)}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-md"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-xs font-medium text-sand mb-6">
              <ShieldCheck className="w-3.5 h-3.5" />
              {t("login", "portal", language)}
            </div>

            <h2 className="font-heading text-4xl text-sand font-bold leading-tight mb-4">
              {t("login", "title", language)} <br />
              <span className="text-sand">
                {t("login", "subtitle", language)}
              </span>
            </h2>
            <p className="text-gray-300 text-sm leading-relaxed mb-8">
              {t("login", "description", language)}
            </p>

            <div className="space-y-3">
              {[
                { icon: Leaf, text: t("login", "feature1", language) },
                { icon: ShieldCheck, text: t("login", "feature2", language) },
                { icon: MapPin, text: t("login", "feature3", language) },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + idx * 0.1 }}
                  className="flex items-center gap-3 text-sm text-gray-200"
                >
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <item.icon className="w-4 h-4 text-sand" />
                  </div>
                  <span>{item.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="text-xs text-gray-500"
          >
            {t("footer", "rights", language).replace("2026", "2024")}
          </motion.p>
        </div>
      </div>

      {/* RIGHT PANEL - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-admin-bg dark:bg-gray-900 transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-forest rounded-lg flex items-center justify-center text-sand">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-lg font-bold text-forest-deep dark:text-gray-100 leading-none transition-colors duration-300">
                SISPATA
              </h1>
              <p className="text-[10px] text-text-secondary dark:text-gray-400 tracking-widest uppercase mt-0.5 transition-colors duration-300">
                {t("nav", "adminSub", language)}
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors mb-8 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            {t("login", "backToPublic", language)}
          </Link>

          <div className="mb-8">
            <h2 className="font-heading text-2xl font-bold text-text-primary dark:text-gray-100 mb-2 transition-colors duration-300">
              {t("login", "loginTitle", language)}
            </h2>
            <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("login", "loginDesc", language)}
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-status-danger/10 border border-status-danger/20 rounded-xl flex items-start gap-3"
            >
              <div className="w-5 h-5 rounded-full bg-status-danger/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="w-1.5 h-1.5 bg-status-danger rounded-full" />
              </div>
              <p className="text-sm text-status-danger">{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-2 transition-colors duration-300">
                {t("login", "username", language)}
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-500 transition-colors duration-300" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 rounded-xl text-text-primary dark:text-gray-100 placeholder:text-text-secondary/50 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all text-sm duration-300"
                  placeholder={t("login", "usernamePlaceholder", language)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider transition-colors duration-300">
                  {t("login", "password", language)}
                </label>
                <Link
                  to="/admin/forgot-password"
                  className="text-sm text-forest dark:text-sand hover:text-forest-deep dark:hover:text-sand-light font-medium hover:underline transition-colors duration-300"
                >
                  {t("login", "forgotPassword", language)}
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-500 transition-colors duration-300" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 bg-white dark:bg-gray-800 border border-admin-border dark:border-gray-700 rounded-xl text-text-primary dark:text-gray-100 placeholder:text-text-secondary/50 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all text-sm duration-300"
                  placeholder={t("login", "passwordPlaceholder", language)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-500 hover:text-text-primary dark:hover:text-gray-100 transition-colors duration-300"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-admin-border dark:border-gray-600 text-forest dark:text-sand focus:ring-forest/20 dark:focus:ring-sand/20 cursor-pointer accent-forest dark:accent-sand transition-colors duration-300"
              />
              <label
                htmlFor="remember"
                className="text-sm text-text-secondary dark:text-gray-400 cursor-pointer select-none transition-colors duration-300"
              >
                {t("login", "rememberMe", language)}
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest dark:bg-sand text-white dark:text-forest-deep py-3 rounded-xl font-semibold text-sm hover:bg-forest-deep dark:hover:bg-sand-light transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-soft hover:shadow-elevated"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 dark:border-forest-deep/30 border-t-white dark:border-t-forest-deep rounded-full animate-spin" />
                  {t("login", "verifying", language)}
                </>
              ) : (
                <>
                  {t("login", "loginButton", language)}
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-text-secondary dark:text-gray-400 mt-10 transition-colors duration-300">
            {t("login", "security", language)}
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminLogin;
