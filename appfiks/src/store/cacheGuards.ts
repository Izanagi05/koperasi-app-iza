/**
 * Helper untuk mengecek kesegaran cache Redux (Data Freshness Guard).
 * Mencegah duplikasi fetch ke backend ketika komponen me-mount ulang dalam window waktu singkat.
 */
export const DEFAULT_DATA_FRESHNESS_MS = 30_000; // 30 detik
export const MASTER_DATA_FRESHNESS_MS = 300_000; // 5 menit

export function isCacheFresh(
  lastFetched: number | null | undefined,
  maxAgeMs = DEFAULT_DATA_FRESHNESS_MS,
): boolean {
  if (!lastFetched) return false;
  return Date.now() - lastFetched < maxAgeMs;
}
