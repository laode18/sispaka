import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Edit3, Save, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "../../components/admin/PageHeader";
import { adminAPI } from "../../services/api";

const AdminContent = () => {
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", content: "" });
  const [isSaving, setIsSaving] = useState(false);

  const fetchContents = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getSiteContents();
      setContents(res.data);
    } catch (error) {
      toast.error("Gagal memuat konten.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContents();
  }, []);

  const handleEdit = (item) => {
    setEditingId(item.id);
    setEditForm({ title: item.title, content: item.content });
  };

  const handleSave = async (id) => {
    setIsSaving(true);
    try {
      await adminAPI.updateSiteContent(id, editForm);
      toast.success("Konten berhasil diperbarui!");
      setEditingId(null);
      fetchContents();
    } catch (error) {
      toast.error("Gagal menyimpan konten.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-forest animate-spin" />
      </div>
    );

  return (
    <div>
      <PageHeader
        title="Manajemen Konten"
        description="Kelola teks dan informasi statis yang ditampilkan di website publik."
        breadcrumb={[{ label: "Manajemen" }, { label: "Konten" }]}
      />
      <div className="space-y-4">
        {contents.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="bg-white rounded-xl border border-admin-border p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-forest/5 flex items-center justify-center text-forest">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-text-primary">
                    {item.title}
                  </h3>
                  <span className="text-xs text-text-secondary bg-admin-bg px-2 py-0.5 rounded border border-admin-border capitalize">
                    {item.section}
                  </span>
                </div>
              </div>
              {editingId !== item.id ? (
                <button
                  onClick={() => handleEdit(item)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-admin-bg hover:bg-forest/5 text-text-secondary hover:text-forest text-sm font-medium transition-colors"
                >
                  <Edit3 className="w-4 h-4" /> Edit
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-admin-hover"
                  >
                    Batal
                  </button>
                  <button
                    onClick={() => handleSave(item.id)}
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-sm font-semibold hover:bg-forest-deep transition-colors disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}{" "}
                    Simpan
                  </button>
                </div>
              )}
            </div>

            {editingId === item.id ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className="w-full px-4 py-2.5 bg-admin-bg border border-admin-border rounded-lg text-sm font-semibold text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20"
                />
                <textarea
                  value={editForm.content}
                  onChange={(e) =>
                    setEditForm({ ...editForm, content: e.target.value })
                  }
                  rows={6}
                  className="w-full px-4 py-3 bg-admin-bg border border-admin-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-forest/20 resize-none"
                />
              </div>
            ) : (
              <div className="bg-admin-bg rounded-lg p-4 border border-admin-border">
                <p className="text-sm text-text-primary whitespace-pre-line leading-relaxed">
                  {item.content}
                </p>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
export default AdminContent;
