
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
      return await apiRequest<Pinjaman>("/pinjaman", {
        method: "POST",
        body: data,
      });
    } catch (error) {
      handleServiceError(error, "Gagal mengajukan pinjaman.");
    }
  },

  review: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      return await apiRequest<Pinjaman>(
        "/persetujuan-pinjaman",
        {
          method: "POST",
          body: { id_pinjaman: pinjamanId, notes },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal melakukan review pinjaman.");
    }
  },

  approve: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      return await apiRequest<Pinjaman>(
        "/persetujuan-pinjaman",
        {
          method: "POST",
          body: { id_pinjaman: pinjamanId, notes },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menyetujui pinjaman.");
    }
  },

  disburse: async (
    pinjamanId: string,
    data: { date: string; accountId?: string },
  ): Promise<Pinjaman> => {
    try {
      return await apiRequest<Pinjaman>(
        "/pencairan-pinjaman",
        {
          method: "POST",
          body: { ...data, id_pinjaman: pinjamanId },
        },
      );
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
      return await apiRequest<Pinjaman>(
        "/pembayaran-pinjaman",
        {
          method: "POST",
          body: { ...data, id_pinjaman: pinjamanId },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal memproses pembayaran angsuran.");
    }
  },

  extend: async (pinjamanId: string, notes?: string): Promise<Pinjaman> => {
    try {
      return await apiRequest<Pinjaman>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
        {
          method: "PATCH",
          body: { notes },
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal memperpanjang pinjaman.");
    }
  },

  listProducts: async (
    activeOnly = true,
  ): Promise<PinjamanProduct[]> => {
    try {
      return await apiRequest<PinjamanProduct[]>(
        `/jenis-pinjaman?activeOnly=${activeOnly}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil produk pinjaman.");
    }
  },

  saveProduct: async (
    data: SavePinjamanProductDto,
  ): Promise<PinjamanProduct> => {
    try {
      return await apiRequest<PinjamanProduct>(
        data.id
          ? `/jenis-pinjaman/${encodeURIComponent(data.id)}`
          : "/jenis-pinjaman",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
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

      return await apiRequest<PinjamanRule[]>(
        `/loan-rules${params.toString() ? `?${params.toString()}` : ""}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan pinjaman.");
    }
  },

  saveRule: async (data: SavePinjamanRuleDto): Promise<PinjamanRule> => {
    try {
      return await apiRequest<PinjamanRule>(
        data.id
          ? `/loan-rules/${encodeURIComponent(data.id)}`
          : "/loan-rules",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan pinjaman.");
    }
  },

  approvalSteps: async (
    pinjamanProductId: string,
  ): Promise<PinjamanApprovalStep[]> => {
    try {
      return await apiRequest<PinjamanApprovalStep[]>(
        `/persetujuan-pinjaman?jenis_pinjaman=${encodeURIComponent(pinjamanProductId)}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil alur persetujuan pinjaman.");
    }
  },

  approvalRecords: async (
    pinjamanId: string,
  ): Promise<PinjamanApprovalRecord[]> => {
    try {
      return await apiRequest<PinjamanApprovalRecord[]>(
        `/persetujuan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil riwayat persetujuan pinjaman.");
    }
  },

  disbursements: async (
    pinjamanId: string,
  ): Promise<PinjamanDisbursement[]> => {
    try {
      return await apiRequest<PinjamanDisbursement[]>(
        `/pencairan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pencairan pinjaman.");
    }
  },

  paymentDetails: async (
    paymentId: string,
  ): Promise<PinjamanPaymentDetail[]> => {
    try {
      return await apiRequest<PinjamanPaymentDetail[]>(
        `/detail-pembayaran-pinjaman?id_pembayaran_pinjaman=${encodeURIComponent(paymentId)}`,
      );
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail pembayaran pinjaman.");
    }
  },
};
