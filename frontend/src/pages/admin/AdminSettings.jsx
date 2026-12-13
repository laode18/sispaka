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
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminSettings = () => {
  const { language } = useAppSettings();
  const { user, setUser } = useAuth();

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

  const fetchAllSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await adminAPI.getAllSettings();
      setSystemConfig(res.data.system || {});
      setAiConfig(res.data.ai || {});
    } catch (error) {
      console.error("Gagal memuat pengaturan:", error);
      toast.error(t("adminSettings", "loadFail", language));
    } finally {
      setLoadingSettings(false);
    }
  };

  useEffect(() => {
    fetchAllSettings();
  }, []);

  const handleSaveProfile = async () => {
    if (
      profileForm.new_password &&
      profileForm.new_password !== profileForm.confirm_password
    ) {
      return toast.error(t("resetPassword", "mismatch", language));
    }

    if (profileForm.new_password && !profileForm.current_password) {
      return toast.error(t("adminSettings", "currPassRequired", language));
    }

    setIsSubmitting(true);
    try {
      const payload = {
        full_name: profileForm.full_name,
        email: profileForm.email,
      };

      if (profileForm.new_password) {
        payload.current_password = profileForm.current_password;
        payload.new_password = profileForm.new_password;
      }

      const res = await adminAPI.updateMyProfile(payload);
      const updatedUser = { ...user, ...res.data };
      setUser(updatedUser);

      if (localStorage.getItem("admin_token")) {
        localStorage.setItem("admin_user", JSON.stringify(updatedUser));
      } else {
        sessionStorage.setItem("admin_user", JSON.stringify(updatedUser));
      }

      toast.success(t("adminSettings", "profileUpdated", language));

      setProfileForm({
        ...profileForm,
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminSettings", "profileFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
      toast.success(t("adminSettings", "sysSaved", language));
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminSettings", "saveFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveAIConfig = async () => {
    if (!aiConfig) return;
    setIsSubmitting(true);
    try {
      const settingsToUpdate = Object.entries(aiConfig).map(([key, value]) => ({
        setting_key: key,
        setting_value: String(value),
      }));
      await adminAPI.updateSettings({ settings: settingsToUpdate });
      toast.success(t("adminSettings", "aiSaved", language));
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminSettings", "saveFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetrainAI = async () => {
    setIsRetraining(true);
    try {
      const res = await adminAPI.retrainAI();
      toast.success(`✅ ${res.data.message}`);
      await fetchAllSettings();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminSettings", "retrainFail", language),
      );
    } finally {
      setIsRetraining(false);
    }
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString(
      language === "id" ? "id-ID" : "en-US",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      },
    );
  };

  if (loadingSettings && (activeTab === "system" || activeTab === "ai")) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-10 h-10 text-forest dark:text-sand animate-spin mr-3 transition-colors duration-300" />
        <span className="text-text-secondary dark:text-gray-400 font-medium transition-colors duration-300">
          {t("adminSettings", "loading", language)}
        </span>
      </div>
    );
  }

  const TABS = [
    {
      id: "profile",
      label: t("adminSettings", "tabProfile", language),
      icon: User,
    },
    {
      id: "system",
      label: t("adminSettings", "tabSystem", language),
      icon: Settings,
    },
    { id: "ai", label: t("adminSettings", "tabAI", language), icon: Brain },
  ];

  return (
    <div>
      <PageHeader
        title={t("adminSettings", "title", language)}
        description={t("adminSettings", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupManagement", language) },
          { label: t("adminSettings", "title", language) },
        ]}
      />

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 mb-6 overflow-hidden transition-colors duration-300">
        <div className="flex overflow-x-auto border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap transition-all border-b-2 duration-300 ${
                  isActive
                    ? "border-forest dark:border-sand text-forest dark:text-sand bg-forest/5 dark:bg-forest/10"
                    : "border-transparent text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 hover:bg-admin-hover/50 dark:hover:bg-gray-700/50"
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* TAB 1: PROFIL SAYA */}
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
                    <div className="w-20 h-20 rounded-full bg-forest/10 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand text-2xl font-bold transition-colors duration-300">
                      {user?.full_name?.charAt(0).toUpperCase() ||
                        user?.username?.charAt(0).toUpperCase() ||
                        "A"}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-text-primary dark:text-gray-100 text-lg transition-colors duration-300">
                        {user?.full_name || user?.username || "Administrator"}
                      </h3>
                      <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        @{user?.username || "admin"}
                      </p>
                      <span className="inline-block mt-2 text-[10px] font-semibold px-2 py-1 rounded-md border bg-forest/10 dark:bg-forest/20 text-forest dark:text-sand border-forest/20 dark:border-forest/30 capitalize transition-colors duration-300">
                        {user?.role?.replace("_", " ") || "Admin"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                        {t("adminSettings", "fullName", language)}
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
                        className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                        {t("adminSettings", "email", language)}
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
                        className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                      />
                    </div>

                    <div className="pt-4 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                      <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-3 flex items-center gap-2 transition-colors duration-300">
                        <Lock className="w-4 h-4 text-forest dark:text-sand" />{" "}
                        {t("adminSettings", "changePass", language)}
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
                            className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all pr-10 duration-300"
                            placeholder={t(
                              "adminSettings",
                              "currPassPlaceholder",
                              language,
                            )}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary dark:text-gray-400 hover:text-text-primary dark:hover:text-gray-100 transition-colors duration-300"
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
                            className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                            placeholder={t(
                              "adminSettings",
                              "newPassPlaceholder",
                              language,
                            )}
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
                            className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                            placeholder={t(
                              "adminSettings",
                              "confirmPassPlaceholder",
                              language,
                            )}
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
                        className="px-4 py-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 text-sm font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300"
                      >
                        {t("common", "cancel", language)}
                      </button>
                      <button
                        onClick={handleSaveProfile}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
                      >
                        {isSubmitting ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        {isSubmitting
                          ? t("adminSettings", "saving", language)
                          : t("adminSettings", "saveChanges", language)}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: KONFIGURASI SISTEM */}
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
                    <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2 transition-colors duration-300">
                      <Globe className="w-4 h-4 text-forest dark:text-sand" />{" "}
                      {t("adminSettings", "generalSettings", language)}
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "appName", language)}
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
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "appFullName", language)}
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
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "organization", language)}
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
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                    <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2 transition-colors duration-300">
                      <Mail className="w-4 h-4 text-forest dark:text-sand" />{" "}
                      {t("adminSettings", "emailConfig", language)}
                    </h4>
                    <div>
                      <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                        {t("adminSettings", "senderEmail", language)}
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
                        className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                    <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2 transition-colors duration-300">
                      <Clock className="w-4 h-4 text-forest dark:text-sand" />{" "}
                      {t("adminSettings", "regionalLang", language)}
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "timezone", language)}
                        </label>
                        <select
                          value={systemConfig.timezone || "Asia/Makassar"}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              timezone: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        >
                          <option>Asia/Makassar</option>
                          <option>Asia/Jakarta</option>
                          <option>Asia/Jayapura</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "language", language)}
                        </label>
                        <select
                          value={systemConfig.language || "id"}
                          onChange={(e) =>
                            setSystemConfig({
                              ...systemConfig,
                              language: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        >
                          <option value="id">Indonesia</option>
                          <option value="en">English</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 flex items-center gap-2 transition-colors duration-300">
                          <AlertTriangle className="w-4 h-4 text-status-warning" />{" "}
                          {t("adminSettings", "maintenanceMode", language)}
                        </h4>
                        <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
                          {t("adminSettings", "maintenanceDesc", language)}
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
                        <div className="w-11 h-6 bg-admin-border dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-forest/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-admin-border dark:after:border-gray-500 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest dark:peer-checked:bg-sand"></div>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4">
                    <button
                      onClick={fetchAllSettings}
                      className="px-4 py-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 text-sm font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300"
                    >
                      {t("adminSettings", "resetLastSaved", language)}
                    </button>
                    <button
                      onClick={handleSaveSystemConfig}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {isSubmitting
                        ? t("adminSettings", "saving", language)
                        : t("adminSettings", "saveConfig", language)}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 3: KONFIGURASI AI */}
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
                          {t("adminSettings", "version", language)}{" "}
                          {aiConfig.model_version || "v2.4"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          {t("adminSettings", "accThreshold", language)}
                        </p>
                        <p className="font-bold text-xl text-sand">
                          {aiConfig.accuracy_threshold || 90}%
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          {t("adminSettings", "dataPoints", language)}
                        </p>
                        <p className="font-bold text-xl">
                          {parseInt(aiConfig.data_points || 0).toLocaleString(
                            language === "id" ? "id-ID" : "en-US",
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          {t("adminSettings", "lastTrained", language)}
                        </p>
                        <p className="font-semibold">
                          {formatShortDate(aiConfig.last_trained)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
                          {t("adminSettings", "confLevel", language)}
                        </p>
                        <p className="font-bold text-xl text-sand">
                          {aiConfig.confidence_level || 95}%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-4 flex items-center gap-2 transition-colors duration-300">
                      <Settings className="w-4 h-4 text-forest dark:text-sand" />{" "}
                      {t("adminSettings", "modelParams", language)}
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "modelType", language)}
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
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        >
                          <option>Random Forest Regressor</option>
                          <option>XGBoost Regressor</option>
                          <option>Linear Regression</option>
                          <option>ARIMA Time Series</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                            {t("adminSettings", "thresholdPct", language)}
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
                            className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                            {t("adminSettings", "confPct", language)}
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
                            className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                          {t("adminSettings", "retrainInterval", language)}
                        </label>
                        <select
                          value={aiConfig.retrain_interval || "30"}
                          onChange={(e) =>
                            setAiConfig({
                              ...aiConfig,
                              retrain_interval: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                        >
                          <option value="7">
                            7 {t("adminSettings", "daysUnit", language)}
                          </option>
                          <option value="14">
                            14 {t("adminSettings", "daysUnit", language)}
                          </option>
                          <option value="30">
                            30 {t("adminSettings", "daysUnit", language)}
                          </option>
                          <option value="60">
                            60 {t("adminSettings", "daysUnit", language)}
                          </option>
                          <option value="90">
                            90 {t("adminSettings", "daysUnit", language)}
                          </option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                        <div>
                          <h5 className="text-sm font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                            {t("adminSettings", "autoRetrain", language)}
                          </h5>
                          <p className="text-xs text-text-secondary dark:text-gray-400 mt-0.5 transition-colors duration-300">
                            {t("adminSettings", "autoRetrainDesc", language)}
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
                          <div className="w-11 h-6 bg-admin-border dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-forest/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-admin-border dark:after:border-gray-500 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest dark:peer-checked:bg-sand"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-admin-border dark:border-gray-700 transition-colors duration-300">
                    <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-4 border border-admin-border dark:border-gray-600 transition-colors duration-300">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-forest/10 dark:bg-forest/20 flex items-center justify-center flex-shrink-0 transition-colors duration-300">
                          <RefreshCw className="w-5 h-5 text-forest dark:text-sand" />
                        </div>
                        <div className="flex-1">
                          <h5 className="text-sm font-semibold text-text-primary dark:text-gray-100 mb-1 transition-colors duration-300">
                            {t("adminSettings", "manualRetrain", language)}
                          </h5>
                          <p className="text-xs text-text-secondary dark:text-gray-400 leading-relaxed mb-3 transition-colors duration-300">
                            {t("adminSettings", "manualRetrainDesc", language)}
                          </p>
                          <button
                            onClick={handleRetrainAI}
                            disabled={isRetraining}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
                          >
                            {isRetraining ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Zap className="w-4 h-4" />
                            )}
                            {isRetraining
                              ? t("adminSettings", "retraining", language)
                              : t("adminSettings", "retrainNow", language)}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4">
                    <button
                      onClick={fetchAllSettings}
                      className="px-4 py-2.5 rounded-lg bg-admin-bg dark:bg-gray-700 text-text-secondary dark:text-gray-400 text-sm font-medium hover:bg-admin-hover dark:hover:bg-gray-600 transition-colors duration-300"
                    >
                      {t("adminSettings", "resetLastSaved", language)}
                    </button>
                    <button
                      onClick={handleSaveAIConfig}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
                    >
                      {isSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {isSubmitting
                        ? t("adminSettings", "saving", language)
                        : t("adminSettings", "saveConfig", language)}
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
