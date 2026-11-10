
import { useState } from "react";
import { Edit3, Images, Plus, Trash2 } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import {
  tambahGaleriCms,
  ubahGaleriCms,
  hapusGaleriCms,
} from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import CmsImageUploader from "@/components/cms/CmsImageUploader";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";
import type { CmsGalleryPayload } from "@/services/api/cmsApi";

const DEFAULT_GALLERY: CmsGalleryPayload = {
  title: "",
  category: "UNIVERSAL",
  date: "",
  location: "Desa Juntinyuat, Indramayu",
  image_url: "",
  description: "",
  is_featured: false,
  order_index: 1,
  is_active: true,
};

export default function AdminCmsGalleryPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [galleryForm, setGalleryForm] =
    useState<CmsGalleryPayload>(DEFAULT_GALLERY);

  const [editingGalleryId, setEditingGalleryId] =
    useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const gallery = kontenAdmin?.gallery ?? [];

  const handleOpenAdd = () => {
    setEditingGalleryId(null);
    setGalleryForm({
      ...DEFAULT_GALLERY,
      order_index: gallery.length + 1,
    });
  };

  const handleOpenEdit = (item: CmsGalleryPayload) => {
    setEditingGalleryId(String(item.id));
    setGalleryForm({ ...item });
  };

  const handleResetForm = () => {
    setEditingGalleryId(null);
    setGalleryForm({
      ...DEFAULT_GALLERY,
      order_index: gallery.length + 1,
    });
  };

  const handleSave = async () => {
    if (!galleryForm.title.trim() || !galleryForm.image_url.trim()) {
      notify("Judul dan foto kegiatan wajib diisi.", "error");
      return;
    }

    if (!galleryForm.date.trim()) {
      notify("Tanggal kegiatan wajib diisi.", "error");
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const { id, ...payload } = galleryForm;

      if (editingGalleryId) {
        await dispatch(
          ubahGaleriCms({
            id: editingGalleryId,
            data: payload as CmsGalleryPayload,
          }),
        ).unwrap();

        notify("Dokumentasi galeri berhasil diperbarui.");
      } else {
        await dispatch(tambahGaleriCms(payload)).unwrap();
        notify("Dokumentasi berhasil ditambahkan ke galeri.");
      }

      handleResetForm();
      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan galeri.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (isDeleting) return;

    setIsDeleting(id);

    try {
      await dispatch(hapusGaleriCms({ id })).unwrap();
      await refreshCms();

      if (editingGalleryId === id) {
        handleResetForm();
      }

      notify("Dokumentasi berhasil dihapus.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menghapus galeri.",
        "error",
      );
    } finally {
      setIsDeleting(null);
    }
  };

  const handleToggleFeatured = async (item: CmsGalleryPayload) => {
    if (!item.id) return;

    const { id, ...payload } = item;

    try {
      await dispatch(
        ubahGaleriCms({
          id,
          data: {
            ...payload,
            is_featured: !item.is_featured,
          },
        }),
      ).unwrap();

      await refreshCms();
      notify("Status unggulan galeri berhasil diperbarui.");
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status galeri.",
        "error",
      );
    }
  };

  const sortedGallery = [...gallery].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0),
  );

  return (
    <CmsSectionLayout
      title="Galeri Aktivitas Koperasi"
      description="Kelola foto dokumentasi kegiatan, tanggal, lokasi, dan status unggulan."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={false}
      showSave={false}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Images className="w-5 h-5 text-rose-600" />
            {editingGalleryId ? "Edit Dokumentasi" : "Tambah Dokumentasi"}
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Setiap dokumentasi disimpan sebagai item di JSON array gallery.
          </p>
        </div>

        <CmsInput
          label="Judul Kegiatan"
          value={galleryForm.title}
          onChange={(event) =>
            setGalleryForm((previous) => ({
              ...previous,
              title: event.target.value,
            }))
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <CmsInput
            label="Kategori"
            value={galleryForm.category ?? ""}
            onChange={(event) =>
              setGalleryForm((previous) => ({
                ...previous,
                category: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Tanggal Kegiatan"
            value={galleryForm.date}
            onChange={(event) =>
              setGalleryForm((previous) => ({
                ...previous,
                date: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Urutan Tampilan"
            type="number"
            value={String(galleryForm.order_index ?? 0)}
            onChange={(event) =>
              setGalleryForm((previous) => ({
                ...previous,
                order_index: Number(event.target.value),
              }))
            }
          />
        </div>

        <CmsInput
          label="Lokasi Kegiatan"
          value={galleryForm.location ?? ""}
          onChange={(event) =>
            setGalleryForm((previous) => ({
              ...previous,
              location: event.target.value,
            }))
          }
        />

        <CmsImageUploader
          label="Foto Dokumentasi"
          folder="gallery"
          maxWidth={1600}
          previewAspect="wide"
          value={galleryForm.image_url}
          onChange={(image_url) =>
            setGalleryForm((previous) => ({
              ...previous,
              image_url,
            }))
          }
        />

        <CmsTextarea
          label="Deskripsi Kegiatan"
          rows={3}
          value={galleryForm.description ?? ""}
          onChange={(event) =>
            setGalleryForm((previous) => ({
              ...previous,
              description: event.target.value,
            }))
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={galleryForm.is_featured ?? false}
              onChange={(event) =>
                setGalleryForm((previous) => ({
                  ...previous,
                  is_featured: event.target.checked,
                }))
              }
              className="w-4 h-4 accent-emerald-700"
            />
            Tandai sebagai kegiatan unggulan
          </label>

          <label className="flex items-center gap-2 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={galleryForm.is_active ?? true}
              onChange={(event) =>
                setGalleryForm((previous) => ({
                  ...previous,
                  is_active: event.target.checked,
                }))
              }
              className="w-4 h-4 accent-emerald-700"
            />
            Tampilkan di website publik
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
          {editingGalleryId && (
            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-600"
            >
              Batal Edit
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {isSaving
              ? "Menyimpan..."
              : editingGalleryId
                ? "Perbarui Dokumentasi"
                : "Tambah Dokumentasi"}
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#17211C]">
          Daftar Dokumentasi ({gallery.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedGallery.map((item) => (
            <div
              key={item.id ?? item.title}
              className="bg-stone-50 border border-stone-200 rounded-2xl p-3 flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-stone-200 border border-stone-200">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />

                  {item.is_featured && (
                    <span className="absolute top-2 right-2 px-2 py-1 rounded-md bg-amber-400 text-stone-950 text-[10px] font-black">
                      Unggulan
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-stone-900 mt-3">
                  {item.title}
                </h3>

                <p className="text-[11px] text-stone-500 mt-1">
                  {item.date} · {item.location}
                </p>

                <p className="text-xs text-stone-600 mt-2 line-clamp-3">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => handleToggleFeatured(item)}
                  className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                    item.is_featured
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-white text-stone-500 border-stone-200"
                  }`}
                >
                  {item.is_featured ? "★ Unggulan" : "☆ Tandai Unggulan"}
                </button>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting === String(item.id)}
                    onClick={() => handleDelete(String(item.id))}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {gallery.length === 0 && (
          <p className="text-center py-6 text-xs text-stone-500">
            Belum ada dokumentasi galeri.
          </p>
        )}
      </div>
    </CmsSectionLayout>
  );
}
