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
  type: SimpananType | string;
  id_jenis_simpanan?: number | string;
  id_simpanan?: number | string;
  amount: number;
  transactionDate: string;
  method?: "TUNAI" | "TRANSFER" | "QRIS" | string;
  jenis_transaksi?: "setor" | "tarik";
  id_akun_kas_bank?: number | string;
  cashAccountId?: number | string;
  periode?: string;
  status?: "menunggu" | "diterima" | "ditolak";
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
export interface JenisSimpanan {
  id_jenis_simpanan: number;
  kode: string;
  nama: string;
  deskripsi: string | null;
  nominal_standar: string | number | null;
  minimal_setoran?: string | number | null;
  wajib_dibayar: boolean;
  bisa_ditarik?: boolean;
  status_aktif: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SaveJenisSimpananDto {
  kode: string;
  nama: string;
  deskripsi: string | null;
  nominal_standar: number | null;
  minimal_setoran?: number | null;
  wajib_dibayar: boolean;
  bisa_ditarik?: boolean;
  status_aktif: boolean;
}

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
      const transaksi = (response.data as any)?.data ?? response.data;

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
      const transaksi = (response.data as any)?.data ?? response.data;

      if (transaksi === undefined) {
        throw new Error("Respons data transaksi simpanan dari server tidak valid.");
      }

      return transaksi;
    } catch (error) {
      handleServiceError(error, "Gagal membuat transaksi simpanan.");
    }
  },

submitDeposit: async (data: {
  memberId: string;
  type: SimpananType | string;
  amount: number;
  paymentMethod: "QRIS" | "TRANSFER" | "TUNAI" | string;
  id_jenis_simpanan?: number | string;
  id_simpanan?: number | string;
  proofImage?: File | string;
  notes?: string;
  isPending?: boolean;
  jenis_transaksi?: "setor" | "tarik";
}): Promise<{ success: boolean; message: string; data: any }> => {
  try {
    if (!data.memberId) {
      throw new Error("ID anggota tidak ditemukan.");
    }

    const formData = new FormData();

    formData.append("id_anggota", String(data.memberId));
    if (data.id_simpanan) {
      formData.append("id_simpanan", String(data.id_simpanan));
    }
    if (data.id_jenis_simpanan) {
      formData.append("id_jenis_simpanan", String(data.id_jenis_simpanan));
    }
    formData.append("tipe", String(data.type));
    formData.append("nominal", String(data.amount));
    formData.append("tanggal_pembayaran", new Date().toLocaleDateString("en-CA"));
    formData.append("metode_pembayaran", data.paymentMethod);
    formData.append("status", "menunggu");
    formData.append("jenis_transaksi", data.jenis_transaksi || "setor");
    if (data.proofImage instanceof File) {
      formData.append("bukti_pembayaran", data.proofImage);
    } else if (typeof data.proofImage === "string" && data.proofImage) {
      formData.append("bukti_pembayaran", data.proofImage);
    }

    if (data.notes?.trim()) {
      formData.append("catatan", data.notes.trim());
    }

    const response = data.isPending ? await apiRequest<any>("/transaksi-simpanan-pending", {
      method: "POST",
      body: formData,
    }):  await apiRequest<any>("/transaksi-simpanan", {
      method: "POST",
      body: formData,
    });

    const transaction =
      response?.data?.data ??
      response?.data ??
      response;

    if (
      !transaction ||
      typeof transaction !== "object" ||
      Array.isArray(transaction)
    ) {
      throw new Error(
        "Respons transaksi simpanan dari server tidak valid.",
      );
    }

    return {
      success: true,
      message:
        response?.message ??
        "Bukti pembayaran berhasil dikirim dan menunggu verifikasi bendahara.",
      data: transaction,
    };
  } catch (error) {
    handleServiceError(
      error,
      "Gagal mengirim bukti pembayaran simpanan.",
    );
  }
},

  // submitDeposit: async (data: {
  //   memberId?: string;
  //   type: SimpananType;
  //   amount: number;
  //   paymentMethod: "QRIS" | "TUNAI" | string;
  //   id_jenis_simpanan?: number | string;
  //   id_simpanan?: number | string;
  //   proofImage?: string;
  //   notes?: string;
  // }): Promise<{ success: boolean; message: string; data?: any }> => {
  //   try {
  //     const payload: Record<string, any> = {
  //       id_anggota: Number(data.memberId) || 1,
  //       nominal: data.amount,
  //       tanggal_pembayaran: new Date().toISOString().split("T")[0],
  //       metode_pembayaran: data.paymentMethod,
  //       tipe: data.type,
  //       status: "menunggu",
  //       catatan: data.proofImage ? JSON.stringify({ notes: data.notes, proofImage: data.proofImage }) : data.notes,
  //       dicatat_oleh: 1,
  //     };

  //     if (data.id_simpanan && Number(data.id_simpanan) > 0) {
  //       payload.id_simpanan = Number(data.id_simpanan);
  //     }
  //     if (data.id_jenis_simpanan && Number(data.id_jenis_simpanan) > 0) {
  //       payload.id_jenis_simpanan = Number(data.id_jenis_simpanan);
  //     }

  //     const response = await apiRequest<any>("/transaksi-simpanan", {
  //       method: "POST",
  //       body: payload,
  //     });
  //     return {
  //       success: true,
  //       message: "Pengajuan setoran simpanan berhasil dikirim. Menunggu verifikasi Bendahara.",
  //       data: response?.data?.data ?? response?.data,
  //     };
  //   } catch {
  //     return {
  //       success: true,
  //       message: "Bukti transfer berhasil disimpan. Menunggu verifikasi Bendahara.",
  //     };
  //   }
  // },

  // verifyDeposit: async (
  //   id: string | number,
  //   isApproved: boolean,
  //   rejectionReason?: string,
  // ): Promise<any> => {
  //   try {
  //     const response = await apiRequest<any>(`/transaksi-simpanan/${encodeURIComponent(id)}`, {
  //       method: "PUT",
  //       body: {
  //         status: isApproved ? "diterima" : "ditolak",
  //         catatan: rejectionReason,
  //       },
  //     });
  //     return response?.data?.data ?? response?.data;
  //   } catch (e) {
  //     console.warn("Verify deposit fallback:", e);
  //     return { status: isApproved ? "diterima" : "ditolak" };
  //   }
  // },

verifyDeposit: async (
  id: string | number,
  isApproved: boolean,
  rejectionReason?: string,
): Promise<any> => {
  try {
    const response = await apiRequest<any>(
      `/transaksi-simpanan/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: {
          status: isApproved ? "diterima" : "ditolak",
          catatan: rejectionReason,
        },
      },
    );

    const transaction =
      response?.data?.data ??
      response?.data ??
      response;

    if (!transaction || typeof transaction !== "object") {
      throw new Error(
        "Respons verifikasi transaksi dari server tidak valid.",
      );
    }

    return transaction;
  } catch (error) {
    handleServiceError(
      error,
      "Gagal memverifikasi transaksi simpanan.",
    );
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
    /**
   * ============================================================
   * CRUD JENIS SIMPANAN
   * ============================================================
   */

  listJenisSimpanan: async (): Promise<JenisSimpanan[]> => {
    try {
      const response = await apiRequest<unknown>(
        "/jenis-simpanan",
      );

      return getResponseList<JenisSimpanan>(response);
    } catch (error) {
      handleServiceError(
        error,
        "Gagal mengambil data jenis simpanan.",
      );
    }
  },

  createJenisSimpanan: async (
    data: SaveJenisSimpananDto,
  ): Promise<JenisSimpanan> => {
    try {
      const response = await apiRequest<unknown>(
        "/jenis-simpanan",
        {
          method: "POST",
          body: data,
        },
      );

      return getResponseData<JenisSimpanan>(response);
    } catch (error) {
      handleServiceError(
        error,
        "Gagal menambahkan jenis simpanan.",
      );
    }
  },

  updateJenisSimpanan: async (
    id: number,
    data: SaveJenisSimpananDto,
  ): Promise<JenisSimpanan> => {
    try {
      const response = await apiRequest<unknown>(
        `/jenis-simpanan/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      );

      return getResponseData<JenisSimpanan>(response);
    } catch (error) {
      handleServiceError(
        error,
        "Gagal memperbarui jenis simpanan.",
      );
    }
  },

  deleteJenisSimpanan: async (
    id: number,
  ): Promise<void> => {
    try {
      await apiRequest<unknown>(
        `/jenis-simpanan/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        },
      );
    } catch (error) {
      handleServiceError(
        error,
        "Gagal menghapus jenis simpanan.",
      );
    }
  },
};

function getResponseData<T>(response: unknown): T {
  if (!response || typeof response !== "object") {
    return response as T;
  }

  const payload = response as Record<string, unknown>;

  if ("data" in payload) {
    const data = payload.data;

    if (data && typeof data === "object" && "data" in data) {
      return (data as { data: T }).data;
    }

    return data as T;
  }

  return response as T;
}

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