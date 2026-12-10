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

const AdminLogin = () => {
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
      navigate("/admin/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(username, password, rememberMe);
    setLoading(false);

    if (result.success) {
      navigate("/admin/dashboard");
    } else {
      setError(result.message || "Username atau password salah.");
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* ==========================================
          LEFT PANEL - Branding & Visual
      ========================================== */}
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
                Tourism Management System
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
              Portal Pengelola Resmi
            </div>

            <h2 className="font-heading text-4xl text-sand font-bold leading-tight mb-4">
              Kelola Kawasan <br />
              <span className="text-sand">Cagar Budaya</span> dengan Cerdas
            </h2>
            <p className="text-gray-300 text-sm leading-relaxed mb-8">
              Sistem Pendukung Keputusan Pariwisata Berkelanjutan Berbasis
              Artificial Intelligence untuk Kawasan Cagar Budaya Nasional Gua
              Liangkobori.
            </p>

            <div className="space-y-3">
              {[
                { icon: Leaf, text: "Pariwisata Berkelanjutan" },
                { icon: ShieldCheck, text: "Monitoring Real-time" },
                { icon: MapPin, text: "Analitik Berbasis AI" },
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
            © 2024 SISPATA. Hak Cipta Dilindungi.
          </motion.p>
        </div>
      </div>

      {/* ==========================================
          RIGHT PANEL - Login Form
      ========================================== */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-admin-bg">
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
              <h1 className="font-heading text-lg font-bold text-forest-deep leading-none">
                SISPATA
              </h1>
              <p className="text-[10px] text-text-secondary tracking-widest uppercase mt-0.5">
                Tourism Management
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-forest transition-colors mb-8 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Kembali ke Situs Publik
          </Link>

          <div className="mb-8">
            <h2 className="font-heading text-2xl font-bold text-text-primary mb-2">
              Masuk ke Dashboard
            </h2>
            <p className="text-sm text-text-secondary">
              Silakan masukkan kredensial Anda untuk mengakses panel pengelola.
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
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-admin-border rounded-xl text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all text-sm"
                  placeholder="Masukkan username"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/admin/forgot-password"
                  className="text-sm text-forest hover:text-forest-deep font-medium hover:underline"
                >
                  Lupa password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 bg-white border border-admin-border rounded-xl text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all text-sm"
                  placeholder="Masukkan password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors"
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
                className="w-4 h-4 rounded border-admin-border text-forest focus:ring-forest/20 cursor-pointer accent-forest"
              />
              <label
                htmlFor="remember"
                className="text-sm text-text-secondary cursor-pointer select-none"
              >
                Ingat saya di perangkat ini
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest text-white py-3 rounded-xl font-semibold text-sm hover:bg-forest-deep transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-soft hover:shadow-elevated"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                <>
                  Masuk ke Dashboard
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-text-secondary mt-10">
            Dilindungi dengan enkripsi standar industri (Bcrypt & JWT)
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminLogin;
