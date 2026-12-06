import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaClock,
  FaPaperPlane,
  FaCheckCircle,
} from "react-icons/fa";
import { visitorAPI } from "../services/api";
import { toast } from "react-toastify";

const CATEGORIES = [
  { value: "general", label: "Pertanyaan Umum", icon: "❓" },
  { value: "visit_info", label: "Informasi Kunjungan", icon: "🗺️" },
  { value: "suggestion", label: "Saran & Masukan", icon: "💡" },
  { value: "complaint", label: "Kritik & Keluhan", icon: "⚠️" },
  { value: "other", label: "Lainnya", icon: "📝" },
];

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    category: "general",
    message: "",
  });
  const [contactInfo, setContactInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [dynamicContent, setDynamicContent] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [infoRes, contentRes] = await Promise.all([
          visitorAPI.getContactInfo(),
          visitorAPI.getSiteContents(),
        ]);
        setContactInfo(infoRes.data);

        const contactContent = contentRes.data.find(
          (c) => c.section === "contact" || c.section === "contact_info",
        );
        if (contactContent) {
          setDynamicContent(contactContent);
        }
      } catch (error) {
        // Fallback jika endpoint belum ada datanya atau error
        setContactInfo({
          office_address:
            "Kawasan Cagar Budaya Nasional Gua Liangkobori, Sulawesi Tenggara",
          phone: "+62 812-3456-7890",
          emergency_contact: "+62 811-9876-5432",
          email: "info@liangkobori.go.id",
          operational_hours: "Senin - Minggu: 08.00 - 17.00 WITA",
        });
      }
    };
    fetchData();
  }, []);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await visitorAPI.submitContact(formData);
      toast.success(
        "✅ Pesan Anda berhasil dikirim! Kami akan membalas segera.",
      );
      setSubmitted(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "",
        category: "general",
        message: "",
      });
      setTimeout(() => setSubmitted(false), 5000);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal mengirim pesan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-ivory py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-forest-deep mb-4">
            {dynamicContent?.title || "Hubungi Kami"}
          </h1>
          <p className="text-text-secondary text-lg max-w-2xl mx-auto whitespace-pre-line">
            {dynamicContent?.content ||
              "Punya pertanyaan sebelum berkunjung? Ingin memberikan saran atau kritik? Tim kami siap membantu Anda."}
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Kolom Kiri: Info Kontak */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="bg-gradient-to-br from-forest-deep to-forest text-white rounded-2xl p-8 shadow-soft sticky top-24">
              <h2 className="font-heading text-2xl font-bold mb-6 text-sand">
                Informasi Kontak
              </h2>

              {contactInfo ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                      <FaMapMarkerAlt className="text-sand text-lg" />
                    </div>
                    <div>
                      <p className="text-xs text-sand uppercase tracking-wider mb-1 font-semibold">
                        Alamat
                      </p>
                      <p className="text-sm text-gray-100 leading-relaxed">
                        {contactInfo.office_address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                      <FaPhone className="text-sand text-lg" />
                    </div>
                    <div>
                      <p className="text-xs text-sand uppercase tracking-wider mb-1 font-semibold">
                        Telepon
                      </p>
                      <p className="text-sm text-gray-100">
                        {contactInfo.phone}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Darurat: {contactInfo.emergency_contact}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                      <FaEnvelope className="text-sand text-lg" />
                    </div>
                    <div>
                      <p className="text-xs text-sand uppercase tracking-wider mb-1 font-semibold">
                        Email
                      </p>
                      <p className="text-sm text-gray-100 break-all">
                        {contactInfo.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                      <FaClock className="text-sand text-lg" />
                    </div>
                    <div>
                      <p className="text-xs text-sand uppercase tracking-wider mb-1 font-semibold">
                        Jam Operasional
                      </p>
                      <p className="text-sm text-gray-100">
                        {contactInfo.operational_hours}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-40">
                  <p className="text-gray-300 text-sm animate-pulse">
                    Memuat informasi kontak...
                  </p>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-white/20">
                <p className="text-xs text-sand mb-2 font-semibold flex items-center gap-1">
                  <span>💡</span> Tips:
                </p>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Untuk pertanyaan mendesak seputar kunjungan, disarankan
                  menghubungi nomor telepon kami. Untuk saran/kritik, silakan
                  gunakan form di samping.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Kolom Kanan: Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="bg-white rounded-2xl p-6 md:p-8 shadow-soft border border-admin-border">
              <h2 className="font-heading text-2xl font-bold text-forest-deep mb-6">
                Kirim Pesan Kepada Kami
              </h2>

              {submitted && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-status-success/10 border border-status-success/20 text-status-success px-4 py-3 rounded-xl mb-6 flex items-center gap-3"
                >
                  <FaCheckCircle className="text-xl flex-shrink-0" />
                  <span className="text-sm font-medium">
                    Pesan berhasil dikirim! Tim kami akan membalas dalam 1x24
                    jam.
                  </span>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      placeholder="Nama Anda"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      placeholder="email@contoh.com"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                      No. Telepon (Opsional)
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      placeholder="+62 812-..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                      Kategori *
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all appearance-none cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.icon} {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                    Subjek *
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                    placeholder="Contoh: Pertanyaan tentang jam buka"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                    Pesan *
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows="6"
                    className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all resize-none"
                    placeholder="Tuliskan pertanyaan, saran, atau kritik Anda secara detail..."
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-forest text-white py-3.5 rounded-xl font-semibold hover:bg-forest-deep transition-all duration-300 shadow-soft hover:shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>{" "}
                      Mengirim...
                    </>
                  ) : (
                    <>
                      <FaPaperPlane className="text-sm" /> Kirim Pesan
                    </>
                  )}
                </button>

                <p className="text-xs text-text-secondary text-center mt-4">
                  Dengan mengirim pesan, Anda menyetujui bahwa data Anda akan
                  digunakan hanya untuk keperluan respons dari tim pengelola.
                </p>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
