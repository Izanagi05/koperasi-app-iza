import React, { useState } from "react";
import { Calendar, Edit3, Images, Plus, Trash2 } from "lucide-react";
import type { CmsGalleryPayload } from "@/services/api/cmsApi";
import { cmsApi } from "@/services/api/cmsApi";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CmsImageUploader } from "./CmsImageUploader";

interface CmsTabGalleryProps {
  gallery: CmsGalleryPayload[];
  onChange: (updated: CmsGalleryPayload[]) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export const CmsTabGallery: React.FC<CmsTabGalleryProps> = ({
  gallery,
  onChange,
  onRefresh,
  showToast,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CmsGalleryPayload>({
    title: "",
    category: "ORGANISASI",
    date: new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    location: "Desa Juntinyuat, Indramayu",
    image_url:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80",
    description: "",
    is_featured: false,
    order_index: 1,
    is_active: true,
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      title: "",
      category: "ORGANISASI",
      date: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      location: "Desa Juntinyuat, Indramayu",
      image_url:
        "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80",
      description: "",
      is_featured: false,
      order_index: (gallery?.length || 0) + 1,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CmsGalleryPayload) => {
    setEditingId(item.id || `gal-${item.title}`);
    setForm({ ...item });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.image_url.trim()) {
      showToast("Judul dan foto dokumentasi kegiatan wajib diisi", "error");
      return;
    }

    try {
      if (editingId && !editingId.startsWith("gal-temp-")) {
        await cmsApi.ubahGaleri(editingId, form);
      } else {
        await cmsApi.tambahGaleri(form);
      }
      showToast(
        editingId
          ? "Dokumentasi galeri berhasil diperbarui!"
          : "Dokumentasi berhasil ditambahkan ke galeri!",
        "success"
      );
      onRefresh();
      setIsModalOpen(false);
    } catch (err) {
      console.warn("Save gallery error:", err);
      const updated = editingId
        ? gallery.map((item) => (item.id === editingId ? { ...form } : item))
        : [...gallery, { ...form, id: `gal-temp-${Date.now()}` }];
      onChange(updated);
      setIsModalOpen(false);
      showToast("Tersimpan di draft galeri", "info");
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!window.confirm("Hapus foto dokumentasi ini dari galeri?")) return;
    try {
      if (!id.startsWith("gal-temp-")) {
        await cmsApi.hapusGaleri(id);
      }
      onChange(gallery.filter((g) => g.id !== id));
      showToast("Foto galeri berhasil dihapus", "success");
      onRefresh();
    } catch (err) {
      console.warn("Delete gallery error:", err);
      showToast("Gagal menghapus foto dari server", "error");
    }
  };

  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
              <Images className="w-5 h-5 text-emerald-700" />
              <span>Galeri Dokumentasi & Aktivitas Koperasi</span>
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Foto rapat anggota tahunan, musyawarah desa, pelatihan UMKM, dan kegiatan sosial.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Foto Galeri</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gallery.map((item) => (
            <div
              key={item.id || item.title}
              className="rounded-2xl border border-stone-200 overflow-hidden bg-white shadow-2xs flex flex-col justify-between"
            >
              <div className="relative aspect-video bg-stone-100">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80";
                  }}
                />
                <span className="absolute top-2 left-2 bg-stone-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-xs">
                  {item.category || "AKTIVITAS"}
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-900 line-clamp-1 mb-1">
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-stone-500 flex items-center gap-1 mb-2">
                    <Calendar className="w-3 h-3" />
                    <span>{item.date}</span>
                    {item.location && <span>• {item.location}</span>}
                  </p>
                  {item.description && (
                    <p className="text-[11px] text-stone-600 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                  <span className="text-[10px] font-medium text-emerald-800">
                    {item.is_featured ? "★ Unggulan" : ""}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="p-1 text-stone-600 hover:text-emerald-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1 text-stone-600 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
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
          title={
            editingId ? "Edit Dokumentasi Aktivitas" : "Tambah Foto Galeri Baru"
          }
        >
          <form onSubmit={handleSaveModal} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Judul Kegiatan / Acara *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Rapat Anggota Tahunan (RAT) Tahun Buku 2024"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={form.category || "ORGANISASI"}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Tanggal Kegiatan
                </label>
                <input
                  type="text"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <CmsImageUploader
              label="Foto Dokumentasi *"
              value={form.image_url}
              onChange={(val) => setForm({ ...form, image_url: val })}
              recommendation="Rekomendasi: Format lanskap 16:9 resolusi tajam."
              previewAspect="wide"
            />

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Deskripsi Singkat Acara
              </label>
              <textarea
                rows={2}
                value={form.description || ""}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none"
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
                {editingId ? "Perbarui Foto" : "Tambahkan ke Galeri"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
