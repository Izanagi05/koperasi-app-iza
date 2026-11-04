export type ValidationErrors = Record<string, string[]>;

export interface ApiErrorBody {
  message?: string;
  code?: string;
  errors?: ValidationErrors;
}
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: ValidationErrors;
  constructor(
    status: number,
    body: ApiErrorBody = {},
    fallbackMessage = "Terjadi kesalahan pada server.",
  ) {
    super(body.message?.trim() || fallbackMessage);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.details = body.errors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
  get isValidationError(): boolean {
    return this.status === 422 || Boolean(this.details);
  }
  get isUnauthorized(): boolean {
    return this.status === 401;
  }
  get isForbidden(): boolean {
    return this.status === 403;
  }
}

// ============================================================
// API CONFIGURATION
// ============================================================

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

const API_BASE_URL = (configuredBaseUrl || "/api").replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "koperasi_access_token";

// ============================================================
// JWT TOKEN MANAGEMENT
// ============================================================

/**
 * Mendapatkan localStorage secara aman.
 *
 * Mendukung aplikasi browser Vite dan menghindari error
 * apabila kode dijalankan pada lingkungan tanpa window.
 */
function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Membaca JWT dari localStorage.
 *
 * Token yang tersimpan belum tentu valid atau belum kedaluwarsa.
 * Validasi sesi tetap dilakukan oleh backend melalui /auth/me.
 */
function readStoredToken(): string | null {
  const storage = getLocalStorage();

  if (!storage) {
    return null;
  }

  try {
    const token = storage.getItem(TOKEN_STORAGE_KEY);

    return token?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Token aktif untuk request API.
 *
 * Saat aplikasi dimuat ulang, token dipulihkan dari localStorage.
 */
let accessToken: string | null = readStoredToken();

/**
 * Menyimpan JWT ke memori dan localStorage.
 *
 * Dipanggil setelah login berhasil atau ketika token diperbarui.
 */
export function setApiAccessToken(token: string | null): void {
  const normalizedToken = token?.trim() || null;

  // Simpan token aktif di memori.
  accessToken = normalizedToken;

  const storage = getLocalStorage();

  if (!storage) {
    return;
  }

  try {
    if (normalizedToken) {
      storage.setItem(TOKEN_STORAGE_KEY, normalizedToken);
    } else {
      storage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Token tetap tersedia di memori untuk sesi browser ini.
    // Jika storage gagal, token tidak dapat dipastikan bertahan
    // setelah halaman dimuat ulang.
  }
}

/**
 * Menghapus JWT dari memori dan localStorage.
 *
 * Dipanggil ketika logout atau ketika sesi dinyatakan tidak valid.
 */
export function clearApiAccessToken(): void {
  // Bersihkan token aktif terlebih dahulu.
  accessToken = null;

  const storage = getLocalStorage();

  if (!storage) {
    return;
  }

  try {
    storage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Token di memori tetap dibersihkan meskipun storage gagal.
  }
}

/**
 * Mendapatkan JWT yang saat ini aktif.
 */
export function getApiAccessToken(): string | null {
  return accessToken;
}

// ============================================================
// REQUEST TYPES
// ============================================================

export interface ApiRequestOptions
  extends Omit<RequestInit, "body"> {
  body?: unknown;
}

type UnknownRecord = Record<string, unknown>;

// ============================================================
// TYPE GUARDS
// ============================================================

function isRecord(value: unknown): value is UnknownRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function getFirstString(
  ...values: unknown[]
): string | undefined {
  return values.find(isNonEmptyString) as string | undefined;
}

// ============================================================
// API ERROR NORMALIZATION
// ============================================================

/**
 * Menormalisasi error field dari backend.
 *
 * Mendukung:
 * { email: ["Email tidak valid"] }
 *
 * dan:
 * { email: "Email tidak valid" }
 */
function normalizeValidationErrors(
  value: unknown,
): ValidationErrors | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const normalized: ValidationErrors = {};

  for (const [field, messages] of Object.entries(value)) {
    if (typeof messages === "string" && messages.trim()) {
      normalized[field] = [messages];
      continue;
    }

    if (Array.isArray(messages)) {
      const validMessages = messages.filter(
        (message): message is string =>
          typeof message === "string" &&
          message.trim().length > 0,
      );

      if (validMessages.length > 0) {
        normalized[field] = validMessages;
      }
    }
  }

  return Object.keys(normalized).length > 0
    ? normalized
    : undefined;
}

/**
 * Menormalisasi beberapa format error backend.
 *
 * Mendukung:
 * { message, code, errors }
 * { error: { message, code, errors } }
 * { error: "Pesan error" }
 * { detail: "Pesan error" }
 */
function normalizeApiErrorBody(
  value: unknown,
): ApiErrorBody {
  const root = isRecord(value) ? value : {};

  const nestedError = isRecord(root.error)
    ? root.error
    : {};

  const errorMessage =
    typeof root.error === "string"
      ? root.error
      : undefined;

  const rawErrors =
    root.errors ??
    root.details ??
    nestedError.errors ??
    nestedError.details;

  const rawMessage = getFirstString(
    root.message,
    nestedError.message,
    errorMessage,
    root.detail,
    typeof value === "string" ? value : undefined,
  );

  // Hindari menampilkan halaman error HTML sebagai pesan API.
  const message =
    rawMessage &&
    !/^\s*(?:<!doctype html|<html[\s>])/i.test(rawMessage)
      ? rawMessage.trim().slice(0, 500)
      : undefined;

  const code = getFirstString(
    root.code,
    nestedError.code,
  );

  return {
    message,
    code,
    errors: normalizeValidationErrors(rawErrors),
  };
}

/**
 * Pesan error default berdasarkan HTTP status.
 */
function getFallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return "Permintaan tidak valid.";

    case 401:
      return "Sesi tidak valid atau telah berakhir.";

    case 403:
      return "Kamu tidak memiliki izin untuk melakukan tindakan ini.";

    case 404:
      return "Data atau endpoint yang diminta tidak ditemukan.";

    case 409:
      return "Permintaan bertentangan dengan kondisi data saat ini.";

    case 422:
      return "Data yang dikirim tidak valid. Periksa kembali input kamu.";

    case 429:
      return "Terlalu banyak permintaan. Silakan coba kembali.";

    default:
      if (status >= 500) {
        return "Terjadi gangguan pada server. Silakan coba kembali.";
      }

      if (status === 0) {
        return "Tidak dapat terhubung ke server.";
      }

      return `Permintaan API gagal (HTTP ${status}).`;
  }
}

// ============================================================
// REQUEST BODY HELPERS
// ============================================================

/**
 * Mendeteksi tipe body yang dapat dikirim langsung oleh fetch.
 */
function isBodyInit(value: unknown): value is BodyInit {
  if (typeof value === "string") {
    return true;
  }

  if (
    typeof FormData !== "undefined" &&
    value instanceof FormData
  ) {
    return true;
  }

  if (
    typeof Blob !== "undefined" &&
    value instanceof Blob
  ) {
    return true;
  }

  if (
    typeof URLSearchParams !== "undefined" &&
    value instanceof URLSearchParams
  ) {
    return true;
  }

  if (
    typeof ArrayBuffer !== "undefined" &&
    value instanceof ArrayBuffer
  ) {
    return true;
  }

  if (
    typeof ArrayBuffer !== "undefined" &&
    ArrayBuffer.isView(value)
  ) {
    return true;
  }

  if (
    typeof ReadableStream !== "undefined" &&
    value instanceof ReadableStream
  ) {
    return true;
  }

  return false;
}

/**
 * Membaca response body satu kali.
 *
 * Mendukung JSON, plain text, dan HTTP 204/205.
 */
async function readResponseBody(
  response: Response,
): Promise<unknown> {
  if (
    response.status === 204 ||
    response.status === 205
  ) {
    return undefined;
  }

  const text = await response.text();

  if (!text.trim()) {
    return undefined;
  }

  const contentType = (
    response.headers.get("content-type") || ""
  ).toLowerCase();

  const firstCharacter = text.trimStart()[0];

  const looksLikeJson =
    contentType.includes("json") ||
    firstCharacter === "{" ||
    firstCharacter === "[";

  if (looksLikeJson) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      // Pertahankan teks ketika respons JSON tidak valid.
      return text;
    }
  }

  return text;
}

// ============================================================
// MAIN API CLIENT
// ============================================================

/**
 * HTTP client utama.
 *
 * Fitur:
 * - Authorization Bearer otomatis.
 * - JWT dipulihkan dari localStorage ketika modul dimuat.
 * - Body object otomatis diubah menjadi JSON.
 * - FormData tidak dipaksa menggunakan Content-Type JSON.
 * - Mendukung JSON, plain text, dan HTTP 204/205.
 * - Error HTTP dinormalisasi menjadi ApiError.
 * - Mendukung AbortSignal dan opsi RequestInit lainnya.
 *
 * Catatan:
 * Keberadaan token di frontend tidak membuktikan bahwa token
 * masih valid. Backend tetap harus memvalidasi JWT.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body: requestBody,
    headers: requestHeaders,
    ...requestOptions
  } = options;

  const headers = new Headers(requestHeaders);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  // Token ditambahkan secara otomatis jika belum ditentukan
  // secara eksplisit melalui options.headers.
  if (
    accessToken &&
    !headers.has("Authorization")
  ) {
    headers.set(
      "Authorization",
      `Bearer ${accessToken}`,
    );
  }

  // ----------------------------------------------------------
  // REQUEST BODY
  // ----------------------------------------------------------

  let body: BodyInit | undefined;

  if (requestBody !== undefined) {
    if (typeof requestBody === "string") {
      // Mempertahankan kompatibilitas dengan JSON.stringify().
      body = requestBody;

      if (!headers.has("Content-Type")) {
        headers.set(
          "Content-Type",
          "application/json",
        );
      }
    } else if (isBodyInit(requestBody)) {
      body = requestBody;

      // Untuk FormData, biarkan browser menentukan multipart
      // boundary secara otomatis.
    } else {
      body = JSON.stringify(requestBody);

      if (!headers.has("Content-Type")) {
        headers.set(
          "Content-Type",
          "application/json",
        );
      }
    }
  }

  // ----------------------------------------------------------
  // REQUEST URL
  // ----------------------------------------------------------

  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const url = `${API_BASE_URL}${normalizedPath}`;

  // ----------------------------------------------------------
  // SEND REQUEST
  // ----------------------------------------------------------

  let response: Response;

  try {
    response = await fetch(url, {
      ...requestOptions,
      headers,
      body,
    });
  } catch (error: unknown) {
    // Jangan mengubah pembatalan request menjadi network error.
    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      throw error;
    }

    throw new ApiError(
      0,
      {
        code: "NETWORK_ERROR",
      },
      "Tidak dapat terhubung ke server. Periksa koneksi atau status backend.",
    );
  }

  // ----------------------------------------------------------
  // READ RESPONSE
  // ----------------------------------------------------------

  const result = await readResponseBody(response);

  // ----------------------------------------------------------
  // HANDLE HTTP ERRORS
  // ----------------------------------------------------------

  if (
    response.status === 401 &&
    normalizedPath !== "/auth/login" &&
    normalizedPath !== "/auth/logout"
  ) {
    // Jika token kedaluwarsa saat aplikasi sedang digunakan, hapus token dan
    // beri tahu bootstrap agar Redux ikut membersihkan identitas pengguna.
    clearApiAccessToken();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("koperasi:unauthorized"));
    }
  }

  if (!response.ok) {
    const errorBody = normalizeApiErrorBody(result);

    throw new ApiError(
      response.status,
      errorBody,
      getFallbackMessage(response.status),
    );
  }

  // ----------------------------------------------------------
  // RETURN RESULT
  // ----------------------------------------------------------

  return result as T;
}