/**
 * Safely unpacks arrays from various backend response formats:
 * - standard arrays: `[ ... ]`
 * - direct envelope: `{ data: [ ... ] }`
 * - Laravel LengthAwarePaginator envelope: `{ data: { data: [ ... ], current_page: 1, ... } }`
 * - items envelope: `{ items: [ ... ] }`
 * - undefined, null, or non-array returns empty array `[]`
 */
export function ensureArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) {
      return obj.data as T[];
    }
    if (
      obj.data &&
      typeof obj.data === "object" &&
      Array.isArray((obj.data as Record<string, unknown>).data)
    ) {
      return (obj.data as Record<string, unknown>).data as T[];
    }
    if (Array.isArray(obj.items)) {
      return obj.items as T[];
    }
  }
  return [];
}
