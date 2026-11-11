
import type { ReactNode } from "react";
import { Save, Loader2, Globe, CheckCircle2 } from "lucide-react";

interface CmsSectionLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  notice?: ReactNode;
  isLoading?: boolean;
  isSaving?: boolean;
  showSave?: boolean;
  onSave?: () => void;
}

export default function CmsSectionLayout({
  title,
  description,
  children,
  notice,
  isLoading = false,
  isSaving = false,
  showSave = true,
  onSave = () => {},
}: CmsSectionLayoutProps) {
  return (
    <div className="space-y-6">
      {notice}

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-2">
              <Globe className="w-3.5 h-3.5" />
              <span>Manajemen Konten Publik</span>
            </div>
            <h1 className="text-xl font-bold text-[#17211C] tracking-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#526158] mt-1">
              {description}
            </p>
          </div>

          <div className="text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Terhubung dengan CMS
            </span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#DCE3DE] p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-emerald-700 animate-spin" />
          <p className="text-xs text-stone-500">
            Mengambil data CMS...
          </p>
        </div>
      ) : (
        <>
          {children}

          {showSave && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 bg-white rounded-2xl border border-[#DCE3DE] shadow-xs">
              <div className="text-xs text-stone-500">
                Pastikan perubahan konten sudah sesuai sebelum dipublikasikan.
              </div>

              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 min-w-[180px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
