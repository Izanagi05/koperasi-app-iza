
import { useEffect, useState } from "react";
import { Image, RotateCcw } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { ubahBrandingCms } from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import CmsImageUploader from "@/components/cms/CmsImageUploader";
import { CmsInput } from "@/components/cms/CmsFormField";
import type { CmsBrandingPayload } from "@/services/api/cmsApi";

const DEFAULT_BRANDING: CmsBrandingPayload = {
  logo_url: "/assets/logo.png",
  site_title: "Koperasi Buruh Migran",
  tagline: "Peduli Buruh Migran Indramayu",
  favicon_url: null,
};

export default function AdminCmsBrandingPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [draft, setDraft] = useState<CmsBrandingPayload>(DEFAULT_BRANDING);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (kontenAdmin?.branding) {
      setDraft({
        ...DEFAULT_BRANDING,
        ...kontenAdmin.branding,
      });
    }
  }, [kontenAdmin?.branding]);

  const handleSave = async () => {
    if (isSaving) return;

    setIsSaving(true);

    try {
      await dispatch(ubahBrandingCms(draft)).unwrap();
      await refreshCms();

      notify("Branding berhasil diperbarui.");
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan branding.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const resetLogo = () => {
    setDraft((previous) => ({
      ...previous,
      logo_url: DEFAULT_BRANDING.logo_url,
    }));
  };

  return (
    <CmsSectionLayout
      title="Logo & Identitas Website"
      description="Kelola logo navbar, nama website, tagline, dan favicon koperasi."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={isSaving}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Image className="w-5 h-5 text-emerald-700" />
            Identitas Visual Koperasi
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Pengaturan identitas yang digunakan pada navbar dan metadata website.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4 bg-stone-50 p-5 rounded-2xl border border-stone-200 flex flex-col items-center text-center">
            <span className="text-xs font-bold text-stone-500 mb-3">
              Preview Logo Navbar
            </span>

            <div className="w-28 h-28 rounded-full bg-white p-2 border-2 border-stone-200 shadow-sm flex items-center justify-center overflow-hidden">
              <img
                src={draft.logo_url || DEFAULT_BRANDING.logo_url}
                alt="Logo Koperasi"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="mt-3 text-xs font-bold text-stone-900">
              {draft.site_title}
            </div>

            <div className="text-[10px] text-emerald-700 font-semibold">
              {draft.tagline}
            </div>

            <button
              type="button"
              onClick={resetLogo}
              className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-[11px] font-bold text-stone-700 hover:bg-stone-100"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Logo
            </button>
          </div>

          <div className="md:col-span-8 space-y-4">
            <CmsImageUploader
              label="Logo Resmi Navbar"
              description="Unggah logo atau masukkan URL gambar."
              folder="branding"
              maxWidth={600}
              previewAspect="square"
              value={draft.logo_url}
              onChange={(logo_url) =>
                setDraft((previous) => ({
                  ...previous,
                  logo_url,
                }))
              }
            />

            <CmsInput
              label="Nama Website"
              value={draft.site_title}
              maxLength={255}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  site_title: event.target.value,
                }))
              }
            />

            <CmsInput
              label="Tagline Website"
              value={draft.tagline}
              maxLength={255}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  tagline: event.target.value,
                }))
              }
            />

            <CmsInput
              label="Favicon URL"
              value={draft.favicon_url ?? ""}
              placeholder="/favicon.ico atau https://..."
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  favicon_url: event.target.value || null,
                }))
              }
            />
          </div>
        </div>
      </div>
    </CmsSectionLayout>
  );
}
