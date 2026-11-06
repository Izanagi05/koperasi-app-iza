import type { Pinjaman } from "../../types";
import { apiRequest } from "./client";
import type {
  PinjamanApprovalRecord,
  PinjamanApprovalStep,
  PinjamanDisbursement,
  PinjamanProduct,
  PinjamanRule,
  PinjamanPaymentDetail,
} from "../../types/cooperative-modules";

export interface CreatePinjamanApplicationDto {
  memberId: string;
  principalAmount: number;
  tenorMonths: number;
  purpose: string;
}

export interface SavePinjamanProductDto extends Omit<PinjamanProduct, "id"> {
  id?: string;
}

export interface SavePinjamanRuleDto extends Omit<PinjamanRule, "id"> {
  id?: string;
}

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const pinjamanApi = {
  listAll: async (): Promise<Pinjaman[]> => {
    try {
      const response = await apiRequest<Pinjaman[]>("/pinjaman");
      return response.data?.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pinjaman.");
    }
  },

  listForCurrentUser: async (): Promise<Pinjaman[]> => {
    try {
      const response = await apiRequest<Pinjaman[]>("/pinjaman");
      return response.data?.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pinjaman Anda.");
    }
  },

  get: async (pinjamanId: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<Pinjaman>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
      );
      return response.data?.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail pinjaman.");
    }
  },

  apply: async (data: CreatePinjamanApplicationDto): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>("/pinjaman", {
        method: "POST",
        body: data,
      });
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengajukan pinjaman.");
    }
  },

  review: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>(
        "/persetujuan-pinjaman",
        {
          method: "POST",
          body: { id_pinjaman: pinjamanId, notes },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal melakukan review pinjaman.");
    }
  },

  approve: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>(
        "/persetujuan-pinjaman",
        {
          method: "POST",
          body: { id_pinjaman: pinjamanId, notes },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyetujui pinjaman.");
    }
  },

  disburse: async (
    pinjamanId: string,
    data: { date: string; accountId?: string },
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>(
        "/pencairan-pinjaman",
        {
          method: "POST",
          body: { ...data, id_pinjaman: pinjamanId },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mencairkan pinjaman.");
    }
  },

  payInstallment: async (
    pinjamanId: string,
    data: {
      installmentId: string;
      amount?: number;
      date: string;
      method?: string;
    },
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>(
        "/pembayaran-pinjaman",
        {
          method: "POST",
          body: { ...data, id_pinjaman: pinjamanId },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memproses pembayaran angsuran.");
    }
  },

  extend: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<{ data: Pinjaman }>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
        {
          method: "PATCH",
          body: { notes },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperpanjang pinjaman.");
    }
  },

  listProducts: async (
    activeOnly = true,
  ): Promise<PinjamanProduct[]> => {
    try {
      const response = await apiRequest<{ data: PinjamanProduct[] }>(
        `/jenis-pinjaman?activeOnly=${activeOnly}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil produk pinjaman.");
    }
  },

  saveProduct: async (
    data: SavePinjamanProductDto,
  ): Promise<PinjamanProduct> => {
    try {
      const response = await apiRequest<{ data: PinjamanProduct }>(
        data.id
          ? `/jenis-pinjaman/${encodeURIComponent(data.id)}`
          : "/jenis-pinjaman",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan produk pinjaman.");
    }
  },

  listRules: async (query?: {
    loanProductId?: string;
    activeOnly?: boolean;
  }): Promise<PinjamanRule[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.loanProductId) {
        params.set("loanProductId", query.loanProductId);
      }

      if (query?.activeOnly !== undefined) {
        params.set("activeOnly", String(query.activeOnly));
      }

      const response = await apiRequest<{ data: PinjamanRule[] }>(
        `/loan-rules${params.toString() ? `?${params.toString()}` : ""}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan pinjaman.");
    }
  },

  saveRule: async (data: SavePinjamanRuleDto): Promise<PinjamanRule> => {
    try {
      const response = await apiRequest<{ data: PinjamanRule }>(
        data.id
          ? `/loan-rules/${encodeURIComponent(data.id)}`
          : "/loan-rules",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan pinjaman.");
    }
  },

  approvalSteps: async (
    pinjamanProductId: string,
  ): Promise<PinjamanApprovalStep[]> => {
    try {
      const response = await apiRequest<{ data: PinjamanApprovalStep[] }>(
        `/persetujuan-pinjaman?jenis_pinjaman=${encodeURIComponent(pinjamanProductId)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil alur persetujuan pinjaman.");
    }
  },

  approvalRecords: async (
    pinjamanId: string,
  ): Promise<PinjamanApprovalRecord[]> => {
    try {
      const response = await apiRequest<{ data: PinjamanApprovalRecord[] }>(
        `/persetujuan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil riwayat persetujuan pinjaman.");
    }
  },

  disbursements: async (
    pinjamanId: string,
  ): Promise<PinjamanDisbursement[]> => {
    try {
      const response = await apiRequest<{ data: PinjamanDisbursement[] }>(
        `/pencairan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pencairan pinjaman.");
    }
  },

  paymentDetails: async (
    paymentId: string,
  ): Promise<PinjamanPaymentDetail[]> => {
    try {
      const response = await apiRequest<{ data: PinjamanPaymentDetail[] }>(
        `/detail-pembayaran-pinjaman?id_pembayaran_pinjaman=${encodeURIComponent(paymentId)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail pembayaran pinjaman.");
    }
  },
};