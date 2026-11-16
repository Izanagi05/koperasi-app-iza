import React from "react";
import { Sparkles } from "lucide-react";
import type { CmsHeroPayload } from "@/services/api/cmsApi";
import { DEFAULT_CMS_STATE } from "../cmsTypes";
import { CmsImageUploader } from "./CmsImageUploader";

interface CmsTabHeroProps {
  hero: CmsHeroPayload;
  onChange: (updated: CmsHeroPayload) => void;
}

export const CmsTabHero: React.FC<CmsTabHeroProps> = ({ hero, onChange }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
      <div>
        <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-600" />
          <span>Pengaturan Hero Section & Foto Banner Utama</span>
        </h2>
        <p className="text-xs text-[#526158] mt-0.5">
          Kelola tajuk utama, highlight warna, deskripsi, tombol aksi, serta foto banner yang tampil di beranda website.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Badge Kapsul Atas
            </label>
            <input
              type="text"
              value={hero.badge || ""}
              onChange={(e) => onChange({ ...hero, badge: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Judul Baris 1
              </label>
              <input
                type="text"
                value={hero.title_line1 || ""}
                onChange={(e) =>
                  onChange({ ...hero, title_line1: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Highlight Hijau/Emas
              </label>
              <input
                type="text"
                value={hero.title_highlight || ""}
                onChange={(e) =>
                  onChange({ ...hero, title_highlight: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Judul Baris 2
              </label>
              <input
                type="text"
                value={hero.title_line2 || ""}
                onChange={(e) =>
                  onChange({ ...hero, title_line2: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Paragraf Deskripsi Hero
            </label>
            <textarea
              rows={3}
              value={hero.description || ""}
              onChange={(e) =>
                onChange({ ...hero, description: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Teks Tombol CTA
              </label>
              <input
                type="text"
                value={hero.cta_text || ""}
                onChange={(e) =>
                  onChange({ ...hero, cta_text: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Badge Jumlah Anggota
              </label>
              <input
                type="text"
                value={hero.member_count_badge || ""}
                onChange={(e) =>
                  onChange({ ...hero, member_count_badge: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Badge Tagline Foto
              </label>
              <input
                type="text"
                value={hero.tagline_badge || ""}
                onChange={(e) =>
                  onChange({ ...hero, tagline_badge: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <CmsImageUploader
            label="Foto Potret Banner Hero *"
            description="Unggah file foto banner utama atau masukkan URL gambar potret berkualitas tinggi"
            value={hero.image_url || ""}
            onChange={(val) => onChange({ ...hero, image_url: val })}
            placeholder="https://images.unsplash.com/..."
            recommendation="Rekomendasi: Rasio vertikal 3:4 (min. 800x1060px) untuk tampilan tajam di sebelah teks hero."
            previewAspect="portrait"
          />
        </div>

        <div className="lg:col-span-4 bg-stone-50 p-5 rounded-2xl border border-stone-200">
          <span className="block text-xs font-bold text-stone-600 mb-3 text-center">
            Preview Foto Banner Hero:
          </span>
          <div className="relative rounded-2xl overflow-hidden aspect-[3/4] bg-stone-900 border-2 border-white shadow-md mx-auto max-w-[240px]">
            <img
              src={hero.image_url || DEFAULT_CMS_STATE.hero.image_url}
              alt="Preview Hero"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  DEFAULT_CMS_STATE.hero.image_url;
              }}
            />
            <div className="absolute bottom-2 left-2 right-2">
              <div className="bg-stone-950/90 text-white text-[10px] font-bold text-center py-1.5 px-2 rounded-full border border-stone-700">
                {hero.tagline_badge || "Pemberdayaan Purna PMI"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
