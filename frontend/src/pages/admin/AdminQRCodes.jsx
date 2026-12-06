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
  AlertTriangle,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import { adminAPI } from "../../services/api";

const LOCATION_CONFIG = {
  entrance: {
    label: "Pintu Masuk",
    icon: DoorOpen,
    color: "bg-status-success/10 text-status-success border-status-success/20",
  },
  inside: {
    label: "Dalam Kawasan",
    icon: MapPin,
    color: "bg-status-info/10 text-status-info border-status-info/20",
  },
  exit: {
    label: "Pintu Keluar",
    icon: LogOut,
    color: "bg-status-warning/10 text-status-warning border-status-warning/20",
  },
};

const AdminQRCodes = () => {
  // --- STATE ---
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modal States
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedQR, setSelectedQR] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Generate Form State
  const [formData, setFormData] = useState({
    destination_id: "",
    qr_code_string: "",
    location_type: "inside",
  });

  const [copiedId, setCopiedId] = useState(null);

  // --- DATA FETCHING (MURNI DARI DATABASE) ---
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getQRCodes();
      // ✅ PERBAIKAN: Gunakan data real. Jika kosong, tetap array kosong (bukan mock)
      setData(res.data || []);
    } catch (error) {
      toast.error("Gagal memuat data QR Code dari server.");
      setData([]); // ✅ Pastikan tetap kosong saat error, jangan pakai mock
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- FILTERING & PAGINATION ---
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

  // --- HANDLERS ---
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
      toast.success("QR Code berhasil di-generate!");
      setIsGenerateModalOpen(false);
      setFormData({
        destination_id: "",
        qr_code_string: "",
        location_type: "inside",
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal membuat QR Code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (qr) => {
    try {
      await adminAPI.toggleQRStatus(qr.id);
      toast.success(
        `QR Code ${qr.is_active ? "dinonaktifkan" : "diaktifkan"}.`,
      );
      fetchData();
    } catch (error) {
      toast.error("Gagal mengubah status.");
    }
  };

  const handleDelete = async () => {
    setIsSubmitting(true);
    try {
      await adminAPI.deleteQRCode(selectedQR.id);
      toast.success("QR Code berhasil dihapus.");
      setIsDeleteModalOpen(false);
      setSelectedQR(null);
      fetchData();
    } catch (error) {
      toast.error("Gagal menghapus QR Code.");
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
      toast.success("QR Code berhasil diunduh.");
    } catch (error) {
      toast.error("Gagal mengunduh dari server. Menggunakan fallback...");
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
    toast.success("Kode disalin ke clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // --- RENDER ---
  return (
    <div>
      <PageHeader
        title="Manajemen QR Code"
        description="Generate, kelola, dan cetak QR Code untuk check-in dan tracking."
        breadcrumb={[{ label: "Master Data" }, { label: "QR Code" }]}
        action={
          <button
            onClick={() => setIsGenerateModalOpen(true)}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft"
          >
            <Plus className="w-4 h-4" /> Generate QR Baru
          </button>
        }
      />

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-admin-border p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="text"
            placeholder="Cari kode QR..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-44 pl-10 pr-8 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest appearance-none cursor-pointer"
            >
              <option value="all">Semua Jenis</option>
              <option value="entrance">Pintu Masuk</option>
              <option value="inside">Dalam Kawasan</option>
              <option value="exit">Pintu Keluar</option>
            </select>
          </div>

          <div className="relative flex-1 sm:flex-none">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-36 px-3 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest appearance-none cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-16 text-center">
            <Loader2 className="w-6 h-6 text-forest animate-spin mx-auto mb-2" />
            <p className="text-sm text-text-secondary">
              Memuat data dari database...
            </p>
          </div>
        ) : paginatedData.length === 0 ? (
          <div className="col-span-full py-16 text-center bg-white rounded-xl border border-admin-border border-dashed">
            <div className="w-12 h-12 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-5 h-5 text-text-secondary" />
            </div>
            <p className="text-sm font-medium text-text-primary">
              {data.length === 0
                ? "Belum ada QR Code di database"
                : "Tidak ada QR Code yang cocok"}
            </p>
            <p className="text-xs text-text-secondary mt-1">
              {data.length === 0
                ? "Silakan generate QR Code baru untuk memulai."
                : "Coba ubah filter atau kata kunci pencarian."}
            </p>
          </div>
        ) : (
          <AnimatePresence>
            {paginatedData.map((qr) => {
              const typeInfo =
                LOCATION_CONFIG[qr.location_type] || LOCATION_CONFIG.inside;
              const TypeIcon = typeInfo.icon;
              return (
                <motion.div
                  key={qr.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-xl border border-admin-border p-5 hover:shadow-card transition-shadow group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${typeInfo.color}`}
                    >
                      <TypeIcon className="w-3 h-3" />
                      {typeInfo.label}
                    </span>
                    <StatusBadge
                      status={qr.is_active ? "Aktif" : "Nonaktif"}
                      variant={qr.is_active ? "success" : "default"}
                    />
                  </div>

                  <div className="bg-admin-bg rounded-lg p-4 mb-4 flex items-center justify-center border border-admin-border">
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
                    <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Kode QR
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs font-mono font-semibold text-text-primary bg-admin-bg px-2.5 py-1.5 rounded-md border border-admin-border truncate">
                        {qr.qr_code_string}
                      </code>
                      <button
                        onClick={() =>
                          copyToClipboard(qr.qr_code_string, qr.id)
                        }
                        className="p-1.5 rounded-md hover:bg-admin-hover text-text-secondary hover:text-forest transition-colors"
                        title="Salin kode"
                      >
                        {copiedId === qr.id ? (
                          <Check className="w-3.5 h-3.5 text-status-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-text-secondary mb-4 pb-4 border-b border-admin-border">
                    <span>
                      {qr.destination_id
                        ? `Dest. ID: ${qr.destination_id}`
                        : "Umum"}
                    </span>
                    <span>{formatDate(qr.created_at)}</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => {
                        setSelectedQR(qr);
                        setIsPreviewModalOpen(true);
                      }}
                      className="p-2 rounded-lg bg-admin-bg hover:bg-forest/5 text-text-secondary hover:text-forest transition-colors flex items-center justify-center"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(qr)}
                      className="p-2 rounded-lg bg-admin-bg hover:bg-status-info/5 text-text-secondary hover:text-status-info transition-colors flex items-center justify-center"
                      title="Download PNG"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggle(qr)}
                      className={`p-2 rounded-lg transition-colors flex items-center justify-center ${
                        qr.is_active
                          ? "bg-status-warning/5 hover:bg-status-warning/10 text-status-warning"
                          : "bg-status-success/5 hover:bg-status-success/10 text-status-success"
                      }`}
                      title={qr.is_active ? "Nonaktifkan" : "Aktifkan"}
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
                      className="p-2 rounded-lg bg-admin-bg hover:bg-status-danger/5 text-text-secondary hover:text-status-danger transition-colors flex items-center justify-center"
                      title="Hapus"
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
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-4 mt-6 bg-white rounded-xl border border-admin-border gap-3">
          <p className="text-xs text-text-secondary">
            Menampilkan{" "}
            <span className="font-medium text-text-primary">
              {(currentPage - 1) * itemsPerPage + 1}
            </span>{" "}
            -{" "}
            <span className="font-medium text-text-primary">
              {Math.min(currentPage * itemsPerPage, filteredData.length)}
            </span>{" "}
            dari{" "}
            <span className="font-medium text-text-primary">
              {filteredData.length}
            </span>{" "}
            QR Code
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border text-sm font-medium text-text-secondary hover:bg-admin-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Sebelumnya
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border text-sm font-medium text-text-secondary hover:bg-admin-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Selanjutnya <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL: GENERATE QR BARU */}
      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title="Generate QR Code Baru"
        onConfirm={handleGenerate}
        confirmText={isSubmitting ? "Memproses..." : "Generate QR"}
        loading={isSubmitting}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form id="qr-form" onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Jenis Lokasi *
              </label>
              <select
                value={formData.location_type}
                onChange={(e) =>
                  setFormData({ ...formData, location_type: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              >
                <option value="entrance">🚪 Pintu Masuk</option>
                <option value="inside">🗺️ Dalam Kawasan (Gua)</option>
                <option value="exit">🚪 Pintu Keluar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Destinasi (Opsional)
              </label>
              <input
                type="number"
                min="1"
                value={formData.destination_id}
                onChange={(e) =>
                  setFormData({ ...formData, destination_id: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                placeholder="ID Destinasi (kosongkan untuk pintu masuk/keluar)"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Kode Custom (Opsional)
              </label>
              <input
                type="text"
                value={formData.qr_code_string}
                onChange={(e) =>
                  setFormData({ ...formData, qr_code_string: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all font-mono"
                placeholder="Kosongkan untuk auto-generate"
              />
            </div>
          </form>

          <div className="flex flex-col items-center justify-center bg-admin-bg rounded-xl border border-admin-border p-6">
            <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-4">
              Live Preview
            </p>
            <div className="bg-white p-4 rounded-lg shadow-soft mb-4">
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
            <code className="text-xs font-mono text-text-secondary bg-white px-3 py-1.5 rounded-md border border-admin-border">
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
        title="Preview QR Code"
        size="sm"
      >
        {selectedQR && (
          <div className="text-center">
            <div className="bg-admin-bg rounded-xl p-6 mb-4 inline-block">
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
                <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Kode
                </p>
                <code className="block text-xs font-mono bg-admin-bg px-3 py-2 rounded-md border border-admin-border">
                  {selectedQR.qr_code_string}
                </code>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                    Jenis
                  </p>
                  <p className="text-sm text-text-primary">
                    {LOCATION_CONFIG[selectedQR.location_type]?.label || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                    Status
                  </p>
                  <StatusBadge
                    status={selectedQR.is_active ? "Aktif" : "Nonaktif"}
                    variant={selectedQR.is_active ? "success" : "default"}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={() => handleDownload(selectedQR)}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors"
            >
              <Download className="w-4 h-4" /> Download PNG
            </button>
          </div>
        )}
      </Modal>

      {/* MODAL: KONFIRMASI HAPUS */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Hapus QR Code?"
        onConfirm={handleDelete}
        confirmText={isSubmitting ? "Menghapus..." : "Ya, Hapus"}
        cancelText="Batal"
        variant="danger"
        loading={isSubmitting}
        size="sm"
      >
        <p className="text-sm text-text-secondary leading-relaxed">
          Apakah Anda yakin ingin menghapus QR Code{" "}
          <code className="px-1.5 py-0.5 bg-admin-bg rounded font-mono text-text-primary">
            {selectedQR?.qr_code_string}
          </code>
          ? Tindakan ini tidak dapat dibatalkan.
        </p>
      </Modal>
    </div>
  );
};

export default AdminQRCodes;
