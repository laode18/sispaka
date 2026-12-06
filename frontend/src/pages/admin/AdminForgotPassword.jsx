import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaEnvelope, FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../services/api";

const AdminForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/api/auth/forgot-password", { email });
      setSuccess(true);
      toast.success("Instruksi reset password telah dikirim ke email Anda.");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal mengirim permintaan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ivory px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-soft border border-admin-border p-8"
      >
        <Link
          to="/admin/login"
          className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-forest mb-6 transition-colors"
        >
          <FaArrowLeft /> Kembali ke Login
        </Link>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-forest/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaEnvelope className="w-8 h-8 text-forest" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-forest-deep">
            Lupa Password?
          </h1>
          <p className="text-sm text-text-secondary mt-2">
            Masukkan email yang terdaftar pada akun admin Anda. Kami akan
            mengirimkan tautan untuk mengatur ulang password.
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
                <p className="font-semibold text-sm">Permintaan Berhasil!</p>
                <p className="text-xs mt-1">
                  Silakan cek inbox email Anda (termasuk folder Spam) untuk
                  tautan reset password.
                </p>
              </div>
            </div>
            <Link
              to="/admin/login"
              className="text-forest font-semibold hover:underline text-sm"
            >
              Kembali ke halaman Login
            </Link>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                placeholder="admin@liangkobori.go.id"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest text-white py-3 rounded-xl font-semibold hover:bg-forest-deep transition-all duration-300 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              ) : (
                "Kirim Tautan Reset"
              )}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default AdminForgotPassword;
