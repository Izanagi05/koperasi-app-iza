import type { SimpananTransaksi, SimpananType } from "../../types";
import type {
  SimpananAccount,
  SimpananRule,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export interface SimpananListQuery {
  memberId?: string;
  type?: SimpananType;
  from?: string;
  to?: string;
}

interface ApiResponse<T> {
  data?: T | null;
}

interface ApiPaginatedData<T> {
  data?: T;
}

export interface SimpananAccountListQuery {
  memberId?: string;
  status?: SimpananAccount["status"];
}

export interface SimpananRuleListQuery {
  savingsTypeId?: string;
  activeOnly?: boolean;
}

export interface CreateSimpananTransaksiDto {
  memberId: string;
  type: SimpananType;
  amount: number;
  transactionDate: string;
  method?: "TUNAI" | "TRANSFER" | "QRIS";
  referenceNumber?: string;
  notes?: string;
}

export interface AnggotaSimpananSummary {
  pokok: number;
  wajib: number;
  total: number;
}

export type SaveSimpananRuleDto = Omit<SimpananRule, "id"> & {
  id?: string;
};

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const simpananApi = {
  list: async (
    query?: SimpananListQuery,
  ): Promise<SimpananTransaksi[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.memberId) params.set("memberId", query.memberId);
      if (query?.type) params.set("type", query.type);
      if (query?.from) params.set("from", query.from);
      if (query?.to) params.set("to", query.to);
      const response = await apiRequest<
        ApiResponse<ApiPaginatedData<SimpananTransaksi[]>>
      >(
        `/transaksi-simpanan${params.toString() ? `?${params.toString()}` : ""}`,
      );
      const transaksi = response.data?.data;

      if (transaksi === undefined) {
        throw new Error("Respons data transaksi simpanan dari server tidak valid.");
      }

      return transaksi;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data transaksi simpanan.");
    }
  },

  create: async (
    data: CreateSimpananTransaksiDto,
  ): Promise<SimpananTransaksi> => {
    try {
      const response = await apiRequest<ApiResponse<SimpananTransaksi>>(
        "/transaksi-simpanan",
        {
          method: "POST",
          body: data,
        },
      );
      const transaksi = response.data?.data;

      if (transaksi === undefined) {
        throw new Error("Respons data transaksi simpanan dari server tidak valid.");
      }

      return transaksi;
    } catch (error) {
      handleServiceError(error, "Gagal membuat transaksi simpanan.");
    }
  },

  getMemberSummary: async (
    anggotaId: string,
  ): Promise<AnggotaSimpananSummary> => {
    try {
      const response = await apiRequest<
        ApiResponse<ApiPaginatedData<AnggotaSimpananSummary>>
      >(
        `/simpanan?id_anggota=${encodeURIComponent(anggotaId)}`,
      );
      const ringkasan = response.data?.data;

      if (ringkasan === undefined) {
        throw new Error("Respons ringkasan simpanan dari server tidak valid.");
      }

      return ringkasan;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil ringkasan simpanan anggota.");
    }
  },

  listAccounts: async (
    query?: SimpananAccountListQuery,
  ): Promise<SimpananAccount[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.memberId) params.set("memberId", query.memberId);
      if (query?.status) params.set("status", query.status);

      const response = await apiRequest<
        ApiResponse<ApiPaginatedData<SimpananAccount[]>>
      >(
        `/simpanan${params.toString() ? `?${params.toString()}` : ""}`,
      );
      const rekening = response.data?.data;

      if (rekening === undefined) {
        throw new Error("Respons data rekening simpanan dari server tidak valid.");
      }

      return rekening;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data rekening simpanan.");
    }
  },

  listRules: async (
    query?: SimpananRuleListQuery,
  ): Promise<SimpananRule[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.savingsTypeId) {
        params.set("savingsTypeId", query.savingsTypeId);
      }

      if (query?.activeOnly !== undefined) {
        params.set("activeOnly", String(query.activeOnly));
      }

      const response = await apiRequest<{ data: SimpananRule[] }>(
        `/savings/rules${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan simpanan.");
    }
  },

  saveRule: async (
    data: SaveSimpananRuleDto,
  ): Promise<SimpananRule> => {
    try {
      const response = await apiRequest<{ data: SimpananRule }>(
        data.id
          ? `/savings/rules/${encodeURIComponent(data.id)}`
          : "/savings/rules",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan simpanan.");
    }
  },
};