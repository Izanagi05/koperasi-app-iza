import {
  apiRequest,
  setApiAccessToken,
  clearApiAccessToken,
} from "./client";

export interface AuthUser {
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
  token_type: string;
  expires_in: number;
  user: AuthUser;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  token_type: string;
  expires_in: number;
  user: AuthUser;
}

export const authService = {
  async login(
    login: string,
    password: string,
  ): Promise<LoginResponse> {
    const response = await apiRequest<ApiResponse<LoginData>>(
      "/auth/login",
      {
        method: "POST",
        body: { login, password },
      },
    );

    if (
      response.status !== true ||
      !response.data?.token ||
      !response.data.user
    ) {
      throw new Error(response.message || "Login gagal.");
    }

    const { token, token_type, expires_in, user } = response.data;

    setApiAccessToken(token);

    return {
      success: true,
      message: response.message,
      token,
      token_type,
      expires_in,
      user,
    };
  },

  async me() {
    const response = await apiRequest<
      ApiResponse<{ user: AuthUser }>
    >("/auth/me");

    if (response.status !== true || !response.data?.user) {
      throw new Error(response.message || "Gagal mengambil profil.");
    }

    return {
      success: true as const,
      message: response.message,
      user: response.data.user,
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
};