
import type { Pinjaman } from "../../types";
import { apiRequest } from "./client";
import type {
  PinjamanApprovalRecord,
  PinjamanApprovalStep,
  PinjamanProduct,
  PinjamanRule,
  PinjamanPaymentDetail,
} from "../../types/cooperative-modules";

export type SkemaPembayaranPinjaman = "tetap" | "bebas";

export interface CreatePinjamanApplicationDto {
  id_jenis_pinjaman?: number;
  skema_pembayaran?: SkemaPembayaranPinjaman;
  jumlah_pokok_pengajuan?: number;
  tenor_bulan_diajukan?: number;
  tujuan?: string | null;
  principalAmount?: number;
  tenorMonths?: number;
  purpose?: string;
  memberId?: string;
}
export interface JenisPinjaman {
  id_jenis_pinjaman: number;
  nama: string;
  minimal_pinjaman: string | number;
  maksimal_pinjaman: string | number;
  biaya_administrasi: string | number;
  periode_biaya_bulan: number;
  minimal_tenor?: number;
  maksimal_tenor?: number;
  persentase_jasa?: string | number;
  denda_keterlambatan?: string | number;
  status: string;
}

export interface SaveJenisPinjamanDto {
  nama: string;
  minimal_pinjaman: number;
  maksimal_pinjaman: number;
  biaya_administrasi: number;
  periode_biaya_bulan: number;
  minimal_tenor?: number;
  maksimal_tenor?: number;
  persentase_jasa?: number;
  denda_keterlambatan?: number;
  status: string;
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

/**
 * ============================================================
 * PENCAIRAN PINJAMAN
 * ============================================================
 */

/**
 * Payload pencairan sesuai validasi PencairanPinjamanController.
 *
 * id_pinjaman tidak dimasukkan karena dikirim melalui parameter
 * pinjamanId pada method disburse().
 *
 * diproses_oleh, status, dan id_transaksi_keuangan
 * ditentukan oleh backend.
 */
export interface CreatePencairanPinjamanDto {
  nominal: number;
  tanggal_pencairan: string;
  metode_pembayaran: string;
  nomor_referensi?: string | null;
  catatan?: string | null;
}

/**
 * Response tabel pencairan_pinjaman.
 *
 * nominal menggunakan string | number karena
 * kolom decimal Laravel umumnya dikembalikan sebagai string.
 */
export interface PencairanPinjaman {
  id_pencairan: number;
  id_pinjaman: number;
  nominal: string | number;
  tanggal_pencairan: string;
  metode_pembayaran: string;
  nomor_referensi: string | null;
  status: string;
  id_transaksi_keuangan: number | null;
  diproses_oleh: number;
  catatan: string | null;
  created_at?: string | null;
  updated_at?: string | null;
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
      const payload = {
        id_jenis_pinjaman: data.id_jenis_pinjaman ?? 1,
        skema_pembayaran: data.skema_pembayaran ?? "bebas",
        jumlah_pokok_pengajuan: data.jumlah_pokok_pengajuan ?? data.principalAmount ?? 0,
        tenor_bulan_diajukan: data.tenor_bulan_diajukan ?? data.tenorMonths ?? 0,
        tujuan: data.tujuan ?? data.purpose ?? null,
      };

      const response = await apiRequest<unknown>(
        "/pinjaman/storeDariAnggota",
        {
          method: "POST",
          body: payload,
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
      console.log("dataa api ", response);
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
      handleServiceError(error, "Gagal membatalkan pinjaman.");
    }
  },

  /**
   * ============================================================
   * PENCAIRAN DAN PEMBAYARAN
   * ============================================================
   */

  /**
   * Memproses pencairan pinjaman.
   *
   * POST /pencairan-pinjaman
   *
   * Backend akan:
   * 1. Memvalidasi status dan persetujuan pinjaman.
   * 2. Mencatat data pencairan.
   * 3. Membuat periode pertama.
   * 4. Membuat angsuran sesuai skema pembayaran.
   * 5. Mengubah status pinjaman menjadi aktif.
   *
   * Response: data pencairan_pinjaman, bukan data pinjaman.
   */
  disburse: async (
    pinjamanId: string,
    data: CreatePencairanPinjamanDto,
  ): Promise<PencairanPinjaman> => {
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

      return getResponseData<PencairanPinjaman>(response);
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
/**
 * ============================================================
 * CRUD JENIS PINJAMAN
 * ============================================================
 */

listJenisPinjaman: async (): Promise<JenisPinjaman[]> => {
  try {
    const response = await apiRequest<unknown>(
      "/jenis-pinjaman",
    );

    return getResponseList<JenisPinjaman>(response);
  } catch (error) {
    handleServiceError(
      error,
      "Gagal mengambil data jenis pinjaman.",
    );
  }
},

createJenisPinjaman: async (
  data: SaveJenisPinjamanDto,
): Promise<JenisPinjaman> => {
  try {
    const response = await apiRequest<unknown>(
      "/jenis-pinjaman",
      {
        method: "POST",
        body: data,
      },
    );

    return getResponseData<JenisPinjaman>(response);
  } catch (error) {
    handleServiceError(
      error,
      "Gagal menambahkan jenis pinjaman.",
    );
  }
},

updateJenisPinjaman: async (
  id: number,
  data: SaveJenisPinjamanDto,
): Promise<JenisPinjaman> => {
  try {
    const response = await apiRequest<unknown>(
      `/jenis-pinjaman/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: data,
      },
    );

    return getResponseData<JenisPinjaman>(response);
  } catch (error) {
    handleServiceError(
      error,
      "Gagal memperbarui jenis pinjaman.",
    );
  }
},

deleteJenisPinjaman: async (
  id: number,
): Promise<void> => {
  try {
    await apiRequest<unknown>(
      `/jenis-pinjaman/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
  } catch (error) {
    handleServiceError(
      error,
      "Gagal menghapus jenis pinjaman.",
    );
  }
},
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

  /**
   * Mengambil riwayat pencairan berdasarkan pinjaman.
   *
   * Controller index saat ini belum menyediakan filter
   * id_pinjaman, sehingga penyaringan dilakukan di frontend.
   *
   * GET /pencairan-pinjaman?per_page=100
   */
  disbursements: async (
    pinjamanId: string,
  ): Promise<PencairanPinjaman[]> => {
    try {
      const response = await apiRequest<unknown>(
        "/pencairan-pinjaman?per_page=100",
      );

      const items = getResponseList<PencairanPinjaman>(response);

      return items.filter(
        (item) => String(item.id_pinjaman) === String(pinjamanId),
      );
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
