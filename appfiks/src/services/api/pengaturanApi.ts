import { apiRequest } from "./client";

export interface SystemSettingItem {
  id_pengaturan: number;
  kunci_pengaturan: string;
  nilai_pengaturan: string | null;
  tipe_nilai: "teks" | "angka" | "boolean" | "json" | string;
  deskripsi: string | null;
  diperbarui_oleh?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface LevelSimpananRule {
  level: number;
  batas_simpanan_pokok: number;
  label: string;
  deskripsi: string;
}

interface ApiResponse<T> {
  message?: string;
  status?: boolean;
  data: T;
  error?: string | null;
}

interface PaginatedData<T> {
  data: T[];
  current_page?: number;
  total?: number;
}

export const pengaturanApi = {
  list: async (perPage = 100): Promise<SystemSettingItem[]> => {
    const response = await apiRequest<ApiResponse<PaginatedData<SystemSettingItem>>>(
      `/pengaturan-sistem?per_page=${perPage}`
    );
    return response.data?.data ?? [];
  },

  getByKey: async (key: string): Promise<SystemSettingItem> => {
    const response = await apiRequest<ApiResponse<SystemSettingItem>>(
      `/pengaturan-sistem/kunci/${key}`
    );
    return response.data;
  },

  update: async (
    id: number,
    payload: {
      kunci_pengaturan?: string;
      nilai_pengaturan?: string | number | boolean | object | null;
      tipe_nilai?: string;
      deskripsi?: string;
    }
  ): Promise<SystemSettingItem> => {
    const response = await apiRequest<ApiResponse<SystemSettingItem>>(
      `/pengaturan-sistem/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
    return response.data;
  },

  batchUpdate: async (
    settings: Array<{
      kunci_pengaturan: string;
      nilai_pengaturan?: string | number | boolean | object | null;
      tipe_nilai?: string;
      deskripsi?: string;
    }>
  ): Promise<SystemSettingItem[]> => {
    const response = await apiRequest<ApiResponse<SystemSettingItem[]>>(
      "/pengaturan-sistem/batch",
      {
        method: "PUT",
        body: JSON.stringify({ settings }),
      }
    );
    return response.data;
  },
};
