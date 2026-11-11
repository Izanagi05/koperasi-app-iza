import type { BarisLaporanAset } from "../../types/cooperative-reports";
import type {
  PenyusutanAset,
  AsetTetap,
} from "../../types/cooperative-modules";
import { apiRequest } from "./client";

interface ResponsDataApi<T> {
  data?: {
    data?: T;
  } | null;
}

export interface KueriDaftarInventaris {
  pencarian?: string;
  status?: AsetTetap["status"];
}

export interface KueriPenyusutanInventaris {
  idAset?: string;
  idPeriodeAkuntansi?: string;
  status?: PenyusutanAset["status"];
}

export interface DataPerhitunganPenyusutanInventaris {
  idPeriodeAkuntansi: string;
  idDaftarAset?: string[];
}

function tanganiKesalahanLayanan(error: unknown, pesanCadangan: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(pesanCadangan);
}

export const inventarisApi = {
  /** Data induk aset tetap kantor, bukan barang persediaan dagang. */
  daftarInventaris: async (
    kueri?: KueriDaftarInventaris,
  ): Promise<AsetTetap[]> => {
    try {
      const parameter = new URLSearchParams();

      if (kueri?.pencarian) parameter.set("search", kueri.pencarian);
      if (kueri?.status) parameter.set("status", kueri.status);

      const respons = await apiRequest<ResponsDataApi<AsetTetap[]>>(
        `/inventaris-aset${parameter.toString() ? `?${parameter.toString()}` : ""}`,
      );
      const daftarInventaris = respons.data?.data;

      if (!daftarInventaris) {
        throw new Error("Respons data inventaris dari server tidak valid.");
      }

      return daftarInventaris;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal mengambil data inventaris.");
    }
  },

  rincianInventaris: async (id: string): Promise<AsetTetap> => {
    try {
      const respons = await apiRequest<{ data: AsetTetap }>(
        `/inventaris-aset/${encodeURIComponent(id)}`,
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal mengambil rincian inventaris.");
    }
  },

  tambahInventaris: async (
    data: Omit<AsetTetap, "id">,
  ): Promise<AsetTetap> => {
    try {
      const respons = await apiRequest<{ data: AsetTetap }>(
        "/inventaris-aset",
        {
          method: "POST",
          body: data,
        },
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal menambahkan inventaris.");
    }
  },

  ubahInventaris: async (
    id: string,
    data: Partial<AsetTetap>,
  ): Promise<AsetTetap> => {
    try {
      const respons = await apiRequest<{ data: AsetTetap }>(
        `/inventaris-aset/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: data,
        },
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal memperbarui data inventaris.");
    }
  },

  daftarPenyusutan: async (
    kueri?: KueriPenyusutanInventaris,
  ): Promise<PenyusutanAset[]> => {
    try {
      const parameter = new URLSearchParams();

      if (kueri?.idAset) parameter.set("assetId", kueri.idAset);
      if (kueri?.idPeriodeAkuntansi) {
        parameter.set("accountingPeriodId", kueri.idPeriodeAkuntansi);
      }
      if (kueri?.status) parameter.set("status", kueri.status);

      const respons = await apiRequest<ResponsDataApi<PenyusutanAset[]>>(
        `/penyusutan-aset${parameter.toString() ? `?${parameter.toString()}` : ""}`,
      );
      const daftarPenyusutan = respons.data?.data;

      if (!daftarPenyusutan) {
        throw new Error("Respons data penyusutan inventaris dari server tidak valid.");
      }

      return daftarPenyusutan;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal mengambil data penyusutan inventaris.");
    }
  },

  hitungPenyusutanInventaris: async (
    data: DataPerhitunganPenyusutanInventaris,
  ): Promise<PenyusutanAset[]> => {
    try {
      const isiPermintaan = {
        accountingPeriodId: data.idPeriodeAkuntansi,
        ...(data.idDaftarAset ? { assetIds: data.idDaftarAset } : {}),
      };
      const respons = await apiRequest<{ data: PenyusutanAset[] }>(
        "/penyusutan-aset",
        {
          method: "POST",
          body: isiPermintaan,
        },
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal menghitung penyusutan inventaris.");
    }
  },

  postingPenyusutanInventaris: async (
    idPenyusutan: string,
  ): Promise<PenyusutanAset> => {
    try {
      const respons = await apiRequest<{ data: PenyusutanAset }>(
        `/penyusutan-aset/${encodeURIComponent(idPenyusutan)}`,
        {
          method: "PATCH",
        },
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal memposting penyusutan inventaris.");
    }
  },

  batalkanPenyusutanInventaris: async (
    idPenyusutan: string,
  ): Promise<PenyusutanAset> => {
    try {
      const respons = await apiRequest<{ data: PenyusutanAset }>(
        `/penyusutan-aset/${encodeURIComponent(idPenyusutan)}`,
        { method: "DELETE" },
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal membatalkan draf penyusutan inventaris.");
    }
  },

  /** Baris laporan sesuai kolom pada daftar inventaris. */
  laporanRegisterInventaris: async (
    tahun: number,
  ): Promise<BarisLaporanAset[]> => {
    try {
      const respons = await apiRequest<{ data: BarisLaporanAset[] }>(
        `/reports/inventory-register?year=${encodeURIComponent(String(tahun))}`,
      );
      return respons.data;
    } catch (error) {
      tanganiKesalahanLayanan(error, "Gagal mengambil laporan daftar inventaris.");
    }
  },
};
