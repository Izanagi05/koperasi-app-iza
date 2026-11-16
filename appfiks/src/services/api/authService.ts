import {
  apiRequest,
  setApiAccessToken,
  clearApiAccessToken,
} from "./client";

export interface AuthPengguna {
  id: number;
  name: string;
  email: string;
  role: string;
  anggota?: {
    id_anggota: number;
    nomor_anggota: string;
    nama_lengkap: string;
    status_keanggotaan: string;
    nomor_telepon?: string | null;
    email?: string | null;
    alamat?: string | null;
  } | null;
}

interface ApiResponse<T> {
  message: string;
  status: boolean;
  data: T;
}

interface LoginData {
  token: string;
  token_type?: string;
  expires_in?: number;
}

export interface UpdateProfileDto {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  avatar_url?: string;
  [key: string]: unknown;
}

export interface ChangePasswordDto {
  current_password: string;
  new_password: string;
  password?: string;
  password_confirmation?: string;
}
export interface RegisterAnggotaDto {
  nama_lengkap: string
  email: string
  password: string
  password_confirmation: string
  nik: string
  nomor_telepon: string
  alamat: string
  foto_ktp: File
}

export interface RegisterAnggotaResult {
  id_pengguna: number
  id_anggota: number
  nomor_registrasi: string
  nomor_rekening_simpanan: string
  nama_lengkap: string
  email: string
  foto_ktp: string
  status_keanggotaan: string
}

export interface RegisterAnggotaResponse {
  success: true
  message: string
  anggota: RegisterAnggotaResult
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAnggotaProfile(value: unknown): value is NonNullable<AuthPengguna["anggota"]> {
  if (!isRecord(value)) return false;
  const optionalString = (field: unknown) =>
    field === undefined || field === null || typeof field === "string";

  return (
    typeof value.id_anggota === "number" &&
    typeof value.nomor_anggota === "string" &&
    typeof value.nama_lengkap === "string" &&
    typeof value.status_keanggotaan === "string" &&
    optionalString(value.nomor_telepon) &&
    optionalString(value.email) &&
    optionalString(value.alamat)
  );
}

function isAuthPengguna(value: unknown): value is AuthPengguna {
  if (!isRecord(value)) return false;

  const anggotaProfileIsValid =
    !("anggota" in value) ||
    value.anggota === null ||
    isAnggotaProfile(value.anggota);

  return (
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    typeof value.role === "string" &&
    anggotaProfileIsValid
  );
}
function isRegisterAnggotaResult(
  value: unknown,
): value is RegisterAnggotaResult {
  if (!isRecord(value)) return false

  return (
    typeof value.id_pengguna === "number" &&
    typeof value.id_anggota === "number" &&
    typeof value.nomor_registrasi === "string" &&
    typeof value.nomor_rekening_simpanan === "string" &&
    typeof value.nama_lengkap === "string" &&
    typeof value.email === "string" &&
    typeof value.foto_ktp === "string" &&
    typeof value.status_keanggotaan === "string"
  )
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  token_type?: string;
  expires_in?: number;
}

export const authService = {
  async registerAnggota(
    data: RegisterAnggotaDto,
  ): Promise<RegisterAnggotaResponse> {
    const formData = new FormData()

    formData.append("nama_lengkap", data.nama_lengkap)
    formData.append("email", data.email)
    formData.append("password", data.password)
    formData.append("password_confirmation", data.password_confirmation)
    formData.append("nik", data.nik)
    formData.append("nomor_telepon", data.nomor_telepon)
    formData.append("alamat", data.alamat)
    formData.append("foto_ktp", data.foto_ktp)

    const response = await apiRequest<ApiResponse<unknown>>(
      "/auth/register-anggota",
      {
        method: "POST",
        body: formData,
      },
    )

    const dataResponse = isRecord(response.data)
      ? response.data
      : null

    const anggota = dataResponse?.anggota

    if (
      response.status !== true ||
      !isRegisterAnggotaResult(anggota)
    ) {
      throw new Error(
        response.message || "Respons registrasi anggota tidak valid.",
      )
    }

    return {
      success: true,
      message: response.message,
      anggota,
    }
  },
  async login(
    login: string,
    password: string,
  ): Promise<LoginResponse> {
    const response = await apiRequest<ApiResponse<unknown>>(
      "/auth/login",
      {
        method: "POST",
        body: { login, password },
      },
    );
    const data = isRecord(response.data) ? response.data : null;
    const token = data?.token;

    // Login hanya wajib menyediakan token. Profil/role tidak diambil dari
    // response login; sumber identitas yang tervalidasi adalah /auth/me.
    if (
      response.status !== true ||
      typeof token !== "string" ||
      !token.trim()
    ) {
      throw new Error(response.message || "Respons login dari server tidak valid.");
    }

    const tokenTypeValue = data?.token_type;
    const expiresInValue = data?.expires_in;
    const tokenType = typeof tokenTypeValue === "string" ? tokenTypeValue : undefined;
    const expiresIn = typeof expiresInValue === "number" ? expiresInValue : undefined;

    setApiAccessToken(token);

    return {
      success: true,
      message: response.message,
      token,
      token_type: tokenType,
      expires_in: expiresIn,
    };
  },

  async me() {
    // Parse envelope as unknown first so the UI does not trust an unchecked
    // cast if the backend returns a different response shape.
    const response = await apiRequest<ApiResponse<unknown>>("/auth/me");
    const data = isRecord(response.data) ? response.data : null;
    const pengguna = data?.user;

    if (response.status !== true || !isAuthPengguna(pengguna)) {
      throw new Error(response.message || "Respons profil dari server tidak valid.");
    }

    return {
      success: true as const,
      message: response.message,
      user: pengguna,
    };
  },

  async logout(): Promise<void> {
    // apiRequest snapshots the current bearer token into the request headers
    // before returning its promise. Clear local storage immediately so a slow
    // or failed logout request cannot leave a reusable client-side session.
    const request = apiRequest<ApiResponse<null>>("/auth/logout", {
      method: "POST",
    });
    clearApiAccessToken();

    try {
      await request;
    } finally {
      clearApiAccessToken();
    }
  },

  async updateProfile(data: UpdateProfileDto) {
    return apiRequest<ApiResponse<AuthPengguna>>("/auth/profile", {
      method: "PUT",
      body: data,
    });
  },

  async changePassword(data: ChangePasswordDto) {
    return apiRequest<ApiResponse<null>>("/auth/change-password", {
      method: "PUT",
      body: data,
    });
  },

  async refresh() {
    const response = await apiRequest<ApiResponse<LoginData>>("/auth/refresh", {
      method: "POST",
    });

    if (
      response.status !== true ||
      typeof response.data?.token !== "string" ||
      !response.data.token.trim()
    ) {
      throw new Error(response.message || "Respons refresh token dari server tidak valid.");
    }

    setApiAccessToken(response.data.token);
    return response;
  },
};