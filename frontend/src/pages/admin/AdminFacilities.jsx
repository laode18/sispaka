import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Toilet,
  Car,
  Heart,
  Coffee,
  Loader2,
  AlertTriangle,
  MapPin,
} from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import MapPicker from "../../components/admin/MapPicker";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminFacilities = () => {
  const { language } = useAppSettings();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editId, setEditId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    type: "toilet",
    location_description: "",
    condition_notes: "",
    latitude: "",
    longitude: "",
    status: "active",
  });

  const fetchFacilities = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getFacilities();
      setFacilities(res.data);
    } catch (error) {
      toast.error(t("adminFacilities", "loadFail", language));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities();
  }, [language]);

  const resetForm = () => {
    setFormData({
      name: "",
      type: "toilet",
      location_description: "",
      condition_notes: "",
      latitude: "",
      longitude: "",
      status: "active",
    });
    setEditId(null);
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setFormData({
      name: item.name,
      type: item.type,
      location_description: item.location_description || "",
      condition_notes: item.condition_notes || "",
      latitude: item.latitude,
      longitude: item.longitude,
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim())
      return toast.error(t("adminFacilities", "nameCoordsWarn", language));
    if (!formData.latitude || !formData.longitude)
      return toast.error(t("adminFacilities", "nameCoordsWarn", language));

    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
      };
      if (editId) {
        await adminAPI.updateFacility(editId, payload);
        toast.success(t("adminFacilities", "updateOk", language));
      } else {
        await adminAPI.createFacility(payload);
        toast.success(t("adminFacilities", "createOk", language));
      }
      setIsModalOpen(false);
      resetForm();
      fetchFacilities();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminFacilities", "saveFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("adminFacilities", "deleteConfirm", language)))
      return;
    try {
      await adminAPI.deleteFacility(id);
      toast.success(t("adminFacilities", "deleteOk", language));
      fetchFacilities();
    } catch (error) {
      toast.error(t("adminFacilities", "deleteFail", language));
    }
  };

  const filtered = facilities.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const FACILITY_ICONS = {
    toilet: {
      icon: Toilet,
      label: t("adminFacilities", "toilet", language),
      color: "text-status-info",
    },
    parking: {
      icon: Car,
      label: t("adminFacilities", "parking", language),
      color: "text-forest dark:text-sand",
    },
    health: {
      icon: Heart,
      label: t("adminFacilities", "health", language),
      color: "text-status-danger",
    },
    food: {
      icon: Coffee,
      label: t("adminFacilities", "food", language),
      color: "text-sand",
    },
    prayer: {
      icon: MapPin,
      label: t("adminFacilities", "prayer", language),
      color: "text-sage",
    },
    other: {
      icon: AlertTriangle,
      label: t("adminFacilities", "other", language),
      color: "text-text-secondary dark:text-gray-400",
    },
  };

  return (
    <div>
      <PageHeader
        title={t("adminFacilities", "title", language)}
        description={t("adminFacilities", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMaster", language) },
          { label: t("adminFacilities", "title", language) },
        ]}
        action={
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft duration-300"
          >
            <Plus className="w-4 h-4" />{" "}
            {t("adminFacilities", "addBtn", language)}
          </button>
        }
      />

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden transition-colors duration-300">
        <div className="p-4 border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
            <input
              type="text"
              placeholder={t("adminFacilities", "searchPlaceholder", language)}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin transition-colors duration-300" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("adminFacilities", "noData", language)}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50 transition-colors duration-300">
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminFacilities", "colName", language)}
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminFacilities", "colType", language)}
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden md:table-cell transition-colors duration-300">
                    {t("adminFacilities", "colLocation", language)}
                  </th>
                  <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminFacilities", "colStatus", language)}
                  </th>
                  <th className="text-right text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 transition-colors duration-300">
                    {t("adminFacilities", "colAction", language)}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => {
                  const cfg = FACILITY_ICONS[f.type] || FACILITY_ICONS.other;
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={f.id}
                      className="border-b border-admin-border dark:border-gray-700 last:border-0 hover:bg-admin-hover/50 dark:hover:bg-gray-700/50 transition-colors duration-300"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-admin-bg dark:bg-gray-700 flex items-center justify-center transition-colors duration-300">
                            <Icon className={`w-4 h-4 ${cfg.color}`} />
                          </div>
                          <span className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                            {f.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        {cfg.label}
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
                        {f.location_description || "-"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge
                          status={
                            f.status === "active"
                              ? t("adminFacilities", "statusActive", language)
                              : f.status === "maintenance"
                                ? t(
                                    "adminFacilities",
                                    "statusMaintenance",
                                    language,
                                  )
                                : t("adminFacilities", "statusClosed", language)
                          }
                          variant={
                            f.status === "active"
                              ? "success"
                              : f.status === "maintenance"
                                ? "warning"
                                : "danger"
                          }
                        />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleEdit(f)}
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand hover:bg-forest/5 dark:hover:bg-forest/20 transition-colors duration-300"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(f.id)}
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-status-danger hover:bg-status-danger/5 dark:hover:bg-status-danger/20 transition-colors duration-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editId
            ? t("adminFacilities", "editModal", language)
            : t("adminFacilities", "addModal", language)
        }
        onConfirm={handleSubmit}
        confirmText={
          isSubmitting
            ? t("adminFacilities", "saving", language)
            : t("common", "save", language)
        }
        loading={isSubmitting}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminFacilities", "nameLabel", language)}
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              placeholder={t("adminFacilities", "namePlaceholder", language)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("adminFacilities", "typeLabel", language)}
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              >
                {Object.entries(FACILITY_ICONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("adminFacilities", "statusLabel", language)}
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              >
                <option value="active">
                  {t("adminFacilities", "statusActive", language)}
                </option>
                <option value="maintenance">
                  {t("adminFacilities", "statusMaintenance", language)}
                </option>
                <option value="closed">
                  {t("adminFacilities", "statusClosed", language)}
                </option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminFacilities", "locDescLabel", language)}
            </label>
            <input
              type="text"
              value={formData.location_description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  location_description: e.target.value,
                })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              placeholder={t("adminFacilities", "locDescPlaceholder", language)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
              {t("adminFacilities", "conditionNotesLabel", language) ||
                "Catatan Kondisi"}
            </label>
            <textarea
              rows="2"
              value={formData.condition_notes}
              onChange={(e) =>
                setFormData({ ...formData, condition_notes: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300 resize-none"
              placeholder={
                t("adminFacilities", "conditionNotesPlaceholder", language) ||
                "Contoh: Perlu perbaikan atap, cat luntur, dll."
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-2 transition-colors duration-300">
              {t("adminFacilities", "coordsLabel", language)}
            </label>
            <MapPicker
              latitude={formData.latitude}
              longitude={formData.longitude}
              onChange={(lat, lng) =>
                setFormData({ ...formData, latitude: lat, longitude: lng })
              }
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminFacilities;
