import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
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

const FACILITY_ICONS = {
  toilet: { icon: Toilet, label: "Toilet", color: "text-status-info" },
  parking: { icon: Car, label: "Area Parkir", color: "text-forest" },
  health: { icon: Heart, label: "Pos P3K", color: "text-status-danger" },
  food: { icon: Coffee, label: "Kuliner", color: "text-sand" },
  prayer: { icon: MapPin, label: "Musholla", color: "text-sage" },
  other: {
    icon: AlertTriangle,
    label: "Lainnya",
    color: "text-text-secondary",
  },
};

const AdminFacilities = () => {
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
      toast.error("Gagal memuat data fasilitas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      type: "toilet",
      location_description: "",
      latitude: "",
      longitude: "",
      status: "active",
    });
    setEditId(null);
  };

  const handleSubmit = async () => {
    // Validasi
    if (!formData.name.trim())
      return toast.error("Nama fasilitas wajib diisi.");
    if (!formData.latitude || !formData.longitude)
      return toast.error("Silakan pilih lokasi di peta terlebih dahulu.");

    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
      };

      if (editId) {
        await adminAPI.updateFacility(editId, payload);
        toast.success("✅ Fasilitas diperbarui!");
      } else {
        await adminAPI.createFacility(payload);
        toast.success("✅ Fasilitas ditambahkan!");
      }

      setIsModalOpen(false);
      resetForm();
      fetchFacilities();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal menyimpan data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setFormData({
      name: item.name,
      type: item.type,
      location_description: item.location_description || "",
      latitude: item.latitude,
      longitude: item.longitude,
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Hapus fasilitas ini?")) return;
    try {
      await adminAPI.deleteFacility(id);
      toast.success("Fasilitas dihapus.");
      fetchFacilities();
    } catch (error) {
      toast.error("Gagal menghapus.");
    }
  };

  const filtered = facilities.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div>
      <PageHeader
        title="Data Fasilitas"
        description="Kelola fasilitas umum di kawasan untuk kenyamanan pengunjung."
        breadcrumb={[{ label: "Master Data" }, { label: "Fasilitas" }]}
        action={
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-forest text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-deep transition-colors shadow-soft"
          >
            <Plus className="w-4 h-4" /> Tambah Fasilitas
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-admin-border overflow-hidden">
        <div className="p-4 border-b border-admin-border">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="text"
              placeholder="Cari nama fasilitas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-admin-bg border border-admin-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 text-forest animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-text-secondary">
              Tidak ada fasilitas ditemukan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-admin-border bg-admin-bg/50">
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                    Nama
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5">
                    Tipe
                  </th>
                  <th className="text-left text-[11px] font-semibold text-text-secondary uppercase tracking-wider px-6 py-3.5 hidden md:table-cell">
                    Lokasi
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
                {filtered.map((f) => {
                  const cfg = FACILITY_ICONS[f.type] || FACILITY_ICONS.other;
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={f.id}
                      className="border-b border-admin-border last:border-0 hover:bg-admin-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-admin-bg flex items-center justify-center">
                            <Icon className={`w-4 h-4 ${cfg.color}`} />
                          </div>
                          <span className="text-sm font-medium text-text-primary">
                            {f.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-secondary">
                        {cfg.label}
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell text-sm text-text-secondary">
                        {f.location_description || "-"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge
                          status={
                            f.status === "active"
                              ? "Aktif"
                              : f.status === "maintenance"
                                ? "Perawatan"
                                : "Tutup"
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
                            className="p-2 rounded-lg text-text-secondary hover:text-forest hover:bg-forest/5 transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(f.id)}
                            className="p-2 rounded-lg text-text-secondary hover:text-status-danger hover:bg-status-danger/5 transition-colors"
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

      {/* Modal Form dengan MapPicker */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editId ? "Edit Fasilitas" : "Tambah Fasilitas Baru"}
        onConfirm={handleSubmit}
        confirmText={isSubmitting ? "Menyimpan..." : "Simpan"}
        loading={isSubmitting}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Nama Fasilitas *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest/20"
              placeholder="Contoh: Toilet Zona A"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Tipe
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest/20"
              >
                {Object.entries(FACILITY_ICONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest/20"
              >
                <option value="active">Aktif</option>
                <option value="maintenance">Perawatan</option>
                <option value="closed">Tutup</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              Deskripsi Lokasi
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
              className="w-full px-3.5 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest/20"
              placeholder="Contoh: Dekat pintu masuk utama"
            />
          </div>

          {/* ✅ MAP PICKER */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Titik Koordinat Lokasi *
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
