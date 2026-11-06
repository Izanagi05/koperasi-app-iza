import type { AsetTetap, PenyusutanAset } from "@/types/cooperative-modules";
import type { BarisLaporanAset } from "@/types/cooperative-reports";

export interface DataPenyusutanInventaris {
  id: string;
  idAset: string;
  idPeriodeAkuntansi: string;
  tahun: number;
  nilaiPerolehanSnapshot: number;
  akumulasiPenyusutanAwal: number;
  bebanPenyusutan: number;
  akumulasiPenyusutanAkhir: number;
  nilaiBukuAkhir: number | null;
  status: string;
  tanggalPerhitungan: string;
}

export interface DataInventaris {
  id: string;
  kode: string;
  nama: string;
  tanggalPerolehan: string;
  jumlah: number;
  hargaSatuan: number;
  nilaiPerolehan: number;
  umurManfaatTahun: number;
  akumulasiPenyusutanAwal: number;
  nilaiResidu: number;
  status: string;
  lokasi?: string;
  penanggungJawab?: string;
  daftarPenyusutan: DataPenyusutanInventaris[];
  sumber: AsetTetap;
}

export interface PeriodeAkuntansiInventaris {
  id: string;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  status: string;
}

const ambilRekaman = (nilai: unknown): Record<string, unknown> =>
  nilai && typeof nilai === "object"
    ? (nilai as Record<string, unknown>)
    : {};

const angkaDari = (nilai: unknown): number => {
  const hasil = Number(nilai ?? 0);
  return Number.isFinite(hasil) ? hasil : 0;
};

const teksDari = (nilai: unknown): string =>
  nilai == null ? "" : String(nilai);

const bacaProperti = (
  baris: Record<string, unknown>,
  namaProperti: string,
  namaPropertiUlar: string,
) => baris[namaProperti] ?? baris[namaPropertiUlar];

function normalisasiStatusAset(nilai: unknown): string {
  const status = teksDari(nilai || "aktif").toLowerCase();
  const daftarStatus: Record<string, string> = {
    active: "aktif",
    sold: "dijual",
    damaged: "rusak",
    written_off: "dihapuskan",
  };

  return daftarStatus[status] ?? status;
}

export function normalisasiDataPenyusutan(
  nilai: PenyusutanAset | unknown,
): DataPenyusutanInventaris {
  const baris = ambilRekaman(nilai);
  const tanggalPerhitungan = teksDari(
    bacaProperti(baris, "calculationDate", "tanggal_perhitungan") ??
      baris.created_at,
  );
  const nilaiBukuMentah = bacaProperti(
    baris,
    "closingBookValue",
    "nilai_buku_akhir",
  );

  return {
    id: teksDari(bacaProperti(baris, "id", "id_penyusutan_aset")),
    idAset: teksDari(bacaProperti(baris, "assetId", "id_aset")),
    idPeriodeAkuntansi: teksDari(
      bacaProperti(baris, "accountingPeriodId", "id_periode_akuntansi"),
    ),
    tahun: angkaDari(
      bacaProperti(baris, "year", "tahun_buku") ??
        (tanggalPerhitungan ? tanggalPerhitungan.slice(0, 4) : 0),
    ),
    nilaiPerolehanSnapshot: angkaDari(
      bacaProperti(baris, "acquisitionCostSnapshot", "nilai_perolehan_snapshot"),
    ),
    akumulasiPenyusutanAwal: angkaDari(
      bacaProperti(
        baris,
        "openingAccumulatedDepreciation",
        "akumulasi_penyusutan_awal",
      ),
    ),
    bebanPenyusutan: angkaDari(
      bacaProperti(baris, "periodDepreciation", "beban_penyusutan"),
    ),
    akumulasiPenyusutanAkhir: angkaDari(
      bacaProperti(
        baris,
        "closingAccumulatedDepreciation",
        "akumulasi_penyusutan_akhir",
      ) ?? baris.akumulasi_akhir,
    ),
    nilaiBukuAkhir:
      nilaiBukuMentah == null ? null : angkaDari(nilaiBukuMentah),
    status: teksDari(baris.status).toLowerCase(),
    tanggalPerhitungan,
  };
}

export function normalisasiDataInventaris(nilai: AsetTetap): DataInventaris {
  const baris = ambilRekaman(nilai);
  const jumlah = angkaDari(bacaProperti(baris, "quantity", "jumlah_unit"));
  const hargaSatuan = angkaDari(
    bacaProperti(baris, "unitPrice", "harga_satuan"),
  );
  const umurManfaatBulan = angkaDari(baris.usefulLifeMonths);
  const umurManfaatTahun =
    angkaDari(baris.umur_manfaat_tahun) || umurManfaatBulan / 12;
  const penyusutanTertanam = (
    baris.penyusutan ?? baris.depreciations ?? []
  ) as unknown[];

  return {
    id: teksDari(bacaProperti(baris, "id", "id_aset")),
    kode: teksDari(bacaProperti(baris, "code", "kode_aset")),
    nama: teksDari(bacaProperti(baris, "name", "nama_aset")),
    tanggalPerolehan: teksDari(
      bacaProperti(baris, "purchaseDate", "tanggal_perolehan"),
    ),
    jumlah,
    hargaSatuan,
    nilaiPerolehan: angkaDari(
      bacaProperti(baris, "acquisitionCost", "nilai_perolehan") ??
        jumlah * hargaSatuan,
    ),
    umurManfaatTahun,
    akumulasiPenyusutanAwal: angkaDari(
      bacaProperti(
        baris,
        "openingAccumulatedDepreciation",
        "akumulasi_penyusutan_awal",
      ),
    ),
    nilaiResidu: angkaDari(baris.residualValue ?? baris.nilai_residu),
    status: normalisasiStatusAset(baris.status),
    lokasi: teksDari(baris.location ?? baris.lokasi),
    penanggungJawab: teksDari(
      baris.responsiblePerson ?? baris.penanggung_jawab,
    ),
    daftarPenyusutan: penyusutanTertanam.map(normalisasiDataPenyusutan),
    sumber: nilai,
  };
}

export function normalisasiPeriodeAkuntansi(
  nilai: unknown,
): PeriodeAkuntansiInventaris {
  const baris = ambilRekaman(nilai);

  return {
    id: teksDari(baris.id ?? baris.id_periode_akuntansi),
    nama: teksDari(baris.name ?? baris.nama ?? "Periode Akuntansi"),
    tanggalMulai: teksDari(baris.startDate ?? baris.start_date),
    tanggalSelesai: teksDari(baris.endDate ?? baris.end_date),
    status: teksDari(baris.status ?? "OPEN").toLowerCase(),
  };
}

export function ambilRiwayatPenyusutan(
  inventaris: DataInventaris,
  seluruhPenyusutan: DataPenyusutanInventaris[],
): DataPenyusutanInventaris[] {
  const baris = [
    ...inventaris.daftarPenyusutan,
    ...seluruhPenyusutan.filter((item) => item.idAset === inventaris.id),
  ];
  const dataUnik = new Map<string, DataPenyusutanInventaris>();

  baris.forEach((item, urutan) => {
    const kunci = item.id || `${item.tahun}-${item.bebanPenyusutan}-${urutan}`;
    dataUnik.set(kunci, item);
  });

  return [...dataUnik.values()]
    .filter((item) => !["cancelled", "dibatalkan"].includes(item.status))
    .sort((a, b) => b.tahun - a.tahun);
}

export function hitungNilaiBuku(
  inventaris: DataInventaris,
  seluruhPenyusutan: DataPenyusutanInventaris[],
): number {
  const riwayat = ambilRiwayatPenyusutan(inventaris, seluruhPenyusutan);
  const dataTerbaru = riwayat.find((item) => item.nilaiBukuAkhir !== null);

  return dataTerbaru?.nilaiBukuAkhir ??
    Math.max(
      0,
      inventaris.nilaiPerolehan - inventaris.akumulasiPenyusutanAwal,
    );
}

export function hitungEstimasiPenyusutanTahunan(
  inventaris: DataInventaris,
  seluruhPenyusutan: DataPenyusutanInventaris[],
): number {
  const nilaiBuku = hitungNilaiBuku(inventaris, seluruhPenyusutan);
  const dasarPenyusutan = Math.max(
    0,
    inventaris.nilaiPerolehan - inventaris.nilaiResidu,
  );

  if (inventaris.umurManfaatTahun <= 0) return 0;

  return Math.max(
    0,
    Math.min(
      Math.round(dasarPenyusutan / inventaris.umurManfaatTahun),
      nilaiBuku - inventaris.nilaiResidu,
    ),
  );
}

export function hitungRingkasanInventaris(
  daftarInventaris: DataInventaris[],
  daftarPenyusutan: DataPenyusutanInventaris[],
  tahun: number,
) {
  const penyusutanTahunBerjalan = daftarPenyusutan.filter(
    (item) =>
      item.tahun === tahun &&
      !["cancelled", "dibatalkan"].includes(item.status),
  );

  const bebanPenyusutanTahunBerjalan =
    penyusutanTahunBerjalan.length > 0
      ? penyusutanTahunBerjalan.reduce(
          (jumlah, item) => jumlah + item.bebanPenyusutan,
          0,
        )
      : daftarInventaris
          .filter(
            (inventaris) =>
              inventaris.status === "aktif" || inventaris.status === "active",
          )
          .reduce(
            (jumlah, inventaris) =>
              jumlah +
              hitungEstimasiPenyusutanTahunan(inventaris, daftarPenyusutan),
            0,
          );

  return {
    nilaiPerolehan: daftarInventaris.reduce(
      (jumlah, inventaris) => jumlah + inventaris.nilaiPerolehan,
      0,
    ),
    nilaiBuku: daftarInventaris.reduce(
      (jumlah, inventaris) =>
        jumlah + hitungNilaiBuku(inventaris, daftarPenyusutan),
      0,
    ),
    bebanPenyusutanTahunBerjalan,
    jumlahUnitAktif: daftarInventaris
      .filter(
        (inventaris) =>
          inventaris.status === "aktif" || inventaris.status === "active",
      )
      .reduce((jumlah, inventaris) => jumlah + inventaris.jumlah, 0),
  };
}

function hitungSelisihBulanInklusif(dari: string, sampai: string): number {
  const tanggalMulai = new Date(dari);
  const tanggalSelesai = new Date(sampai);

  if (
    Number.isNaN(tanggalMulai.getTime()) ||
    Number.isNaN(tanggalSelesai.getTime())
  ) {
    return 0;
  }

  return Math.max(
    0,
    (tanggalSelesai.getFullYear() - tanggalMulai.getFullYear()) * 12 +
      (tanggalSelesai.getMonth() - tanggalMulai.getMonth()) +
      1,
  );
}

export function hitungEstimasiPenyusutanPeriode(
  inventaris: DataInventaris,
  seluruhPenyusutan: DataPenyusutanInventaris[],
  periode: PeriodeAkuntansiInventaris,
): number {
  if (inventaris.status !== "aktif" && inventaris.status !== "active") return 0;
  if (
    !inventaris.tanggalPerolehan ||
    !periode.tanggalMulai ||
    !periode.tanggalSelesai
  ) return 0;
  if (inventaris.tanggalPerolehan > periode.tanggalSelesai) return 0;
  if (inventaris.umurManfaatTahun <= 0) return 0;

  const tanggalMulai =
    inventaris.tanggalPerolehan > periode.tanggalMulai
      ? inventaris.tanggalPerolehan
      : periode.tanggalMulai;
  const jumlahBulan = hitungSelisihBulanInklusif(
    tanggalMulai,
    periode.tanggalSelesai,
  );
  const dasarPenyusutan = Math.max(
    0,
    inventaris.nilaiPerolehan - inventaris.nilaiResidu,
  );

  const totalPostingSebelumnya = ambilRiwayatPenyusutan(
    inventaris,
    seluruhPenyusutan,
  )
    .filter(
      (item) =>
        item.status === "posted" &&
        item.tanggalPerhitungan &&
        item.tanggalPerhitungan < periode.tanggalMulai,
    )
    .reduce((jumlah, item) => jumlah + item.bebanPenyusutan, 0);

  const akumulasiAwal =
    inventaris.akumulasiPenyusutanAwal + totalPostingSebelumnya;
  const penyusutanBulanan =
    dasarPenyusutan / (inventaris.umurManfaatTahun * 12);

  return Math.max(
    0,
    Math.min(
      Math.round(penyusutanBulanan * jumlahBulan),
      dasarPenyusutan - akumulasiAwal,
    ),
  );
}

export function buatKodeInventarisBerikutnya(
  daftarInventaris: DataInventaris[],
): string {
  const kodeTertinggi = daftarInventaris.reduce((maksimum, inventaris) => {
    const cocok = inventaris.kode.match(/(\d+)$/);
    return Math.max(maksimum, cocok ? Number(cocok[1]) : 0);
  }, 0);

  return `AST-${String(kodeTertinggi + 1).padStart(4, "0")}`;
}

export function buatDaftarInventaris(
  daftarInventaris: DataInventaris[],
  daftarPenyusutan: DataPenyusutanInventaris[],
  tahunLaporan: number,
): BarisLaporanAset[] {
  return daftarInventaris.map((inventaris) => {
    const riwayat = ambilRiwayatPenyusutan(
      inventaris,
      daftarPenyusutan,
    ).filter((item) => item.status === "posted");

    const akumulasiTahunLalu =
      inventaris.akumulasiPenyusutanAwal +
      riwayat
        .filter((item) => item.tahun < tahunLaporan)
        .reduce((jumlah, item) => jumlah + item.bebanPenyusutan, 0);

    const penyusutanTahunBerjalan = riwayat
      .filter((item) => item.tahun === tahunLaporan)
      .reduce((jumlah, item) => jumlah + item.bebanPenyusutan, 0);
    const jumlahAkumulasiPenyusutan =
      akumulasiTahunLalu + penyusutanTahunBerjalan;

    return {
      id: inventaris.id,
      kodeBarang: inventaris.kode,
      namaBarang: inventaris.nama,
      tanggalPembelian: inventaris.tanggalPerolehan,
      jumlahBarang: inventaris.jumlah,
      hargaSatuan: inventaris.hargaSatuan,
      jumlahHargaPembelian: inventaris.nilaiPerolehan,
      taksiranUmurTahun: inventaris.umurManfaatTahun,
      akumulasiPenyusutanTahunLalu: akumulasiTahunLalu,
      penyusutanTahunBerjalan,
      jumlahAkumulasiPenyusutan,
      nilaiBuku: Math.max(
        0,
        inventaris.nilaiPerolehan - jumlahAkumulasiPenyusutan,
      ),
    };
  });
}
