import type { Anggota } from "../../types";
import type {
  AnggotaDocument,
  AnggotaStatusHistory,
  KeanggotaanVerificationRecord,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

export type CreateAnggotaDto = Omit<
  Anggota,
  "id" | "memberNumber" | "status" | "registrationDate" | "simpananPokokPaid"
>;

export interface UpdateAnggotaDto {
  memberId: string;
  data: Partial<Anggota>;
}

interface ApiResponse<T> {
  data?: {
    data?: T;
  } | null;
}

export interface VerifyAnggotaDto {
  memberId: string;
  notes?: string;
}

export interface ActivateAnggotaDto {
  memberId: string;
  payment: {
    receiptNumber: string;
    date: string;
  };
}

export interface VerifyAnggotaDocumentDto {
  memberId: string;
  documentId: string;
  data: {
    status: "ACCEPTED" | "REJECTED";
    notes?: string;
  };
}

export interface AnggotaListQuery {
  search?: string;
  status?: Anggota["status"];
  page?: number;
  limit?: number;
}

function handleServiceError(error: unknown, fallback: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(fallback);
}

export const anggotaApi = {
  list: async (query?: AnggotaListQuery): Promise<Anggota[]> => {
    try {
      const params = new URLSearchParams();

      if (query?.search) params.set("search", query.search);
      if (query?.status) params.set("status", query.status);
      if (query?.page) params.set("page", String(query.page));
      if (query?.limit) params.set("limit", String(query.limit));
      const response = await apiRequest<ApiResponse<Anggota[]>>(
        `/anggota${params.toString() ? `?${params.toString()}` : ""}`,
      );
      const anggota = response.data?.data;

      if (anggota === undefined) {
        throw new Error("Respons data anggota dari server tidak valid.");
      }

      return anggota;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil data anggota.");
    }
  },

  get: async (anggotaId: string): Promise<Anggota> => {
    try {
      const response = await apiRequest<{ data: Anggota }>(
        `/anggota/${encodeURIComponent(anggotaId)}`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil detail anggota.");
    }
  },

  create: async (data: CreateAnggotaDto): Promise<Anggota> => {
    try {
      const response = await apiRequest<{ data: Anggota }>("/anggota", {
        method: "POST",
        body: data,
      });
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal menambahkan anggota.");
    }
  },

  update: async (
    anggotaId: string,
    data: Partial<Anggota>,
  ): Promise<Anggota> => {
    try {
      const response = await apiRequest<{ data: Anggota }>(
        "/anggota/update",
        {
          method: "PATCH",
          body: { ...data, id_anggota: anggotaId },
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memperbarui data anggota.");
    }
  },

  verify: async (
    anggotaId: string,
    notes?: string,
  ): Promise<Anggota> => {
    try {
      const response = await apiRequest<{ data: Anggota }>(
        `/anggota/verifikasiAnggota`,
        {
          method: "PATCH",
          body: {id_anggota: anggotaId, notes},
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memverifikasi anggota.");
    }
  },

  activateAfterBasicSavings: async (
    anggotaId: string,
    payment: { receiptNumber: string; date: string },
  ): Promise<Anggota> => {
    try {
      const response = await apiRequest<{ data: Anggota }>(
        `/anggota/${encodeURIComponent(anggotaId)}/activation`,
        {
          method: "POST",
          body: payment,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengaktifkan keanggotaan.");
    }
  },

  documents: async (anggotaId: string): Promise<AnggotaDocument[]> => {
    try {
      const response = await apiRequest<{ data: AnggotaDocument[] }>(
        `/anggota/${encodeURIComponent(anggotaId)}/documents`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil dokumen anggota.");
    }
  },

  uploadDocument: async (
    anggotaId: string,
    data: FormData,
  ): Promise<AnggotaDocument> => {
    try {
      const response = await apiRequest<{ data: AnggotaDocument }>(
        `/anggota/${encodeURIComponent(anggotaId)}/documents`,
        {
          method: "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengunggah dokumen anggota.");
    }
  },

  verifyDocument: async (
    anggotaId: string,
    documentId: string,
    data: {
      status: "ACCEPTED" | "REJECTED";
      notes?: string;
    },
  ): Promise<AnggotaDocument> => {
    try {
      const response = await apiRequest<{ data: AnggotaDocument }>(
        `/anggota/${encodeURIComponent(anggotaId)}/documents/${encodeURIComponent(documentId)}/verification`,
        {
          method: "POST",
          body: data,
        },
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal memverifikasi dokumen anggota.");
    }
  },

  verificationHistory: async (
    anggotaId: string,
  ): Promise<KeanggotaanVerificationRecord[]> => {
    try {
      const response = await apiRequest<{
        data: KeanggotaanVerificationRecord[];
      }>(`/anggota/${encodeURIComponent(anggotaId)}/verifications`);
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil riwayat verifikasi anggota.");
    }
  },

  statusHistory: async (
    anggotaId: string,
  ): Promise<AnggotaStatusHistory[]> => {
    try {
      const response = await apiRequest<{ data: AnggotaStatusHistory[] }>(
        `/anggota/${encodeURIComponent(anggotaId)}/status-history`,
      );
      return response.data;
    } catch (error) {
      handleServiceError(error, "Gagal mengambil riwayat status anggota.");
    }
  },
};