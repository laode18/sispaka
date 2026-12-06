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
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "../../components/admin/PageHeader";
import Modal from "../../components/admin/Modal";
import StatusBadge from "../../components/admin/StatusBadge";
import MapPicker from "../../components/admin/MapPicker";
import { adminAPI } from "../../services/api";
import { getFullImageUrl } from "../../utils/helpers";

const AdminDestinations = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDest, setSelectedDest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      const res = await adminAPI.getDestinations();
      setData(res.data || []);
    } catch (error) {
      toast.error("Gagal memuat data destinasi.");
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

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

    if (!formData.latitude || !formData.longitude) {
      return toast.error(
        "Silakan pilih lokasi destinasi di peta terlebih dahulu.",
      );
    }

    setIsSubmitting(true);
    const payload = new FormData();
    payload.append("name", formData.name);
    payload.append("description", formData.description);
    payload.append("history_info", formData.history_info);
    payload.append("facilities", formData.facilities);
    payload.append("estimated_duration", formData.estimated_duration);
    payload.append("status", formData.status);

    const lat = formData.latitude ? parseFloat(formData.latitude) : null;
    const lng = formData.longitude ? parseFloat(formData.longitude) : null;

    if (lat !== null) payload.append("latitude", lat);
    if (lng !== null) payload.append("longitude", lng);

    if (formData.image) payload.append("image", formData.image);

    try {
      if (selectedDest) {
        await adminAPI.updateDestination(selectedDest.id, payload);
        toast.success("✅ Destinasi berhasil diperbarui!");
      } else {
        await adminAPI.createDestination(payload);
        toast.success("✅ Destinasi baru berhasil ditambahkan!");
      }
      setIsFormModalOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error("Submit error:", error.response?.data || error);
      toast.error(error.response?.data?.detail || "Gagal menyimpan data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedDest) return;
    setIsSubmitting(true);
    try {
      await adminAPI.deleteDestination(selectedDest.id);
      toast.success("✅ Destinasi berhasil dinonaktifkan.");
      setIsDeleteModalOpen(false);
      setSelectedDest(null);
      fetchData();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Gagal menghapus data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (dest) => {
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
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const getStatusVariant = (status) => {
    if (status === "active") return "success";
    if (status === "maintenance") return "warning";
    return "danger";
  };

  const getStatusLabel = (status) => {
    if (status === "active") return "Aktif";
    if (status === "maintenance") return "Perawatan";
    return "Tutup";
  };

  // ✅ HELPER: Memecah string fasilitas menjadi array badge
  const renderFacilityBadges = (facilitiesString) => {
    if (!facilitiesString || facilitiesString.trim() === "") {
      return <span className="text-xs text-text-secondary italic">-</span>;
    }
    // Pecah berdasarkan koma, hapus spasi berlebih, dan render sebagai badge
    return facilitiesString.split(",").map((facility, index) => (
      <span
        key={index}
        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-admin-bg border border-admin-border text-text-secondary"
      >
        {facility.trim()}
      </span>
    ));
  };

  return (
    <div>
      <PageHeader
        title="Data Destinasi"
        description="Kelola informasi gua, lokasi, dan fasilitas kawasan."
        breadcrumb={[{ label: "Master Data" }, { label: "Destinasi" }]}
        action={
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft"
          >
            <Plus className="w-4 h-4" /> Tambah Destinasi
          </button>
        }
      />

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-admin-border p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="text"
            placeholder="Cari nama destinasi..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary/60 focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
          />
        </div>
        <div className="relative flex-1 sm:flex-none">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-40 pl-10 pr-8 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest appearance-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="maintenance">Perawatan</option>
            <option value="closed">Tutup</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-admin-border overflow-hidden shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-admin-border bg-admin-bg/50">
                <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Destinasi
                </th>
                <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Fasilitas
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden sm:table-cell">
                  Durasi
                </th>
                <th className="text-center text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Status
                </th>
                <th className="text-right text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <Loader2 className="w-6 h-6 text-forest animate-spin mx-auto mb-2" />
                    <p className="text-sm text-text-secondary">
                      Memuat data...
                    </p>
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <div className="w-12 h-12 bg-admin-bg rounded-full flex items-center justify-center mx-auto mb-3">
                      <MapPin className="w-5 h-5 text-text-secondary" />
                    </div>
                    <p className="text-sm font-medium text-text-primary">
                      Tidak ada data ditemukan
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
                      className="border-b border-admin-border last:border-0 hover:bg-admin-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-admin-bg flex-shrink-0 border border-admin-border">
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
                            <p className="text-sm font-medium text-text-primary truncate">
                              {dest.name}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* ✅ KOLOM FASILITAS DENGAN BADGE */}
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {renderFacilityBadges(dest.facilities)}
                        </div>
                      </td>

                      <td className="px-6 py-4 hidden sm:table-cell text-center">
                        <div className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                          <Clock className="w-3.5 h-3.5" />{" "}
                          {dest.estimated_duration} mnt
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
                            className="p-2 rounded-lg text-text-secondary hover:text-forest hover:bg-forest/5 transition-colors"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedDest(dest);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-text-secondary hover:text-status-danger hover:bg-status-danger/5 transition-colors"
                            title="Hapus"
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
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-admin-border bg-white gap-3">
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
              data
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
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-admin-border text-sm font-medium text-text-secondary hover:bg-admin-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL FORM */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={selectedDest ? "Edit Destinasi" : "Tambah Destinasi Baru"}
        onConfirm={handleFormSubmit}
        confirmText={
          isSubmitting
            ? "Menyimpan..."
            : selectedDest
              ? "Simpan Perubahan"
              : "Tambahkan"
        }
        loading={isSubmitting}
        size="lg"
      >
        <form id="dest-form" onSubmit={handleFormSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Nama Destinasi *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                placeholder="Contoh: Gua Liangkobori Utama"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Estimasi Durasi (Menit) *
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
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                placeholder="45"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
              >
                <option value="active">Aktif</option>
                <option value="maintenance">Dalam Perawatan</option>
                <option value="closed">Tutup Sementara</option>
              </select>
            </div>

            {/* ✅ FIELD TERPISAH: INFORMASI SEJARAH */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Informasi Sejarah (Opsional)
              </label>
              <textarea
                rows="3"
                value={formData.history_info}
                onChange={(e) =>
                  setFormData({ ...formData, history_info: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all resize-none"
                placeholder="Contoh: Memiliki lukisan cadas berusia 2000 tahun yang dilindungi..."
              />
            </div>

            {/* ✅ FIELD TERPISAH: FASILITAS */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Fasilitas yang Tersedia
              </label>
              <input
                type="text"
                value={formData.facilities}
                onChange={(e) =>
                  setFormData({ ...formData, facilities: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all"
                placeholder="Pisahkan dengan koma. Contoh: Toilet, Parkir, Musholla, Jalur Setapak"
              />
              <p className="text-[10px] text-text-secondary mt-1">
                💡 Tip: Setiap kata yang dipisah koma akan otomatis menjadi
                badge di tabel.
              </p>
            </div>

            {/* MAP PICKER */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Titik Koordinat Lokasi di Peta *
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

            {/* Image Upload */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Foto Utama
              </label>
              <div className="relative border-2 border-dashed border-admin-border rounded-xl p-6 text-center hover:border-forest/40 hover:bg-admin-bg/50 transition-all group cursor-pointer">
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
                    <div className="w-12 h-12 bg-forest/5 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-forest/10 transition-colors">
                      <Upload className="w-5 h-5 text-forest" />
                    </div>
                    <p className="text-sm font-medium text-text-primary">
                      Klik untuk unggah foto
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      PNG, JPG, WEBP (Maks. 2MB)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* MODAL HAPUS */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Nonaktifkan Destinasi?"
        onConfirm={handleDelete}
        confirmText={isSubmitting ? "Memproses..." : "Ya, Nonaktifkan"}
        cancelText="Batal"
        variant="danger"
        loading={isSubmitting}
        size="sm"
      >
        <p className="text-sm text-text-secondary leading-relaxed">
          Apakah Anda yakin ingin mengubah status{" "}
          <span className="font-semibold text-text-primary">
            "{selectedDest?.name}"
          </span>{" "}
          menjadi <strong>Tutup</strong>? Data tidak akan dihapus permanen dari
          database.
        </p>
      </Modal>
    </div>
  );
};

export default AdminDestinations;
