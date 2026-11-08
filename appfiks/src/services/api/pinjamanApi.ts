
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

export type SkemaPembayaranPinjaman = "tetap" | "bebas";

export interface CreatePinjamanApplicationDto {
  id_jenis_pinjaman: number;
  skema_pembayaran: SkemaPembayaranPinjaman;
  jumlah_pokok_pengajuan: number;
  tenor_bulan_diajukan: number;
  tujuan?: string | null;
}

export interface CreatePinjamanByPengurusDto
  extends CreatePinjamanApplicationDto {
  id_anggota: number;
}

export interface UpdatePinjamanApplicationDto {
  id_jenis_pinjaman?: number;
  skema_pembayaran?: SkemaPembayaranPinjaman;
  jumlah_pokok_pengajuan?: number;
  tenor_bulan_diajukan?: number;
  tujuan?: string | null;
}

export interface ApprovePinjamanDto {
  jumlah_pokok_disetujui?: number;
  tenor_bulan_disetujui?: number;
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

function getResponseData<T>(response: unknown): T {
  if (!response || typeof response !== "object") {
    return response as T;
  }

  const payload = response as Record<string, unknown>;
  if ("data" in payload) {
    const data = payload.data; 
    if (
      data &&
      typeof data === "object" &&
      "data" in data
    ) {
      return (data as { data: T }).data;
    }
    return data as T;
  }
  return response as T;
}

/**
 * Mengambil array dari response biasa maupun Laravel paginator.
 *
 * Response paginator Laravel:
 * {
 *   current_page: 1,
 *   data: [],
 *   last_page: 1,
 *   total: 0
 * }
 */
function getResponseList<T>(response: unknown): T[] {
  const payload = getResponseData<
    T[] | {
      data?: T[];
    }
  >(response);

  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }

  return [];
}

export const pinjamanApi = {
  /**
   * ============================================================
   * DATA PINJAMAN
   * ============================================================
   */

  listAll: async (): Promise<Pinjaman[]> => {
    try {
      const response = await apiRequest<unknown>(
        "/pinjaman?per_page=100",
      );

      return getResponseList<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pinjaman.");
    }
  },

  listForCurrentUser: async (): Promise<Pinjaman[]> => {
    try {
      const response = await apiRequest<unknown>(
        "/pinjaman?per_page=100",
      );

      return getResponseList<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pinjaman Anda.");
    }
  },

  get: async (pinjamanId: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail pinjaman.");
    }
  },

  /**
   * ============================================================
   * PENGAJUAN PINJAMAN
   * ============================================================
   */

  /**
   * Pengajuan pinjaman dari anggota.
   *
   * POST /pinjaman/storeDariAnggota
   *
   * id_anggota tidak dikirim karena backend
   * mengambilnya melalui user->anggota.
   */
  apply: async (
    data: CreatePinjamanApplicationDto,
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        "/pinjaman/storeDariAnggota",
        {
          method: "POST",
          body: data,
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengajukan pinjaman.");
    }
  },

  /**
   * Pengajuan pinjaman yang diinput pengurus.
   *
   * POST /pinjaman/storeDariPengurus
   *
   * id_anggota wajib dikirim oleh pengurus.
   */
  storeDariPengurus: async (
    data: CreatePinjamanByPengurusDto,
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        "/pinjaman/storeDariPengurus",
        {
          method: "POST",
          body: data,
        },
      );
      console.log('dataa api ',response)
      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal membuat pengajuan pinjaman.");
    }
  },

  /**
   * Memperbarui data pengajuan pinjaman.
   *
   * PUT /pinjaman/{id_pinjaman}
   */
  update: async (
    pinjamanId: string,
    data: UpdatePinjamanApplicationDto,
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
        {
          method: "PUT",
          body: data,
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui pengajuan pinjaman.");
    }
  },

  /**
   * Menghapus pengajuan yang belum diproses.
   *
   * DELETE /pinjaman/{id_pinjaman}
   */
  remove: async (pinjamanId: string): Promise<void> => {
    try {
      await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
        {
          method: "DELETE",
        },
      );
    } catch (error) {
      handleServiceError(error, "Gagal menghapus data pinjaman.");
    }
  },

  /**
   * ============================================================
   * PERSETUJUAN PINJAMAN
   * ============================================================
   */

  /**
   * Persetujuan pinjaman dua tahap.
   *
   * PATCH /pinjaman/{id_pinjaman}/setujui
   *
   * Bendahara: mencatat persetujuan pertama.
   * Ketua: mencatat persetujuan kedua.
   */
  approve: async (
    pinjamanId: string,
    data: ApprovePinjamanDto = {},
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}/setujui`,
        {
          method: "PATCH",
          body: data,
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal menyetujui pinjaman.");
    }
  },

  /**
   * Menolak pengajuan pinjaman.
   *
   * PATCH /pinjaman/{id_pinjaman}/tolak
   */
  reject: async (pinjamanId: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}/tolak`,
        {
          method: "PATCH",
          body: {},
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal menolak pengajuan pinjaman.");
    }
  },

  /**
   * Membatalkan pengajuan pinjaman.
   *
   * PATCH /pinjaman/{id_pinjaman}/batal
   */
  cancel: async (pinjamanId: string): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}/batal`,
        {
          method: "PATCH",
          body: {},
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal membatalkan pengajuan pinjaman.");
    }
  },

  /**
   * ============================================================
   * PENCAIRAN DAN PEMBAYARAN
   * ============================================================
   *
   * Endpoint berikut dipertahankan dari service sebelumnya.
   * Sesuaikan dengan route pencairan/pembayaran yang digunakan
   * pada modul tersebut.
   */

  disburse: async (
    pinjamanId: string,
    data: {
      date: string;
      accountId?: string;
    },
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        "/pencairan-pinjaman",
        {
          method: "POST",
          body: {
            ...data,
            id_pinjaman: pinjamanId,
          },
        },
      );

      return getResponseData<Pinjaman>(response);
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
      const response = await apiRequest<unknown>(
        "/pembayaran-pinjaman",
        {
          method: "POST",
          body: {
            ...data,
            id_pinjaman: pinjamanId,
          },
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal memproses pembayaran angsuran.");
    }
  },

  extend: async (
    pinjamanId: string,
    notes?: string,
  ): Promise<Pinjaman> => {
    try {
      const response = await apiRequest<unknown>(
        `/pinjaman/${encodeURIComponent(pinjamanId)}`,
        {
          method: "PATCH",
          body: {
            notes,
          },
        },
      );

      return getResponseData<Pinjaman>(response);
    } catch (error) {
      handleServiceError(error, "Gagal memperpanjang pinjaman.");
    }
  },

  /**
   * ============================================================
   * JENIS PINJAMAN / PRODUK
   * ============================================================
   */

  listProducts: async (
    activeOnly = true,
  ): Promise<PinjamanProduct[]> => {
    try {
      const response = await apiRequest<unknown>(
        `/jenis-pinjaman?activeOnly=${activeOnly}`,
      );

      return getResponseList<PinjamanProduct>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil produk pinjaman.");
    }
  },

  saveProduct: async (
    data: SavePinjamanProductDto,
  ): Promise<PinjamanProduct> => {
    try {
      const response = await apiRequest<unknown>(
        data.id
          ? `/jenis-pinjaman/${encodeURIComponent(data.id)}`
          : "/jenis-pinjaman",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );

      return getResponseData<PinjamanProduct>(response);
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan produk pinjaman.");
    }
  },

  /**
   * ============================================================
   * ATURAN PINJAMAN
   * ============================================================
   */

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

      const response = await apiRequest<unknown>(
        `/loan-rules${params.toString() ? `?${params.toString()}` : ""}`,
      );

      return getResponseList<PinjamanRule>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil aturan pinjaman.");
    }
  },

  saveRule: async (
    data: SavePinjamanRuleDto,
  ): Promise<PinjamanRule> => {
    try {
      const response = await apiRequest<unknown>(
        data.id
          ? `/loan-rules/${encodeURIComponent(data.id)}`
          : "/loan-rules",
        {
          method: data.id ? "PUT" : "POST",
          body: data,
        },
      );

      return getResponseData<PinjamanRule>(response);
    } catch (error) {
      handleServiceError(error, "Gagal menyimpan aturan pinjaman.");
    }
  },

  /**
   * ============================================================
   * RIWAYAT PERSETUJUAN
   * ============================================================
   */

  approvalSteps: async (
    pinjamanProductId: string,
  ): Promise<PinjamanApprovalStep[]> => {
    try {
      const response = await apiRequest<unknown>(
        `/persetujuan-pinjaman?jenis_pinjaman=${encodeURIComponent(pinjamanProductId)}`,
      );

      return getResponseList<PinjamanApprovalStep>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil alur persetujuan pinjaman.");
    }
  },

  approvalRecords: async (
    pinjamanId: string,
  ): Promise<PinjamanApprovalRecord[]> => {
    try {
      const response = await apiRequest<unknown>(
        `/persetujuan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );

      return getResponseList<PinjamanApprovalRecord>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil riwayat persetujuan pinjaman.");
    }
  },

  disbursements: async (
    pinjamanId: string,
  ): Promise<PinjamanDisbursement[]> => {
    try {
      const response = await apiRequest<unknown>(
        `/pencairan-pinjaman?pinjaman_id=${encodeURIComponent(pinjamanId)}`,
      );

      return getResponseList<PinjamanDisbursement>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data pencairan pinjaman.");
    }
  },

  paymentDetails: async (
    paymentId: string,
  ): Promise<PinjamanPaymentDetail[]> => {
    try {
      const response = await apiRequest<unknown>(
        `/detail-pembayaran-pinjaman?id_pembayaran_pinjaman=${encodeURIComponent(paymentId)}`,
      );

      return getResponseList<PinjamanPaymentDetail>(response);
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail pembayaran pinjaman.");
    }
  },
};
