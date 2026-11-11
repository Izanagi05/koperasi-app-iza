
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { ubahHeroCms } from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import CmsImageUploader from "@/components/cms/CmsImageUploader";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";
import type { CmsHeroPayload } from "@/services/api/cmsApi";

const DEFAULT_HERO: CmsHeroPayload = {
  badge: "",
  title_line1: "",
  title_highlight: "",
  title_line2: "",
  description: "",
  cta_text: "Daftar Calon Anggota",
  image_url: "",
  member_count_badge: "",
  tagline_badge: "",
  is_active: true,
};

export default function AdminCmsHeroPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [draft, setDraft] = useState<CmsHeroPayload>(DEFAULT_HERO);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (kontenAdmin?.hero) {
      setDraft({
        ...DEFAULT_HERO,
        ...kontenAdmin.hero,
      });
    }
  }, [kontenAdmin?.hero]);

  const handleSave = async () => {
    if (isSaving) return;

    setIsSaving(true);

    try {
      await dispatch(ubahHeroCms(draft)).unwrap();
      await refreshCms();
      notify("Hero section berhasil diperbarui.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan Hero.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <CmsSectionLayout
      title="Hero & Foto Banner"
      description="Kelola headline, deskripsi, tombol aksi, badge, dan foto utama landing page."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={isSaving}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            Pengaturan Hero Section
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Konten utama yang pertama kali dilihat pengunjung website.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <CmsInput
              label="Badge Atas"
              value={draft.badge}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  badge: event.target.value,
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CmsInput
                label="Judul Baris 1"
                value={draft.title_line1}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    title_line1: event.target.value,
                  }))
                }
              />

              <CmsInput
                label="Judul Highlight"
                value={draft.title_highlight}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    title_highlight: event.target.value,
                  }))
                }
              />

              <CmsInput
                label="Judul Baris 2"
                value={draft.title_line2}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    title_line2: event.target.value,
                  }))
                }
              />
            </div>

            <CmsTextarea
              label="Deskripsi Hero"
              rows={4}
              value={draft.description}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  description: event.target.value,
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CmsInput
                label="Teks Tombol CTA"
                value={draft.cta_text}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    cta_text: event.target.value,
                  }))
                }
              />

              <CmsInput
                label="Badge Jumlah Anggota"
                value={draft.member_count_badge ?? ""}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    member_count_badge: event.target.value || null,
                  }))
                }
              />

              <CmsInput
                label="Badge Tagline"
                value={draft.tagline_badge ?? ""}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    tagline_badge: event.target.value || null,
                  }))
                }
              />
            </div>

            <CmsImageUploader
              label="Foto Banner Hero"
              description="Gunakan gambar potret atau foto utama koperasi."
              folder="hero"
              maxWidth={1920}
              previewAspect="portrait"
              value={draft.image_url}
              onChange={(image_url) =>
                setDraft((previous) => ({
                  ...previous,
                  image_url,
                }))
              }
            />

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={draft.is_active ?? true}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    is_active: event.target.checked,
                  }))
                }
                className="w-4 h-4 accent-emerald-700"
              />
              Tampilkan Hero pada website publik
            </label>
          </div>

          <div className="lg:col-span-4 bg-stone-50 rounded-2xl border border-stone-200 p-4">
            <p className="text-xs font-bold text-stone-600 mb-3 text-center">
              Preview Foto Banner
            </p>

            <div className="relative aspect-[3/4] max-w-[250px] mx-auto rounded-2xl overflow-hidden bg-stone-200 border-2 border-white shadow-md">
              {draft.image_url ? (
                <img
                  src={draft.image_url}
                  alt="Preview Hero"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                  Belum ada gambar
                </div>
              )}

              <div className="absolute bottom-2 left-2 right-2">
                <div className="bg-stone-950/90 text-white text-[10px] font-bold text-center p-2 rounded-full">
                  {draft.tagline_badge || "Tagline Hero"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CmsSectionLayout>
  );
}
