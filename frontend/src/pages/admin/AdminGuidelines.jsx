import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Award,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  X,
  Globe,
  MapPin,
  Upload,
  Link as LinkIcon,
  ExternalLink,
  Shield,
  CheckCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";
import { getFullImageUrl } from "../../utils/helpers";

const DEFAULT_ACHIEVEMENT_IMAGE =
  "https://images.unsplash.com/photo-1567427017947-678e2cbec655?q=800&auto=format&fit=crop";

const AdminGuidelines = () => {
  const { language } = useAppSettings();
  const [activeTab, setActiveTab] = useState("achievement");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    destination_id: "",
    title: "",
    description: "",
    icon: "Award",
    source_link: "",
    order_index: 0,
    is_active: true,
    image: null,
  });
  const [imagePreview, setImagePreview] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getGuidelines();
      setData(res.data || []);
    } catch (error) {
      toast.error(t("adminGuidelines", "loadFail", language));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredData = data.filter((item) => item.guideline_type === activeTab);

  const handleOpenModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      setFormData({
        destination_id: item.destination_id || "",
        title: item.title,
        description: item.description,
        icon: item.icon,
        source_link: item.source_link || "",
        order_index: item.order_index,
        is_active: item.is_active,
        image: null,
      });
      setImagePreview(item.image_url ? getFullImageUrl(item.image_url) : "");
    } else {
      setFormData({
        destination_id: "",
        title: "",
        description: "",
        icon: activeTab === "achievement" ? "Award" : "AlertTriangle",
        source_link: "",
        order_index: 0,
        is_active: true,
        image: null,
      });
      setImagePreview("");
    }
    setIsModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append("title", formData.title);
      payload.append("description", formData.description);
      payload.append("icon", formData.icon);
      payload.append("guideline_type", activeTab);
      payload.append("order_index", formData.order_index);
      payload.append("is_active", formData.is_active);
      payload.append("source_link", formData.source_link || "");

      if (
        formData.destination_id &&
        formData.destination_id.toString().trim() !== ""
      ) {
        payload.append("destination_id", formData.destination_id);
      }

      if (formData.image) {
        payload.append("image", formData.image);
      }

      if (editingItem) {
        await adminAPI.updateGuideline(editingItem.id, payload);
        toast.success(t("adminGuidelines", "updateOk", language));
      } else {
        await adminAPI.createGuideline(payload);
        toast.success(t("adminGuidelines", "createOk", language));
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminGuidelines", "saveFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("common", "deleteConfirm", language))) return;
    try {
      await adminAPI.deleteGuideline(id);
      toast.success(t("adminGuidelines", "deleteOk", language));
      fetchData();
    } catch (error) {
      toast.error(t("adminGuidelines", "deleteFail", language));
    }
  };

  const getIconComponent = (iconName) => {
    const icons = { Award, AlertTriangle, Shield, CheckCircle, Globe, MapPin };
    const Icon = icons[iconName] || Award;
    return <Icon className="w-5 h-5" />;
  };

  return (
    <div>
      <PageHeader
        title={t("adminGuidelines", "title", language)}
        description={t("adminGuidelines", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMaster", language) },
          { label: t("adminGuidelines", "title", language) },
        ]}
        action={
          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft"
          >
            <Plus className="w-4 h-4" />{" "}
            {t("adminGuidelines", "addBtn", language)}
          </button>
        }
      />

      <div className="flex gap-4 mb-6 border-b border-admin-border dark:border-gray-700">
        <button
          onClick={() => setActiveTab("achievement")}
          className={`pb-3 px-2 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === "achievement"
              ? "border-forest dark:border-sand text-forest dark:text-sand"
              : "border-transparent text-text-secondary dark:text-gray-400 hover:text-text-primary"
          }`}
        >
          <Award className="w-4 h-4 inline mr-2" />{" "}
          {t("adminGuidelines", "tabAchievement", language)}
        </button>
        <button
          onClick={() => setActiveTab("rule")}
          className={`pb-3 px-2 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === "rule"
              ? "border-forest dark:border-sand text-forest dark:text-sand"
              : "border-transparent text-text-secondary dark:text-gray-400 hover:text-text-primary"
          }`}
        >
          <AlertTriangle className="w-4 h-4 inline mr-2" />{" "}
          {t("adminGuidelines", "tabRule", language)}
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-secondary dark:text-gray-400">
          {t("common", "loading", language)}
        </div>
      ) : filteredData.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700">
          <p className="text-text-secondary dark:text-gray-400">
            {t("adminGuidelines", "noData", language)}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredData.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden hover:shadow-soft transition-all"
            >
              {activeTab === "achievement" && (
                <div className="relative h-40 bg-admin-bg dark:bg-gray-700 overflow-hidden">
                  <img
                    src={
                      item.image_url
                        ? getFullImageUrl(item.image_url)
                        : DEFAULT_ACHIEVEMENT_IMAGE
                    }
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  {item.source_link && (
                    <a
                      href={item.source_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute top-2 right-2 w-8 h-8 bg-white/90 dark:bg-gray-800/90 backdrop-blur rounded-full flex items-center justify-center text-forest dark:text-sand hover:scale-110 transition-transform shadow-soft"
                      title="Open source link"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}

              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      activeTab === "achievement"
                        ? "bg-sand/10 dark:bg-sand/20 text-sand"
                        : "bg-status-warning/10 dark:bg-status-warning/20 text-status-warning"
                    }`}
                  >
                    {getIconComponent(item.icon)}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleOpenModal(item)}
                      className="p-1.5 rounded hover:bg-admin-hover dark:hover:bg-gray-700 text-text-secondary"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded hover:bg-status-danger/10 dark:hover:bg-status-danger/20 text-text-secondary hover:text-status-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="font-heading font-bold text-text-primary dark:text-gray-100 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-text-secondary dark:text-gray-400 mb-3 line-clamp-3">
                  {item.description}
                </p>

                {item.source_link && (
                  <a
                    href={item.source_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest dark:text-sand hover:underline mb-3"
                  >
                    <LinkIcon className="w-3 h-3" />{" "}
                    {t("adminGuidelines", "viewSource", language)}
                  </a>
                )}

                <div className="flex items-center gap-2 text-xs text-text-secondary dark:text-gray-500 pt-3 border-t border-admin-border dark:border-gray-700">
                  {item.destination_id ? (
                    <>
                      <MapPin className="w-3 h-3" /> ID: {item.destination_id}
                    </>
                  ) : (
                    <>
                      <Globe className="w-3 h-3" />{" "}
                      {t("adminGuidelines", "globalScope", language)}
                    </>
                  )}
                  <span className="ml-auto">#{item.order_index}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingItem
            ? t("adminGuidelines", "editModal", language)
            : t("adminGuidelines", "addModal", language)
        }
        onConfirm={handleSubmit}
        confirmText={
          isSubmitting
            ? t("adminGuidelines", "saving", language)
            : t("common", "save", language)
        }
        loading={isSubmitting}
        size="lg"
      >
        <form id="guideline-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
              {t("adminGuidelines", "titleLabel", language)} *
            </label>
            <input
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
              {t("adminGuidelines", "descLabel", language)} *
            </label>
            <textarea
              required
              rows="3"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 resize-none"
            />
          </div>

          {activeTab === "achievement" && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminGuidelines", "imageLabel", language)}
              </label>
              <div className="relative border-2 border-dashed border-admin-border dark:border-gray-600 rounded-xl p-4 text-center hover:border-forest/40 dark:hover:border-sand/40 transition-all group cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-h-40 rounded-lg mx-auto shadow-soft"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setImagePreview("");
                        setFormData({ ...formData, image: null });
                      }}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-status-danger text-white rounded-full flex items-center justify-center hover:bg-status-danger/90"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="w-12 h-12 bg-forest/5 dark:bg-forest/20 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-5 h-5 text-forest dark:text-sand" />
                    </div>
                    <p className="text-sm font-medium text-text-primary dark:text-gray-100">
                      {t("adminGuidelines", "uploadImageClick", language)}
                    </p>
                    <p className="text-xs text-text-secondary dark:text-gray-400 mt-1">
                      {t("adminGuidelines", "uploadImageHint", language)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "achievement" && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                <LinkIcon className="w-3 h-3 inline mr-1" />{" "}
                {t("adminGuidelines", "sourceLinkLabel", language)}
              </label>
              <input
                type="url"
                value={formData.source_link}
                onChange={(e) =>
                  setFormData({ ...formData, source_link: e.target.value })
                }
                placeholder="https://muri.org/rekor/..."
                className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 font-mono"
              />
              <p className="text-[10px] text-text-secondary dark:text-gray-500 mt-1">
                {t("adminGuidelines", "sourceLinkHint", language)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminGuidelines", "iconLabel", language)}
              </label>
              <select
                value={formData.icon}
                onChange={(e) =>
                  setFormData({ ...formData, icon: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100"
              >
                <option value="Award">🏆 Award</option>
                <option value="Shield">🛡️ Shield</option>
                <option value="CheckCircle">✅ Check</option>
                <option value="AlertTriangle">⚠️ Warning</option>
                <option value="Globe">🌍 Globe</option>
                <option value="MapPin">📍 Pin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminGuidelines", "orderLabel", language)}
              </label>
              <input
                type="number"
                value={formData.order_index}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    order_index: parseInt(e.target.value) || 0,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
              {t("adminGuidelines", "scopeLabel", language)}
            </label>
            <input
              type="number"
              value={formData.destination_id}
              onChange={(e) =>
                setFormData({ ...formData, destination_id: e.target.value })
              }
              placeholder={t("adminGuidelines", "scopePlaceholder", language)}
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100"
            />
          </div>

          {/* ✅ BARU: Toggle Status Aktif */}
          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) =>
                setFormData({ ...formData, is_active: e.target.checked })
              }
              className="w-4 h-4 text-forest border-admin-border dark:border-gray-600 rounded focus:ring-forest/20 dark:bg-gray-700"
            />
            <label
              htmlFor="is_active"
              className="text-sm font-medium text-text-primary dark:text-gray-100 cursor-pointer"
            >
              {t("adminGuidelines", "activeStatus", language)}
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminGuidelines;
