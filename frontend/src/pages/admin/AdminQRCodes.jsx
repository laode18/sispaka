import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Plus,
  Trash2,
  Download,
  ToggleLeft,
  ToggleRight,
  QrCode,
  MapPin,
  DoorOpen,
  LogOut,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminQRCodes = () => {
  const { language } = useAppSettings();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedQR, setSelectedQR] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    destination_id: "",
    qr_code_string: "",
    location_type: "inside",
  });

  const [copiedId, setCopiedId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getQRCodes();
      setData(res.data || []);
    } catch (error) {
      toast.error(t("adminQRCodes", "loadFail", language));
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [language]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchSearch = item.qr_code_string
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchType =
        typeFilter === "all" || item.location_type === typeFilter;
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? item.is_active : !item.is_active);
      return matchSearch && matchType && matchStatus;
    });
  }, [data, searchTerm, typeFilter, statusFilter]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleGenerate = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const payload = {
      destination_id: formData.destination_id
        ? parseInt(formData.destination_id)
        : null,
      qr_code_string: formData.qr_code_string.trim() || undefined,
      location_type: formData.location_type,
    };
    try {
      await adminAPI.createQRCode(payload);
      toast.success(t("adminQRCodes", "createOk", language));
      setIsGenerateModalOpen(false);
      setFormData({
        destination_id: "",
        qr_code_string: "",
        location_type: "inside",
      });
      fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
          t("adminQRCodes", "createFail", language),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (qr) => {
    try {
      await adminAPI.toggleQRStatus(qr.id);
      toast.success(
        qr.is_active
          ? t("adminQRCodes", "toggledOff", language)
          : t("adminQRCodes", "toggledOn", language),
      );
      fetchData();
    } catch (error) {
      toast.error(t("adminQRCodes", "toggleFail", language));
    }
  };

  const handleDelete = async () => {
    setIsSubmitting(true);
    try {
      await adminAPI.deleteQRCode(selectedQR.id);
      toast.success(t("adminQRCodes", "deleteOk", language));
      setIsDeleteModalOpen(false);
      setSelectedQR(null);
      fetchData();
    } catch (error) {
      toast.error(t("adminQRCodes", "deleteFail", language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = async (qr) => {
    try {
      const res = await adminAPI.downloadQRCode(qr.id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${qr.qr_code_string}.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(t("adminQRCodes", "downloadOk", language));
    } catch (error) {
      toast.error(t("adminQRCodes", "downloadFailFallback", language));
      const canvas = document.getElementById(`qr-fallback-${qr.id}`);
      if (canvas) {
        const url = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = url;
        link.download = `${qr.qr_code_string}.png`;
        link.click();
      }
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(t("adminQRCodes", "copied", language));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateStr) => {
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

  const getLocationConfig = (type) => {
    const configs = {
      entrance: {
        label: t("adminQRCodes", "entrance", language),
        icon: DoorOpen,
        color:
          "bg-status-success/10 text-status-success border-status-success/20 dark:bg-status-success/20 dark:text-status-success dark:border-status-success/30",
      },
      inside: {
        label: t("adminQRCodes", "inside", language),
        icon: MapPin,
        color:
          "bg-status-info/10 text-status-info border-status-info/20 dark:bg-status-info/20 dark:text-status-info dark:border-status-info/30",
      },
      exit: {
        label: t("adminQRCodes", "exit", language),
        icon: LogOut,
        color:
          "bg-status-warning/10 text-status-warning border-status-warning/20 dark:bg-status-warning/20 dark:text-status-warning dark:border-status-warning/30",
      },
    };
    return configs[type] || configs.inside;
  };

  return (
    <div>
      <PageHeader
        title={t("adminQRCodes", "title", language)}
        description={t("adminQRCodes", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupMaster", language) },
          { label: t("adminQRCodes", "title", language) },
        ]}
        action={
          <button
            onClick={() => setIsGenerateModalOpen(true)}
            className="inline-flex items-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors shadow-soft duration-300"
          >
            <Plus className="w-4 h-4" />{" "}
            {t("adminQRCodes", "generateBtn", language)}
          </button>
        }
      />

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors duration-300">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
          <input
            type="text"
            placeholder={t("adminQRCodes", "searchPlaceholder", language)}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 placeholder:text-text-secondary/60 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-44 pl-10 pr-8 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand appearance-none cursor-pointer transition-all duration-300"
            >
              <option value="all">
                {t("adminQRCodes", "allTypes", language)}
              </option>
              <option value="entrance">
                {t("adminQRCodes", "entrance", language)}
              </option>
              <option value="inside">
                {t("adminQRCodes", "inside", language)}
              </option>
              <option value="exit">
                {t("adminQRCodes", "exit", language)}
              </option>
            </select>
          </div>

          <div className="relative flex-1 sm:flex-none">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-36 px-3 py-2 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand appearance-none cursor-pointer transition-all duration-300"
            >
              <option value="all">
                {t("adminQRCodes", "allStatus", language)}
              </option>
              <option value="active">
                {t("adminQRCodes", "active", language)}
              </option>
              <option value="inactive">
                {t("adminQRCodes", "inactive", language)}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-16 text-center">
            <Loader2 className="w-6 h-6 text-forest dark:text-sand animate-spin mx-auto mb-2 transition-colors duration-300" />
            <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {t("adminQRCodes", "loadingDb", language)}
            </p>
          </div>
        ) : paginatedData.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 border-dashed transition-colors duration-300">
            <div className="w-12 h-12 bg-admin-bg dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors duration-300">
              <QrCode className="w-5 h-5 text-text-secondary dark:text-gray-400 transition-colors duration-300" />
            </div>
            <p className="text-sm font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
              {data.length === 0
                ? t("adminQRCodes", "noQRTitle", language)
                : t("adminQRCodes", "noMatchTitle", language)}
            </p>
            <p className="text-xs text-text-secondary dark:text-gray-400 mt-1 transition-colors duration-300">
              {data.length === 0
                ? t("adminQRCodes", "noQRHint", language)
                : t("adminQRCodes", "noMatchHint", language)}
            </p>
          </div>
        ) : (
          <AnimatePresence>
            {paginatedData.map((qr) => {
              const typeInfo = getLocationConfig(qr.location_type);
              const TypeIcon = typeInfo.icon;
              return (
                <motion.div
                  key={qr.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-5 hover:shadow-card transition-all duration-300 group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors duration-300 ${typeInfo.color}`}
                    >
                      <TypeIcon className="w-3 h-3" />
                      {typeInfo.label}
                    </span>
                    <StatusBadge
                      status={
                        qr.is_active
                          ? t("adminQRCodes", "active", language)
                          : t("adminQRCodes", "inactive", language)
                      }
                      variant={qr.is_active ? "success" : "default"}
                    />
                  </div>

                  <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-4 mb-4 flex items-center justify-center border border-admin-border dark:border-gray-600 transition-colors duration-300">
                    <QRCodeCanvas
                      id={`qr-fallback-${qr.id}`}
                      value={qr.qr_code_string}
                      size={140}
                      level="H"
                      includeMargin={false}
                      bgColor="#F6F7F4"
                      fgColor="#183D32"
                    />
                  </div>

                  <div className="mb-4">
                    <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                      {t("adminQRCodes", "qrCodeLabel", language)}
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs font-mono font-semibold text-text-primary dark:text-gray-100 bg-admin-bg dark:bg-gray-700 px-2.5 py-1.5 rounded-md border border-admin-border dark:border-gray-600 truncate transition-colors duration-300">
                        {qr.qr_code_string}
                      </code>
                      <button
                        onClick={() =>
                          copyToClipboard(qr.qr_code_string, qr.id)
                        }
                        className="p-1.5 rounded-md hover:bg-admin-hover dark:hover:bg-gray-700 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-300"
                        title={t("adminQRCodes", "copyTooltip", language)}
                      >
                        {copiedId === qr.id ? (
                          <Check className="w-3.5 h-3.5 text-status-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-text-secondary dark:text-gray-400 mb-4 pb-4 border-b border-admin-border dark:border-gray-700 transition-colors duration-300">
                    <span>
                      {qr.destination_id
                        ? `${t("adminQRCodes", "destPrefix", language)} ${qr.destination_id}`
                        : t("adminQRCodes", "general", language)}
                    </span>
                    <span>{formatDate(qr.created_at)}</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => {
                        setSelectedQR(qr);
                        setIsPreviewModalOpen(true);
                      }}
                      className="p-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-forest/5 dark:hover:bg-forest/20 text-text-secondary dark:text-gray-400 hover:text-forest dark:hover:text-sand transition-colors duration-300 flex items-center justify-center"
                      title={t("adminQRCodes", "preview", language)}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(qr)}
                      className="p-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-status-info/5 dark:hover:bg-status-info/20 text-text-secondary dark:text-gray-400 hover:text-status-info transition-colors duration-300 flex items-center justify-center"
                      title={t("adminQRCodes", "downloadPng", language)}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggle(qr)}
                      className={`p-2 rounded-lg transition-colors duration-300 flex items-center justify-center ${qr.is_active ? "bg-status-warning/5 dark:bg-status-warning/20 hover:bg-status-warning/10 text-status-warning" : "bg-status-success/5 dark:bg-status-success/20 hover:bg-status-success/10 text-status-success"}`}
                      title={
                        qr.is_active
                          ? t("adminQRCodes", "deactivate", language)
                          : t("adminQRCodes", "activate", language)
                      }
                    >
                      {qr.is_active ? (
                        <ToggleRight className="w-4 h-4" />
                      ) : (
                        <ToggleLeft className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedQR(qr);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-status-danger/5 dark:hover:bg-status-danger/20 text-text-secondary dark:text-gray-400 hover:text-status-danger transition-colors duration-300 flex items-center justify-center"
                      title={t("common", "delete", language)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-4 mt-6 bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 gap-3 transition-colors duration-300">
          <p className="text-xs text-text-secondary dark:text-gray-400 transition-colors duration-300">
            {t("adminQRCodes", "showing", language)}{" "}
            <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
              {(currentPage - 1) * itemsPerPage + 1}
            </span>{" "}
            {t("adminQRCodes", "of", language)}{" "}
            <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
              {Math.min(currentPage * itemsPerPage, filteredData.length)}
            </span>{" "}
            {t("adminQRCodes", "of", language)}{" "}
            <span className="font-medium text-text-primary dark:text-gray-100 transition-colors duration-300">
              {filteredData.length}
            </span>{" "}
            {t("adminQRCodes", "qrUnit", language)}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
            >
              <ChevronLeft className="w-4 h-4" />{" "}
              {t("common", "prev", language)}
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border dark:border-gray-600 text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300"
            >
              {t("common", "next", language)}{" "}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL: GENERATE QR BARU */}
      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title={t("adminQRCodes", "genModalTitle", language)}
        onConfirm={handleGenerate}
        confirmText={
          isSubmitting
            ? t("adminQRCodes", "processing", language)
            : t("adminQRCodes", "genBtnModal", language)
        }
        loading={isSubmitting}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form id="qr-form" onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("adminQRCodes", "locationType", language)}
              </label>
              <select
                value={formData.location_type}
                onChange={(e) =>
                  setFormData({ ...formData, location_type: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
              >
                <option value="entrance">
                  🚪 {t("adminQRCodes", "entrance", language)}
                </option>
                <option value="inside">
                  🗺️ {t("adminQRCodes", "inside", language)}
                </option>
                <option value="exit">
                  🚪 {t("adminQRCodes", "exit", language)}
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("adminQRCodes", "destOptional", language)}
              </label>
              <input
                type="number"
                min="1"
                value={formData.destination_id}
                onChange={(e) =>
                  setFormData({ ...formData, destination_id: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300"
                placeholder={t("adminQRCodes", "destPlaceholder", language)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1.5 transition-colors duration-300">
                {t("adminQRCodes", "customCodeOptional", language)}
              </label>
              <input
                type="text"
                value={formData.qr_code_string}
                onChange={(e) =>
                  setFormData({ ...formData, qr_code_string: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 focus:border-forest dark:focus:border-sand transition-all duration-300 font-mono"
                placeholder={t(
                  "adminQRCodes",
                  "customCodePlaceholder",
                  language,
                )}
              />
            </div>
          </form>

          <div className="flex flex-col items-center justify-center bg-admin-bg dark:bg-gray-700 rounded-xl border border-admin-border dark:border-gray-600 p-6 transition-colors duration-300">
            <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-4 transition-colors duration-300">
              {t("adminQRCodes", "livePreview", language)}
            </p>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-soft mb-4 transition-colors duration-300">
              <QRCodeCanvas
                value={
                  formData.qr_code_string ||
                  `${formData.location_type.toUpperCase()}-${formData.destination_id || "MAIN"}`
                }
                size={180}
                level="H"
                includeMargin={true}
                bgColor="#FFFFFF"
                fgColor="#183D32"
              />
            </div>
            <code className="text-xs font-mono text-text-secondary dark:text-gray-400 bg-white dark:bg-gray-800 px-3 py-1.5 rounded-md border border-admin-border dark:border-gray-600 transition-colors duration-300">
              {formData.qr_code_string ||
                `${formData.location_type.toUpperCase()}-${formData.destination_id || "MAIN"}`}
            </code>
          </div>
        </div>
      </Modal>

      {/* MODAL: PREVIEW QR */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title={t("adminQRCodes", "previewModalTitle", language)}
        size="sm"
      >
        {selectedQR && (
          <div className="text-center">
            <div className="bg-admin-bg dark:bg-gray-700 rounded-xl p-6 mb-4 inline-block transition-colors duration-300">
              <QRCodeCanvas
                value={selectedQR.qr_code_string}
                size={240}
                level="H"
                includeMargin={true}
                bgColor="#F6F7F4"
                fgColor="#183D32"
              />
            </div>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                  {t("adminQRCodes", "codeLabel", language)}
                </p>
                <code className="block text-xs font-mono bg-admin-bg dark:bg-gray-700 px-3 py-2 rounded-md border border-admin-border dark:border-gray-600 text-text-primary dark:text-gray-100 transition-colors duration-300">
                  {selectedQR.qr_code_string}
                </code>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                    {t("adminQRCodes", "typeLabel", language)}
                  </p>
                  <p className="text-sm text-text-primary dark:text-gray-100 transition-colors duration-300">
                    {getLocationConfig(selectedQR.location_type).label}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-text-secondary dark:text-gray-400 uppercase tracking-wider mb-1 transition-colors duration-300">
                    {t("adminQRCodes", "statusLabel", language)}
                  </p>
                  <StatusBadge
                    status={
                      selectedQR.is_active
                        ? t("adminQRCodes", "active", language)
                        : t("adminQRCodes", "inactive", language)
                    }
                    variant={selectedQR.is_active ? "success" : "default"}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={() => handleDownload(selectedQR)}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-forest dark:bg-sand text-white dark:text-forest-deep px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors duration-300"
            >
              <Download className="w-4 h-4" />{" "}
              {t("adminQRCodes", "downloadPng", language)}
            </button>
          </div>
        )}
      </Modal>

      {/* MODAL: KONFIRMASI HAPUS */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={t("adminQRCodes", "deleteModalTitle", language)}
        onConfirm={handleDelete}
        confirmText={
          isSubmitting
            ? t("adminQRCodes", "deleting", language)
            : t("adminQRCodes", "deleteConfirmBtn", language)
        }
        cancelText={t("common", "cancel", language)}
        variant="danger"
        loading={isSubmitting}
        size="sm"
      >
        <p className="text-sm text-text-secondary dark:text-gray-400 leading-relaxed transition-colors duration-300">
          {t("adminQRCodes", "deleteConfirmMsg", language)}{" "}
          <code className="px-1.5 py-0.5 bg-admin-bg dark:bg-gray-700 rounded font-mono text-text-primary dark:text-gray-100 transition-colors duration-300">
            {selectedQR?.qr_code_string}
          </code>{" "}
          {t("adminQRCodes", "deleteIrreversible", language)}
        </p>
      </Modal>
    </div>
  );
};

export default AdminQRCodes;
