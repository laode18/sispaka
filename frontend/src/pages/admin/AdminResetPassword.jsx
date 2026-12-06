import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FaLock, FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../services/api";

const AdminResetPassword = () => {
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
      toast.error("Tautan reset password tidak valid.");
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm) {
      return toast.error("Konfirmasi password tidak cocok.");
    }
    if (formData.password.length < 6) {
      return toast.error("Password minimal 6 karakter.");
    }

    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", {
        token,
        new_password: formData.password,
      });
      toast.success("Password berhasil diubah! Silakan login.");
      navigate("/admin/login");
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          "Gagal mengubah password. Tautan mungkin sudah kedaluwarsa.",
      );
      setIsValidToken(false);
    } finally {
      setLoading(false);
    }
  };

  if (!isValidToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory px-4">
        <div className="text-center bg-white p-8 rounded-2xl shadow-soft border border-admin-border max-w-md w-full">
          <h2 className="font-heading text-xl font-bold text-status-danger mb-2">
            Tautan Tidak Valid
          </h2>
          <p className="text-sm text-text-secondary mb-6">
            Tautan ini mungkin sudah kedaluwarsa atau pernah digunakan.
          </p>
          <button
            onClick={() => navigate("/admin/forgot-password")}
            className="text-forest font-semibold hover:underline"
          >
            Minta tautan baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-soft border border-admin-border p-8"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-forest/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaLock className="w-8 h-8 text-forest" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-forest-deep">
            Atur Ulang Password
          </h1>
          <p className="text-sm text-text-secondary mt-2">
            Buat password baru yang kuat untuk akun Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Password Baru
            </label>
            <input
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
              className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all pr-10"
              placeholder="Minimal 6 karakter"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-text-secondary hover:text-text-primary"
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Konfirmasi Password
            </label>
            <input
              type="password"
              value={formData.confirm}
              onChange={(e) =>
                setFormData({ ...formData, confirm: e.target.value })
              }
              required
              className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              placeholder="Ulangi password baru"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-forest text-white py-3 rounded-xl font-semibold hover:bg-forest-deep transition-all duration-300 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
            ) : (
              "Simpan Password Baru"
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default AdminResetPassword;
