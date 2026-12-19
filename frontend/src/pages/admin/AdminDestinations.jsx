import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Clock,
  Upload,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Ban,
  AlertTriangle,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import MapPicker from "../../components/admin/MapPicker";
import { adminAPI } from "../../services/api";
import { getFullImageUrl } from "../../utils/helpers";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminDestinations = () => {
  const { language } = useAppSettings();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [galleries, setGalleries] = useState([]);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    history_info: "",
    facilities: "",
    estimated_duration: "",
    status: "active",
    latitude: "",
    longitude: "",
    image: null,
  });
  const [imagePreview, setImagePreview] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getDestinations(true);
      setData(res.data || []);
    } catch (error) {
      toast.error(t("adminDestinations", "loadFail", language));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [language]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchStatus =
        statusFilter === "all" || item.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [data, searchTerm, statusFilter]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.description.trim())
      return toast.error(t("adminDestinations", "nameDescWarn", language));
    if (!formData.latitude || !formData.longitude)
      return toast.error(t("adminDestinations", "coordsWarn", language));

    setIsSubmitting(true);
    const payload = new FormData();
    payload.append("name", formData.name);
    payload.append("description", formData.description);
    payload.append("history_info", formData.history_info);
    payload.append("facilities", formData.facilities);
    if (formData.estimated_duration)
      payload.append(
        "estimated_duration",
        parseInt(formData.estimated_duration, 10),
      );
    payload.append("status", formData.status);

    const lat = formData.latitude ? parseFloat(formData.latitude) : null;
    const lng = formData.longitude ? parseFloat(formData.longitude) : null;
    if (lat !== null) payload.append("latitude", lat);
    if (lng !== null) payload.append("longitude", lng);
    if (formData.image) payload.append("image", formData.image);

    try {
      if (selectedDest) {
        await adminAPI.updateDestination(selectedDest.id, payload);
        toast.success(t("adminDestinations", "updateSuccess", language));
      } else {
        await adminAPI.createDestination(payload);
        toast.success(t("adminDestinations", "createSuccess", language));
      }
      setIsFormModalOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminDestinations", "saveFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSoftClose = async () => {
    if (!selectedDest) return;
    setIsSubmitting(true);
    try {
      await adminAPI.closeDestination(selectedDest.id);
      toast.success(t("adminDestinations", "deactivateSuccess", language));
      setIsCloseModalOpen(false);
      setSelectedDest(null);
      fetchData();
    } catch (error) {
      toast.error(t("adminDestinations", "deactivateFail", language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHardDelete = async () => {
    if (!selectedDest) return;
    setIsSubmitting(true);
    try {
      await adminAPI.deleteDestination(selectedDest.id);
      toast.success(t("adminDestinations", "deletePermSuccess", language));
      setIsDeleteModalOpen(false);
      setSelectedDest(null);
      fetchData();
    } catch (error) {
      toast.error(t("adminDestinations", "deletePermFail", language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = async (dest) => {
    setSelectedDest(dest);
    setFormData({
      name: dest.name,
      description: dest.description || "",
      history_info: dest.history_info || "",
      facilities: dest.facilities || "",
      estimated_duration: dest.estimated_duration || "",
      status: dest.status || "active",
      latitude: dest.latitude ? String(dest.latitude) : "",
      longitude: dest.longitude ? String(dest.longitude) : "",
      image: null,
    });
    setImagePreview(dest.image_url ? getFullImageUrl(dest.image_url) : "");

    try {
      const res = await adminAPI.getDestinationGalleries(dest.id);
      setGalleries(res.data || []);
    } catch (error) {
      setGalleries([]);
    }

    setIsFormModalOpen(true);
  };

  const openAddModal = () => {
    setSelectedDest(null);
    resetForm();
    setIsFormModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      history_info: "",
      facilities: "",
      estimated_duration: "",
      status: "active",
      latitude: "",
      longitude: "",
      image: null,
    });
    setImagePreview("");
    setGalleries([]);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length || !selectedDest) return;

    setIsUploadingGallery(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("image", file);
        await adminAPI.addDestinationGallery(selectedDest.id, formData);
      }
      toast.success(t("adminDestinations", "galleryUploadSuccess", language));
      const res = await adminAPI.getDestinationGalleries(selectedDest.id);
      setGalleries(res.data || []);
    } catch (error) {
      toast.error(t("adminDestinations", "galleryUploadFail", language));
    } finally {
      setIsUploadingGallery(false);
      e.target.value = "";
    }
  };

  const handleDeleteGallery = async (galleryId) => {
    if (
      !window.confirm(t("adminDestinations", "galleryDeleteConfirm", language))
    )
      return;
    try {
      await adminAPI.deleteDestinationGallery(galleryId);
      toast.success(t("adminDestinations", "galleryDeleteSuccess", language));
      const res = await adminAPI.getDestinationGalleries(selectedDest.id);
      setGalleries(res.data || []);
    } catch (error) {
      toast.error(t("adminDestinations", "galleryDeleteFail", language));
    }
  };

  const getStatusVariant = (status) => {
    if (status === "active") return "success";
    if (status === "maintenance") return "warning";
    return "danger";
  };

  const getStatusLabel = (status) => {
    if (status === "active")
      return t("adminDestinations", "statusActive", language);
    if (status === "maintenance")
      return t("adminDestinations", "statusMaintenance", language);
    return t("adminDestinations", "statusClosed", language);
  };

  const renderFacilityBadges = (facilitiesString) => {
    if (!facilitiesString || facilitiesString.trim() === "") {
      return (
        <span className="text-xs text-text-secondary dark:text-gray-400 italic">
          -
        </span>
      );
    }
    return facilitiesString.split(",").map((facility, index) => (
      <span
        key={index}
        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 text-text-secondary dark:text-gray-300"
      >
        {facility.trim()}
      </span>
    ));
  };

  return (
    <div>
      <PageHeader
        title={t("adminDestinations", "title", language)}
        description={t("adminDestinations", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMaster", language) },
          { label: t("adminDestinations", "title", language) },
        ]}
        action={
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft duration-300"
          >
            <Plus className="w-4 h-4" />{" "}
            {t("adminDestinations", "addBtn", language)}
          </button>
        }
      />

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors duration-300">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400" />
          <input
            type="text"
            placeholder={t("adminDestinations", "searchPlaceholder", language)}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
          />
        </div>
        <div className="relative flex-1 sm:flex-none">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-40 pl-10 pr-8 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand appearance-none cursor-pointer transition-all duration-300"
          >
            <option value="all">
              {t("adminDestinations", "allStatus", language)}
            </option>
            <option value="active">
              {t("adminDestinations", "statusActive", language)}
            </option>
            <option value="maintenance">
              {t("adminDestinations", "statusMaintenance", language)}
            </option>
            <option value="closed">
              {t("adminDestinations", "statusClosed", language)}
            </option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 overflow-hidden shadow-soft transition-colors duration-300">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-admin-border dark:border-gray-700 bg-admin-bg/50 dark:bg-gray-900/50">
                <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5">
                  {t("adminDestinations", "colDest", language)}
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5">
                  {t("adminDestinations", "colFacilities", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell">
                  {t("adminDestinations", "colDuration", language)}
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5">
                  {t("adminDestinations", "colStatus", language)}
                </th>
                <th className="text-right text-[11px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider px-6 py-3.5">
                  {t("adminDestinations", "colAction", language)}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin mx-auto mb-2" />
                    <p className="text-sm text-text-secondary dark:text-gray-400">
                      {t("common", "loading", language)}
                    </p>
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <div className="w-12 h-12 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                      <MapPin className="w-5 h-5 text-text-secondary dark:text-gray-400" />
                    </div>
                    <p className="text-sm font-medium text-text-primary dark:text-gray-100">
                      {t("adminDestinations", "noData", language)}
                    </p>
                  </td>
                </tr>
              ) : (
                <AnimatePresence>
                  {paginatedData.map((dest) => (
                    <motion.tr
                      key={dest.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b border-admin-border dark:border-gray-700 last:border-0 hover:bg-admin-hover/50 dark:hover:bg-gray-700/50 transition-colors duration-300"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-admin-bg dark:bg-gray-700 flex-shrink-0 border border-admin-border dark:border-gray-600">
                            <img
                              src={
                                dest.image_url
                                  ? getFullImageUrl(dest.image_url)
                                  : "https://via.placeholder.com/40"
                              }
                              alt={dest.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src =
                                  "https://via.placeholder.com/40?text=No+Img";
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary dark:text-gray-100 truncate">
                              {dest.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {renderFacilityBadges(dest.facilities)}
                        </div>
                      </td>
                      <td className="px-6 py-4 hidden sm:table-cell text-center">
                        <div className="inline-flex items-center gap-1.5 text-sm text-text-secondary dark:text-gray-400">
                          <Clock className="w-3.5 h-3.5" />{" "}
                          {dest.estimated_duration}{" "}
                          {t("common", "minutes", language)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge
                          status={getStatusLabel(dest.status)}
                          variant={getStatusVariant(dest.status)}
                        />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(dest)}
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand hover:bg-forest/5 dark:hover:bg-forest/20 transition-colors duration-300"
                            title={t(
                              "adminDestinations",
                              "editTooltip",
                              language,
                            )}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDest(dest);
                              setIsCloseModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-status-warning hover:bg-status-warning/5 dark:hover:bg-status-warning/20 transition-colors duration-300"
                            title={
                              dest.status === "closed"
                                ? t(
                                    "adminDestinations",
                                    "reopenDestTitle",
                                    language,
                                  )
                                : t(
                                    "adminDestinations",
                                    "closeDestTitle",
                                    language,
                                  )
                            }
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDest(dest);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-text-secondary dark:text-gray-400 hover:text-status-danger hover:bg-status-danger/5 dark:hover:bg-status-danger/20 transition-colors duration-300"
                            title={t(
                              "adminDestinations",
                              "hardDeleteTitle",
                              language,
                            )}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-admin-border dark:border-gray-700 bg-white dark:bg-gray-800 gap-3 transition-colors duration-300">
            <p className="text-xs text-text-secondary dark:text-gray-400">
              {t("adminDestinations", "showing", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100">
                {(currentPage - 1) * itemsPerPage + 1}
              </span>{" "}
              {t("adminDestinations", "of", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100">
                {Math.min(currentPage * itemsPerPage, filteredData.length)}
              </span>{" "}
              {t("adminDestinations", "of", language)}{" "}
              <span className="font-medium text-text-primary dark:text-gray-100">
                {filteredData.length}
              </span>{" "}
              {t("adminDestinations", "dataUnit", language)}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
              >
                <ChevronLeft className="w-4 h-4" />{" "}
                {t("adminDestinations", "prev", language)}
              </button>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
              >
                {t("adminDestinations", "next", language)}{" "}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: FORM TAMBAH/EDIT */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={
          selectedDest
            ? t("adminDestinations", "editModal", language)
            : t("adminDestinations", "addModal", language)
        }
        formId="dest-form"
        confirmText={
          isSubmitting
            ? t("adminDestinations", "saving", language)
            : selectedDest
              ? t("adminDestinations", "saveChanges", language)
              : t("adminDestinations", "addSubmit", language)
        }
        loading={isSubmitting}
        size="lg"
      >
        <form id="dest-form" onSubmit={handleFormSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "nameLabel", language)}
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                placeholder={t(
                  "adminDestinations",
                  "namePlaceholder",
                  language,
                )}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "descLabel", language)}
              </label>
              <textarea
                rows="3"
                required
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300 resize-none"
                placeholder={t(
                  "adminDestinations",
                  "descPlaceholder",
                  language,
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "durationLabel", language)}
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.estimated_duration}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    estimated_duration: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                placeholder="45"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "statusLabel", language)}
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              >
                <option value="active">
                  {t("adminDestinations", "statusActive", language)}
                </option>
                <option value="maintenance">
                  {t("adminDestinations", "statusMaintFull", language)}
                </option>
                <option value="closed">
                  {t("adminDestinations", "statusClosedFull", language)}
                </option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "historyLabel", language)}
              </label>
              <textarea
                rows="3"
                value={formData.history_info}
                onChange={(e) =>
                  setFormData({ ...formData, history_info: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300 resize-none"
                placeholder={t(
                  "adminDestinations",
                  "historyPlaceholder",
                  language,
                )}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "facilitiesLabel", language)}
              </label>
              <input
                type="text"
                value={formData.facilities}
                onChange={(e) =>
                  setFormData({ ...formData, facilities: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                placeholder={t(
                  "adminDestinations",
                  "facilitiesPlaceholder",
                  language,
                )}
              />
              <p className="text-[10px] text-text-secondary dark:text-gray-400 mt-1">
                💡 {t("adminDestinations", "facilitiesHint", language)}
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-2">
                {t("adminDestinations", "mapLabel", language)}
              </label>
              <MapPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                onChange={(lat, lng) =>
                  setFormData({ ...formData, latitude: lat, longitude: lng })
                }
                height="280px"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t("adminDestinations", "photoLabel", language)}
              </label>
              <div className="relative border-2 border-dashed border-admin-border dark:border-gray-600 rounded-xl p-6 text-center hover:border-forest/40 dark:hover:border-sand/40 hover:bg-admin-bg/50 dark:hover:bg-gray-700/50 transition-all group cursor-pointer duration-300">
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
                      className="absolute -top-2 -right-2 w-6 h-6 bg-status-danger text-white rounded-full flex items-center justify-center hover:bg-status-danger/90 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="w-12 h-12 bg-forest/5 dark:bg-forest/20 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-forest/10 dark:group-hover:bg-forest/30 transition-colors duration-300">
                      <Upload className="w-5 h-5 text-forest dark:text-sand transition-colors duration-300" />
                    </div>
                    <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
                      {t("adminDestinations", "uploadClick", language)}
                    </p>
                    <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
                      {t("adminDestinations", "uploadHint", language)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* SECTION BARU: Galeri Destinasi (Hanya muncul saat Edit) */}
            {selectedDest && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  {t("adminDestinations", "galleryLabel", language)}
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 mb-3">
                  {galleries.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square rounded-lg overflow-hidden border border-admin-border dark:border-gray-600 group"
                    >
                      <img
                        src={getFullImageUrl(img.image_url)}
                        alt="Gallery"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteGallery(img.id)}
                        className="absolute top-1 right-1 w-6 h-6 bg-status-danger text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <label className="aspect-square rounded-lg border-2 border-dashed border-admin-border dark:border-gray-600 flex flex-col items-center justify-center cursor-pointer hover:border-forest dark:hover:border-sand hover:bg-admin-bg/50 dark:hover:bg-gray-700/50 transition-all">
                    {isUploadingGallery ? (
                      <Loader2 className="w-6 h-6 text-text-secondary animate-spin mb-1" />
                    ) : (
                      <Upload className="w-6 h-6 text-text-secondary dark:text-gray-400 mb-1" />
                    )}
                    <span className="text-[10px] text-text-secondary dark:text-gray-400">
                      {isUploadingGallery
                        ? t("adminDestinations", "uploading", language)
                        : t("adminDestinations", "add", language)}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleGalleryUpload}
                      className="hidden"
                      disabled={isUploadingGallery}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* MODAL 2: SOFT DELETE */}
      <Modal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        title={
          selectedDest?.status === "closed"
            ? t("adminDestinations", "reopenDestTitle", language)
            : t("adminDestinations", "closeDestTitle", language)
        }
        onConfirm={handleSoftClose}
        confirmText={
          isSubmitting
            ? t("adminDestinations", "processing", language)
            : selectedDest?.status === "closed"
              ? t("adminDestinations", "yesReopen", language)
              : t("adminDestinations", "yesClose", language)
        }
        cancelText={t("common", "cancel", language)}
        variant={selectedDest?.status === "closed" ? "default" : "warning"}
        loading={isSubmitting}
        size="sm"
      >
        <p className="text-sm text-text-secondary dark:text-gray-400 leading-relaxed">
          {selectedDest?.status === "closed"
            ? t("adminDestinations", "reopenDestDesc", language)
            : t("adminDestinations", "closeDestDesc", language)}
        </p>
      </Modal>

      {/* MODAL 3: HARD DELETE */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={t("adminDestinations", "hardDeleteTitle", language)}
        onConfirm={handleHardDelete}
        confirmText={
          isSubmitting
            ? t("adminDestinations", "processing", language)
            : t("adminDestinations", "yesHardDelete", language)
        }
        cancelText={t("common", "cancel", language)}
        variant="danger"
        loading={isSubmitting}
        size="sm"
      >
        <div className="flex items-start gap-3 mb-2">
          <AlertTriangle className="w-5 h-5 text-status-danger flex-shrink-0 mt-0.5" />
          <p className="text-sm text-text-secondary dark:text-gray-400 leading-relaxed">
            {t("adminDestinations", "hardDeleteDesc", language)}
          </p>
        </div>
        <p className="text-xs text-text-secondary dark:text-gray-500 mt-2">
          {t("adminDestinations", "hardDeleteHint", language)}
        </p>
      </Modal>
    </div>
  );
};

export default AdminDestinations;
