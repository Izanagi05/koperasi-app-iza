import React, { useState } from "react";
import { Edit3, Layers, Plus, Trash2 } from "lucide-react";
import type { CmsServicePayload } from "@/services/api/cmsApi";
import { cmsApi } from "@/services/api/cmsApi";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface CmsTabServicesProps {
  services: CmsServicePayload[];
  onChange: (updated: CmsServicePayload[]) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export const CmsTabServices: React.FC<CmsTabServicesProps> = ({
  services,
  onChange,
  onRefresh,
  showToast,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CmsServicePayload>({
    code: "01",
    tag: "Layanan Utama",
    title: "",
    description: "",
    points: ["Poin keunggulan layanan 1", "Poin keunggulan layanan 2"],
    footer_note: "Tersedia bagi Anggota Aktif",
    order_index: 1,
    is_active: true,
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      code: String((services?.length || 0) + 1).padStart(2, "0"),
      tag: "Layanan Utama",
      title: "",
      description: "",
      points: ["Poin keunggulan 1", "Poin keunggulan 2"],
      footer_note: "Tersedia bagi Anggota Aktif",
      order_index: (services?.length || 0) + 1,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (srv: CmsServicePayload) => {
    setEditingId(srv.id || `srv-${srv.code}`);
    setForm({ ...srv });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      showToast("Judul dan deskripsi layanan wajib diisi", "error");
      return;
    }

    try {
      if (editingId && !editingId.startsWith("srv-temp-")) {
        await cmsApi.ubahLayanan(editingId, form);
      } else {
        await cmsApi.tambahLayanan(form);
      }
      showToast(
        editingId
          ? "Layanan berhasil diperbarui!"
          : "Layanan baru berhasil ditambahkan!",
        "success"
      );
      onRefresh();
      setIsModalOpen(false);
    } catch (err) {
      console.warn("Save service error:", err);
      const updated = editingId
        ? services.map((item) => (item.id === editingId ? { ...form } : item))
        : [...services, { ...form, id: `srv-temp-${Date.now()}` }];
      onChange(updated);
      setIsModalOpen(false);
      showToast("Tersimpan di draft layanan", "info");
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!window.confirm("Hapus layanan ini dari katalog?")) return;
    try {
      if (!id.startsWith("srv-temp-")) {
        await cmsApi.hapusLayanan(id);
      }
      onChange(services.filter((s) => s.id !== id));
      showToast("Layanan berhasil dihapus", "success");
      onRefresh();
    } catch (err) {
      console.warn("Delete service error:", err);
      showToast("Gagal menghapus layanan dari server", "error");
    }
  };

  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-700" />
              <span>Katalog Layanan & Poin Keunggulan</span>
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Daftar produk simpanan, pinjaman modal, sembako, dan fasilitas anggota yang ditawarkan.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Layanan Baru</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((srv) => (
            <div
              key={srv.id || srv.code}
              className="p-4 rounded-2xl border border-stone-200 bg-stone-50/70 hover:bg-white transition-all shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                    {srv.code}
                  </span>
                  <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                    {srv.tag}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-stone-900 mb-1">
                  {srv.title}
                </h4>
                <p className="text-[11px] text-stone-600 line-clamp-2 leading-relaxed mb-3">
                  {srv.description}
                </p>

                {srv.points && srv.points.length > 0 && (
                  <ul className="text-[10px] text-stone-600 space-y-1 list-disc list-inside">
                    {srv.points.slice(0, 3).map((pt, pIdx) => (
                      <li key={pIdx} className="truncate">
                        {pt}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500">
                <span className="truncate max-w-[140px]">
                  {srv.footer_note}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(srv)}
                    className="p-1 text-stone-600 hover:text-emerald-700 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(srv.id)}
                    className="p-1 text-stone-600 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingId ? "Edit Layanan" : "Tambah Layanan Baru"}
        >
          <form onSubmit={handleSaveModal} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Kode Layanan *
                </label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="01"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Tag Layanan
                </label>
                <input
                  type="text"
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Layanan Utama"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Judul Layanan *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Simpanan Berjangka Sukarela"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Deskripsi Singkat *
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Penjelasan manfaat produk atau layanan..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Catatan Kaki Layanan
              </label>
              <input
                type="text"
                value={form.footer_note}
                onChange={(e) =>
                  setForm({ ...form, footer_note: e.target.value })
                }
                placeholder="Tersedia bagi Anggota Aktif"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                Batal
              </Button>
              <Button variant="primary" type="submit">
                {editingId ? "Perbarui Layanan" : "Simpan Layanan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
