import type { AsetItem } from "../../types/cooperative-reports";
import type {
  AssetDepreciation,
  FixedAsset,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export interface AssetListQuery {
  search?: string;
  status?: FixedAsset["status"];
}

export interface DepreciationQuery {
  assetId?: string;
  accountingPeriodId?: string;
  status?: AssetDepreciation["status"];
}

export interface CalculateDepreciationDto {
  accountingPeriodId: string;
  assetIds?: string[];
}

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const asetApi = {
  /** Asset master data for office equipment, not merchandise stock. */
  listAssets: async (
    query?: AssetListQuery,
  ): Promise<FixedAsset[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.search) params.set("search", query.search);
      if (query?.status) params.set("status", query.status);
 const response =  await apiRequest<FixedAsset[]>(
        `/inventaris-aset${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return response.data?.data
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data aset.");
    }
  },

  getAsset: async (id: string): Promise<FixedAsset> => {
    try {
      const response = await apiRequest<{ data: FixedAsset }>(
        `/inventaris-aset/${encodeURIComponent(id)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail aset.");
    }
  },

  createAsset: async (
    data: Omit<FixedAsset, "id">,
  ): Promise<FixedAsset> => {
    try {
      const response = await apiRequest<{ data: FixedAsset }>(
        "/inventaris-aset",
        {
          method: "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menambahkan aset.");
    }
  },

  updateAsset: async (
    id: string,
    data: Partial<FixedAsset>,
  ): Promise<FixedAsset> => {
    try {
      const response = await apiRequest<{ data: FixedAsset }>(
        `/inventaris-aset/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui data aset.");
    }
  },

  depreciations: async (
    query?: DepreciationQuery,
  ): Promise<AssetDepreciation[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.assetId) params.set("assetId", query.assetId);

      if (query?.accountingPeriodId) {
        params.set("accountingPeriodId", query.accountingPeriodId);
      }

      if (query?.status) params.set("status", query.status);
      const response = await apiRequest<AssetDepreciation[]>(
        `/penyusutan-aset${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return response.data?.data; 
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data penyusutan aset.");
    }
  },

  calculateDepreciation: async (
    data: CalculateDepreciationDto,
  ): Promise<AssetDepreciation[]> => {
    try {
      const response = await apiRequest<{ data: AssetDepreciation[] }>(
        "/penyusutan-aset",
        {
          method: "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menghitung penyusutan aset.");
    }
  },

  postDepreciation: async (
    depreciationId: string,
  ): Promise<AssetDepreciation> => {
    try {
      const response = await apiRequest<{ data: AssetDepreciation }>(
        `/penyusutan-aset/${encodeURIComponent(depreciationId)}`,
        {
          method: "PATCH",
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memposting penyusutan aset.");
    }
  },

  cancelDepreciation: async (
    depreciationId: string,
  ): Promise<AssetDepreciation> => {
    try {
      const response = await apiRequest<{ data: AssetDepreciation }>(
        `/penyusutan-aset/${encodeURIComponent(depreciationId)}`,
        { method: "DELETE" },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan draf penyusutan aset.");
    }
  },

  /** Report-ready rows matching the DAFTAR INVENTARIS spreadsheet columns. */
  registerReport: async (year: number): Promise<AsetItem[]> => {
    try {
      const response = await apiRequest<{ data: AsetItem[] }>(
        `/reports/inventory-register?year=${encodeURIComponent(String(year))}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil laporan daftar inventaris.");
    }
  },
};