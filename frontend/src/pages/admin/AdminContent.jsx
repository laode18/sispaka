import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, Edit3, Save, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "../../components/admin/PageHeader";
import { adminAPI } from "../../services/api";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const AdminContent = () => {
  const { language } = useAppSettings();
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
      toast.error(t("adminContent", "loadFail", language));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContents();
  }, [language]);

  const handleEdit = (item) => {
    setEditingId(item.id);
    setEditForm({ title: item.title, content: item.content });
  };

  const handleSave = async (id) => {
    setIsSaving(true);
    try {
      await adminAPI.updateSiteContent(id, editForm);
      toast.success(t("adminContent", "saveOk", language));
      setEditingId(null);
      fetchContents();
    } catch (error) {
      toast.error(t("adminContent", "saveFail", language));
    } finally {
      setIsSaving(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 text-forest dark:text-sand animate-spin" />
      </div>
    );

  return (
    <div>
      <PageHeader
        title={t("adminContent", "title", language)}
        description={t("adminContent", "desc", language)}
        breadcrumb={[
          { label: t("nav", "groupManagement", language) },
          { label: t("adminContent", "title", language) },
        ]}
      />
      <div className="space-y-4">
        {contents.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-admin-border dark:border-gray-700 p-6 transition-colors duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-forest/5 dark:bg-forest/20 flex items-center justify-center text-forest dark:text-sand transition-colors duration-300">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-text-primary dark:text-gray-100 transition-colors duration-300">
                    {item.title}
                  </h3>
                  <span className="text-xs text-text-secondary dark:text-gray-400 bg-admin-bg dark:bg-gray-700 px-2 py-0.5 rounded border border-admin-border dark:border-gray-600 capitalize transition-colors duration-300">
                    {item.section}
                  </span>
                </div>
              </div>
              {editingId !== item.id ? (
                <button
                  onClick={() => handleEdit(item)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-admin-bg dark:bg-gray-700 hover:bg-forest/5 dark:hover:bg-forest/20 text-text-secondary dark:text-gray-300 hover:text-forest dark:hover:text-sand text-sm font-medium transition-colors duration-300"
                >
                  <Edit3 className="w-4 h-4" />{" "}
                  {t("adminContent", "edit", language)}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-2 rounded-lg text-sm font-medium text-text-secondary dark:text-gray-400 hover:bg-admin-hover dark:hover:bg-gray-700 transition-colors duration-300"
                  >
                    {t("adminContent", "cancel", language)}
                  </button>
                  <button
                    onClick={() => handleSave(item.id)}
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest dark:bg-sand text-white dark:text-forest-deep text-sm font-semibold hover:bg-forest-deep dark:hover:bg-sand-light transition-colors disabled:opacity-50 duration-300"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}{" "}
                    {t("adminContent", "save", language)}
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
                  className="w-full px-4 py-2.5 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm font-semibold text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 transition-colors duration-300"
                />
                <textarea
                  value={editForm.content}
                  onChange={(e) =>
                    setEditForm({ ...editForm, content: e.target.value })
                  }
                  rows={6}
                  className="w-full px-4 py-3 bg-admin-bg dark:bg-gray-700 border border-admin-border dark:border-gray-600 rounded-lg text-sm text-text-primary dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-forest/20 dark:focus:ring-sand/20 resize-none transition-colors duration-300"
                />
              </div>
            ) : (
              <div className="bg-admin-bg dark:bg-gray-700 rounded-lg p-4 border border-admin-border dark:border-gray-600 transition-colors duration-300">
                <p className="text-sm text-text-primary dark:text-gray-100 whitespace-pre-line leading-relaxed transition-colors duration-300">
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
