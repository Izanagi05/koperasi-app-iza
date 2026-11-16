/**
 * Helper untuk me-resolve URL gambar/storage agar selalu valid di browser,
 * baik saat menggunakan path relatif Laravel (/storage/...), URL absolut, atau Base64.
 */
export function resolveImageUrl(url?: string | null, fallback = "/assets/logo.png"): string {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  // Ambil origin backend dari VITE_API_BASE_URL (misal http://localhost:4080/api -> http://localhost:4080)
  const configuredApiUrl = (import.meta.env.VITE_API_BASE_URL || "").trim();
  let backendOrigin = "";

  if (configuredApiUrl.startsWith("http://") || configuredApiUrl.startsWith("https://")) {
    try {
      const parsed = new URL(configuredApiUrl);
      backendOrigin = parsed.origin;
    } catch {
      backendOrigin = configuredApiUrl.replace(/\/api\/?$/, "");
    }
  }

  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;

  // Jika path mengarah ke storage Laravel (/storage/...) dan backendOrigin diketahui, sambungkan ke origin backend
  if (cleanPath.startsWith("/storage/") && backendOrigin) {
    return `${backendOrigin}${cleanPath}`;
  }

  return cleanPath;
}
