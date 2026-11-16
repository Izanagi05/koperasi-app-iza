import React, { useRef, useState } from "react";
import { Link as LinkIcon, Loader2, Trash2, Upload } from "lucide-react";
import { cmsApi } from "@/services/api/cmsApi";

const compressImageClient = (
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (file.type === "image/svg+xml" || file.type === "image/gif") {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new window.Image();
      img.onerror = () => resolve(e.target?.result as string);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        try {
          const testWebp = canvas.toDataURL("image/webp", quality);
          if (testWebp && testWebp.startsWith("data:image/webp")) {
            resolve(testWebp);
            return;
          }
        } catch {
          // ignore
        }

        const outputType =
          file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

export interface CmsImageUploaderProps {
  label: string;
  description?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  recommendation?: string;
  onResetDefault?: () => void;
  defaultLabel?: string;
  previewAspect?: "square" | "video" | "portrait" | "wide";
}

export const CmsImageUploader: React.FC<CmsImageUploaderProps> = ({
  label,
  description,
  value,
  onChange,
  placeholder = "https://images.unsplash.com/...",
  recommendation,
  onResetDefault,
  defaultLabel = "Reset Default",
  previewAspect = "video",
}) => {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [dragOver, setDragOver] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Mohon pilih file gambar yang valid (JPG, PNG, WebP, SVG)");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 15MB");
      return;
    }

    try {
      setIsCompressing(true);
      const maxDim = previewAspect === "square" ? 800 : 1600;

      try {
        const uploadRes = await cmsApi.uploadImage({
          image: file,
          folder: "cms",
          max_width: maxDim,
          quality: 80,
        });
        if (uploadRes?.success && uploadRes?.url) {
          onChange(uploadRes.url);
          return;
        }
      } catch (uploadErr) {
        console.warn("Server image upload fallback to local canvas:", uploadErr);
      }

      const compressedDataUrl = await compressImageClient(file, maxDim, 0.82);
      onChange(compressedDataUrl);
    } catch (err) {
      console.error("Kompresi gambar gagal, fallback:", err);
      const reader = new FileReader();
      reader.onload = (e) => {
        if (typeof e.target?.result === "string") {
          onChange(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressing(false);
    }
  };

  const aspectClass =
    previewAspect === "square"
      ? "aspect-square w-24 h-24"
      : previewAspect === "portrait"
        ? "aspect-[3/4] w-24 h-32"
        : previewAspect === "wide"
          ? "aspect-[16/9] w-36 h-20"
          : "aspect-video w-32 h-20";

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold text-stone-800">
            {label}
          </label>
          {description && (
            <p className="text-[11px] text-stone-500 mt-0.5">{description}</p>
          )}
        </div>

        <div className="inline-flex rounded-xl bg-stone-100 p-0.5 border border-stone-200 text-xs shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
              mode === "upload"
                ? "bg-white text-emerald-800 shadow-xs"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <Upload className="w-3 h-3" />
            <span>Unggah Foto</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
              mode === "url"
                ? "bg-white text-emerald-800 shadow-xs"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <LinkIcon className="w-3 h-3" />
            <span>Tautan URL</span>
          </button>
        </div>
      </div>

      {mode === "upload" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isCompressing) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!isCompressing && e.dataTransfer.files?.[0]) {
              handleFile(e.dataTransfer.files[0]);
            }
          }}
          onClick={() => !isCompressing && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all ${
            isCompressing
              ? "border-emerald-500 bg-emerald-50/50 cursor-wait"
              : dragOver
                ? "border-emerald-600 bg-emerald-50/70 scale-[0.99]"
                : "border-stone-300 bg-stone-50/60 hover:bg-stone-50 hover:border-emerald-500"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={isCompressing}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleFile(e.target.files[0]);
              }
            }}
          />
          {isCompressing ? (
            <div className="flex flex-col items-center gap-2 py-3 animate-pulse">
              <Loader2 className="w-7 h-7 text-emerald-700 animate-spin" />
              <div>
                <p className="text-xs font-bold text-stone-800">
                  Mengompresi & mengoptimalkan gambar...
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Menyesuaikan resolusi agar proses simpan dan respon web berlangsung instan
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100/70 text-emerald-800 flex items-center justify-center">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-stone-800">
                  Pilih file foto dari perangkat{" "}
                  <span className="text-stone-400 font-normal">atau seret ke sini</span>
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Mendukung PNG, JPG, JPEG, WebP, SVG (Maks. 15MB • Auto-kompresi cepat)
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-mono text-[#17211C] focus:outline-none focus:border-emerald-600"
          />
          <p className="text-[11px] text-stone-400">
            Tempel tautan URL gambar dari web hosting atau berkas publik
          </p>
        </div>
      )}

      {value && (
        <div className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
          <div
            className={`${aspectClass} rounded-lg overflow-hidden border border-stone-300 bg-white shrink-0 flex items-center justify-center shadow-2xs`}
          >
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=200&fit=crop";
              }}
            />
          </div>
          <div className="min-w-0 flex-1 text-xs w-full sm:w-auto">
            <div className="font-bold text-stone-800 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Foto Aktif Berhasil Dimuat</span>
            </div>
            <div className="text-[11px] text-stone-500 font-mono truncate max-w-xs sm:max-w-md mt-0.5">
              {value.startsWith("data:")
                ? "Foto Berkas Lokal (Data Base64)"
                : value}
            </div>
            {recommendation && (
              <p className="text-[10px] text-emerald-800 mt-1 font-medium">
                {recommendation}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {onResetDefault && (
              <button
                type="button"
                onClick={onResetDefault}
                className="px-2.5 py-1 text-[11px] font-bold text-stone-600 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                {defaultLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange("")}
              className="p-1.5 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
              title="Hapus Gambar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
