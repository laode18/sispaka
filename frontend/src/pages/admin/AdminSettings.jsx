import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Settings,
  Brain,
  Mail,
  Lock,
  Save,
  Eye,
  EyeOff,
  RefreshCw,
  Globe,
  Clock,
  AlertTriangle,
  Loader2,
  Zap,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import { adminAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const TABS = [
  { id: "profile", label: "Profil Saya", icon: User },
  { id: "system", label: "Konfigurasi Sistem", icon: Settings },
  { id: "ai", label: "Konfigurasi AI", icon: Brain },
];

const AdminSettings = () => {
  const { user, setUser } = useAuth(); // ✅ Ambil user dan fungsi setUser

  const [activeTab, setActiveTab] = useState("profile");

  const [systemConfig, setSystemConfig] = useState(null);
  const [aiConfig, setAiConfig] = useState(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRetraining, setIsRetraining] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: "",
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  // Sinkronisasi form dengan data user real saat component mount
  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || user.username || "",
        email: user.email || "",
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    }
  }, [user]);

  // Fetch Settings
  const fetchAllSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await adminAPI.getAllSettings();
      setSystemConfig(res.data.system || {});
      setAiConfig(res.data.ai || {});
    } catch (error) {
      console.error("Gagal memuat pengaturan:", error);
      toast.error("Gagal memuat pengaturan dari server.");
    } finally {
      setLoadingSettings(false);
    }
  };

  useEffect(() => {
    fetchAllSettings();
  }, []);

  // ✅ HANDLER REAL: UPDATE PROFIL (DIPERBAIKI)
  const handleSaveProfile = async () => {
    if (
      profileForm.new_password &&
      profileForm.new_password !== profileForm.confirm_password
    ) {
      return toast.error("Password baru tidak cocok!");
    }

    // Validasi: jika mau ganti password, current_password wajib diisi
    if (profileForm.new_password && !profileForm.current_password) {
      return toast.error("Masukkan password saat ini untuk mengubah password.");
    }

    setIsSubmitting(true);
    try {
      const payload = {
        full_name: profileForm.full_name,
        email: profileForm.email,
      };

      // Hanya kirim password jika ada perubahan
      if (profileForm.new_password) {
        payload.current_password = profileForm.current_password;
        payload.new_password = profileForm.new_password;
      }

      const res = await adminAPI.updateMyProfile(payload);

      // ✅ PERBAIKAN UTAMA: Cek tempat penyimpanan yang aktif sebelum update
      const updatedUser = { ...user, ...res.data };
      setUser(updatedUser);

      if (localStorage.getItem("admin_token")) {
        // Jika login dengan "Ingat Saya"
        localStorage.setItem("admin_user", JSON.stringify(updatedUser));
      } else {
        // Jika login biasa (session only)
        sessionStorage.setItem("admin_user", JSON.stringify(updatedUser));
      }

      toast.success("✅ Profil berhasil diperbarui!");

      // Reset field password
      setProfileForm({
        ...profileForm,
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal memperbarui profil.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // HANDLER REAL: UPDATE SYSTEM CONFIG
  const handleSaveSystemConfig = async () => {
    if (!systemConfig) return;
    setIsSubmitting(true);
    try {
      const settingsToUpdate = Object.entries(systemConfig).map(
        ([key, value]) => ({
          setting_key: key,
          setting_value: String(value),
        }),
      );
      await adminAPI.updateSettings({ settings: settingsToUpdate });
      toast.success("✅ Konfigurasi sistem berhasil disimpan ke database!");
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Gagal menyimpan konfigurasi sistem.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // HANDLER REAL: UPDATE AI CONFIG
  const handleSaveAIConfig = async () => {
    if (!aiConfig) return;
    setIsSubmitting(true);
    try {
      const settingsToUpdate = Object.entries(aiConfig).map(([key, value]) => ({
        setting_key: key,
        setting_value: String(value),
      }));
      await adminAPI.updateSettings({ settings: settingsToUpdate });
      toast.success("✅ Konfigurasi AI berhasil disimpan ke database!");
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Gagal menyimpan konfigurasi AI.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // HANDLER REAL: RETRAIN AI
  const handleRetrainAI = async () => {
    setIsRetraining(true);
    try {
      const res = await adminAPI.retrainAI();
      toast.success(`✅ ${res.data.message}`);
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail || "Gagal melatih ulang model AI.",
      );
    } finally {
      setIsRetraining(false);
    }
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loadingSettings && (activeTab === "system" || activeTab === "ai")) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest animate-spin mr-3" />
        <span className="text-text-secondary font-medium">
          Memuat pengaturan dari database...
        </span>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Pengaturan"
        description="Kelola profil pribadi, konfigurasi sistem, dan parameter AI."
        breadcrumb={[{ label: "Manajemen" }, { label: "Pengaturan" }]}
      />

      <div className="bg-white rounded-xl border border-admin-border mb-6 overflow-hidden">
        <div className="flex overflow-x-auto border-b border-admin-border">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap transition-all border-b-2 ${
                  isActive
                    ? "border-forest text-forest bg-forest/5"
                    : "border-transparent text-text-secondary hover:text-text-primary hover:bg-admin-hover/50"
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* TAB 1: PROFIL SAYA (REAL DATA) */}
            {activeTab === "profile" && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="max-w-2xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-20 h-20 rounded-full bg-forest/10 flex items-center justify-center text-forest text-2xl font-bold">
                      {user?.full_name?.charAt(0).toUpperCase() ||
                        user?.username?.charAt(0).toUpperCase() ||
                        "A"}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-text-primary text-lg">
                        {user?.full_name || user?.username || "Administrator"}
                      </h3>
                      <p className="text-sm text-text-secondary">
                        @{user?.username || "admin"}
                      </p>
                      <span className="inline-block mt-2 text-[10px] font-semibold px-2 py-1 rounded-md border bg-forest/10 text-forest border-forest/20 capitalize">
                        {user?.role?.replace("_", " ") || "Admin"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        value={profileForm.full_name}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            full_name: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        value={profileForm.email}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            email: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      />
                    </div>

                    <div className="pt-4 border-t border-admin-border">
                      <h4 className="text-sm font-semibold text-text-primary mb-3 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-forest" /> Ubah Password
                      </h4>
                      <div className="space-y-3">
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            value={profileForm.current_password}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                current_password: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all pr-10"
                            placeholder="Password saat ini (wajib jika ingin ganti password)"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="password"
                            value={profileForm.new_password}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                new_password: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                            placeholder="Password baru"
                          />
                          <input
                            type="password"
                            value={profileForm.confirm_password}
                            onChange={(e) =>
                              setProfileForm({
                                ...profileForm,
                                confirm_password: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                            placeholder="Konfirmasi password"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4">
                      <button
                        onClick={() =>
                          setProfileForm({
                            full_name: user?.full_name || "",
                            email: user?.email || "",
                            current_password: "",
                            new_password: "",
                            confirm_password: "",
                          })
                        }
                        className="px-4 py-2.5 rounded-lg bg-admin-bg text-text-secondary text-sm font-medium hover:bg-admin-hover transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        onClick={handleSaveProfile}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: KONFIGURASI SISTEM (REAL) */}
            {activeTab === "system" && systemConfig && (
              <motion.div
                key="system"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-forest" /> Pengaturan Umum
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Nama Aplikasi
                        </label>
                        <input
                          type="text"
                          value={systemConfig.app_name || ""}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              app_name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Nama Lengkap Aplikasi
                        </label>
                        <input
                          type="text"
                          value={systemConfig.app_full_name || ""}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              app_full_name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Organisasi
                        </label>
                        <input
                          type="text"
                          value={systemConfig.organization || ""}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              organization: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border">
                    <h4 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-forest" /> Konfigurasi Email
                    </h4>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                        Email Pengirim
                      </label>
                      <input
                        type="email"
                        value={systemConfig.email_from || ""}
                        onChange={(e) =>
                          setSystemConfig({
                            ...systemConfig,
                            email_from: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border">
                    <h4 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-forest" /> Regional &
                      Bahasa
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Zona Waktu
                        </label>
                        <select
                          value={systemConfig.timezone || "Asia/Makassar"}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              timezone: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        >
                          <option>Asia/Makassar</option>
                          <option>Asia/Jakarta</option>
                          <option>Asia/Jayapura</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Bahasa
                        </label>
                        <select
                          value={systemConfig.language || "id"}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              language: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        >
                          <option value="id">Indonesia</option>
                          <option value="en">English</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-status-warning" />{" "}
                          Mode Maintenance
                        </h4>
                        <p className="text-xs text-text-secondary mt-1">
                          Nonaktifkan akses publik sementara untuk pemeliharaan
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={systemConfig.maintenance_mode === "true"}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              maintenance_mode: e.target.checked
                                ? "true"
                                : "false",
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-admin-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-forest/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-admin-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest"></div>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4">
                    <button
                      onClick={fetchAllSettings}
                      className="px-4 py-2.5 rounded-lg bg-admin-bg text-text-secondary text-sm font-medium hover:bg-admin-hover transition-colors"
                    >
                      Reset ke Terakhir Simpan
                    </button>
                    <button
                      onClick={handleSaveSystemConfig}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}{" "}
                      {isSubmitting ? "Menyimpan..." : "Simpan Konfigurasi"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 3: KONFIGURASI AI (REAL) */}
            {activeTab === "ai" && aiConfig && (
              <motion.div
                key="ai"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="max-w-2xl space-y-6">
                  <div className="bg-gradient-to-br from-forest-deep to-forest text-white rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center">
                        <Brain className="w-6 h-6 text-sand" />
                      </div>
                      <div>
                        <h3 className="font-heading font-bold text-lg">
                          {aiConfig.model_type || "Random Forest Regressor"}
                        </h3>
                        <p className="text-sm text-gray-300">
                          Versi {aiConfig.model_version || "v2.4"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          Akurasi Threshold
                        </p>
                        <p className="font-bold text-xl text-sand">
                          {aiConfig.accuracy_threshold || 90}%
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          Data Points
                        </p>
                        <p className="font-bold text-xl">
                          {parseInt(aiConfig.data_points || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          Terakhir Dilatih
                        </p>
                        <p className="font-semibold">
                          {formatShortDate(aiConfig.last_trained)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          Confidence Level
                        </p>
                        <p className="font-bold text-xl text-sand">
                          {aiConfig.confidence_level || 95}%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
                      <Settings className="w-4 h-4 text-forest" /> Parameter
                      Model
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Tipe Model
                        </label>
                        <select
                          value={
                            aiConfig.model_type || "Random Forest Regressor"
                          }
                          onChange={(e) =>
                            setAiConfig({
                              ...aiConfig,
                              model_type: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        >
                          <option>Random Forest Regressor</option>
                          <option>XGBoost Regressor</option>
                          <option>Linear Regression</option>
                          <option>ARIMA Time Series</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                            Threshold Akurasi (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={aiConfig.accuracy_threshold || 90}
                            onChange={(e) =>
                              setAiConfig({
                                ...aiConfig,
                                accuracy_threshold: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                            Level Kepercayaan (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={aiConfig.confidence_level || 95}
                            onChange={(e) =>
                              setAiConfig({
                                ...aiConfig,
                                confidence_level: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                          Interval Retrain Otomatis (hari)
                        </label>
                        <select
                          value={aiConfig.retrain_interval || "30"}
                          onChange={(e) =>
                            setAiConfig({
                              ...aiConfig,
                              retrain_interval: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                        >
                          <option value="7">7 hari</option>
                          <option value="14">14 hari</option>
                          <option value="30">30 hari</option>
                          <option value="60">60 hari</option>
                          <option value="90">90 hari</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-admin-border">
                        <div>
                          <h5 className="text-sm font-semibold text-text-primary">
                            Auto Retrain
                          </h5>
                          <p className="text-xs text-text-secondary mt-0.5">
                            Otomatis latih ulang model saat interval tercapai
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={aiConfig.auto_retrain === "true"}
                            onChange={(e) =>
                              setAiConfig({
                                ...aiConfig,
                                auto_retrain: e.target.checked
                                  ? "true"
                                  : "false",
                              })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-admin-border peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-forest/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-admin-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border">
                    <div className="bg-admin-bg rounded-lg p-4 border border-admin-border">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-forest/10 flex items-center justify-center flex-shrink-0">
                          <RefreshCw className="w-5 h-5 text-forest" />
                        </div>
                        <div className="flex-1">
                          <h5 className="text-sm font-semibold text-text-primary mb-1">
                            Retrain Manual
                          </h5>
                          <p className="text-xs text-text-secondary leading-relaxed mb-3">
                            Latih ulang model AI (Random Forest) dengan data
                            historis terbaru dari database.
                          </p>
                          <button
                            onClick={handleRetrainAI}
                            disabled={isRetraining}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
                          >
                            {isRetraining ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Zap className="w-4 h-4" />
                            )}{" "}
                            {isRetraining
                              ? "Melatih Model..."
                              : "Retrain Sekarang"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4">
                    <button
                      onClick={fetchAllSettings}
                      className="px-4 py-2.5 rounded-lg bg-admin-bg text-text-secondary text-sm font-medium hover:bg-admin-hover transition-colors"
                    >
                      Reset ke Terakhir Simpan
                    </button>
                    <button
                      onClick={handleSaveAIConfig}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}{" "}
                      {isSubmitting ? "Menyimpan..." : "Simpan Konfigurasi"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
