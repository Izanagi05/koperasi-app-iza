import React from "react";
import { Image as ImageIcon, RotateCcw } from "lucide-react";
import type { CmsBrandingPayload } from "@/services/api/cmsApi";
import { CmsImageUploader } from "./CmsImageUploader";

interface CmsTabBrandingProps {
  branding: CmsBrandingPayload;
  onChange: (updated: CmsBrandingPayload) => void;
}

export const CmsTabBranding: React.FC<CmsTabBrandingProps> = ({
  branding,
  onChange,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
      <div>
        <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-emerald-700" />
          <span>Pengaturan Logo pada Navbar & Identitas Visual</span>
        </h2>
        <p className="text-xs text-[#526158] mt-0.5">
          Ubah logo resmi koperasi yang tampil di navigation bar seluruh halaman dan metadata brand.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-4 bg-stone-50 p-5 rounded-2xl border border-stone-200 flex flex-col items-center text-center">
          <span className="text-xs font-bold text-stone-500 mb-3">
            Preview Logo Navbar:
          </span>
          <div className="w-24 h-24 rounded-full bg-white p-2 border-2 border-stone-200 shadow-sm flex items-center justify-center overflow-hidden mb-3">
            <img
              src={branding.logo_url || "/assets/logo.png"}
              alt="Preview Logo"
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/assets/logo.png";
              }}
            />
          </div>
          <div className="text-xs font-bold text-stone-900">
            {branding.site_title || "Koperasi Peduli Buruh Migran"}
          </div>
          <div className="text-[10px] text-emerald-700 font-extrabold uppercase">
            {branding.tagline || "Indramayu"}
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...branding, logo_url: "/assets/logo.png" })}
            className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-[11px] font-bold text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ke Logo Standar</span>
          </button>
        </div>

        <div className="md:col-span-8 space-y-4">
          <CmsImageUploader
            label="Logo Resmi Navbar & Brand Identity *"
            description="Unggah foto logo langsung atau masukkan tautan URL gambar transparan (PNG/SVG/WebP)"
            value={branding.logo_url || ""}
            onChange={(val) => onChange({ ...branding, logo_url: val })}
            placeholder="/assets/logo.png atau https://.../logo.png"
            recommendation="Rekomendasi: Format PNG transparan persegi 1:1 (min. 128x128px) agar tajam dan rapi di navbar desktop & mobile."
            onResetDefault={() =>
              onChange({ ...branding, logo_url: "/assets/logo.png" })
            }
            defaultLabel="Reset Logo Default"
            previewAspect="square"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Nama Website / Koperasi
              </label>
              <input
                type="text"
                value={branding.site_title || ""}
                onChange={(e) =>
                  onChange({ ...branding, site_title: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Tagline / Wilayah
              </label>
              <input
                type="text"
                value={branding.tagline || ""}
                onChange={(e) =>
                  onChange({ ...branding, tagline: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
