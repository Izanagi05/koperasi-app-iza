
import { useRef, useState } from "react";
import { Image, Link as LinkIcon, Loader2, Upload } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { unggahGambarCms } from "@/store/slices/cmsSlice";

interface CmsImageUploaderProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  folder: "cms" | "branding" | "hero" | "about" | "gallery" | "officers";
  maxWidth?: number;
  previewAspect?: "square" | "portrait" | "wide";
  description?: string;
}

export default function CmsImageUploader({
  label,
  value,
  onChange,
  folder,
  maxWidth = 1600,
  previewAspect = "wide",
  description,
}: CmsImageUploaderProps) {
  const dispatch = useAppDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 15MB.");
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const result = await dispatch(
        unggahGambarCms({
          image: file,
          folder,
          max_width: maxWidth,
          quality: 80,
        }),
      ).unwrap();

      onChange(result.url);
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Gagal mengunggah gambar.",
      );
    } finally {
      setIsUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const aspectClass =
    previewAspect === "square"
      ? "aspect-square w-24"
      : previewAspect === "portrait"
        ? "aspect-[3/4] w-28"
        : "aspect-video w-36";

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold text-[#17211C]">
            {label}
          </label>

          {description && (
            <p className="text-[11px] text-stone-500 mt-0.5">
              {description}
            </p>
          )}
        </div>

        <div className="inline-flex rounded-xl bg-stone-100 p-0.5 border border-stone-200 text-xs">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors ${
              mode === "upload"
                ? "bg-white text-emerald-800 shadow-xs"
                : "text-stone-500"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Unggah
          </button>

          <button
            type="button"
            onClick={() => setMode("url")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-colors ${
              mode === "url"
                ? "bg-white text-emerald-800 shadow-xs"
                : "text-stone-500"
            }`}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            URL
          </button>
        </div>
      </div>

      {mode === "upload" ? (
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-5 text-center transition-colors ${
            isUploading
              ? "border-emerald-500 bg-emerald-50 cursor-wait"
              : "border-stone-300 bg-stone-50 hover:border-emerald-500 cursor-pointer"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            disabled={isUploading}
            onChange={(event) => {
              handleUpload(event.target.files?.[0]);
            }}
          />

          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
              <p className="text-xs font-semibold text-stone-700">
                Mengunggah dan mengompresi gambar...
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold text-stone-800">
                Pilih gambar atau seret ke sini
              </p>
              <p className="text-[11px] text-stone-500">
                JPG, PNG, WebP, GIF. Maksimal 15MB.
              </p>
            </div>
          )}
        </div>
      ) : (
        <input
          type="url"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://... atau /assets/gambar.png"
          className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-mono focus:outline-none focus:border-[#075D20]"
        />
      )}

      {error && (
        <p className="text-xs text-rose-600">{error}</p>
      )}

      {value && (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200">
          <div
            className={`${aspectClass} rounded-lg overflow-hidden border border-stone-300 bg-white shrink-0`}
          >
            <img
              src={value}
              alt="Preview gambar CMS"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Image className="w-3.5 h-3.5" />
              Gambar terpilih
            </div>
            <p className="text-[10px] text-stone-500 font-mono truncate mt-1">
              {value}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-800"
          >
            Hapus
          </button>
        </div>
      )}
    </div>
  );
}
