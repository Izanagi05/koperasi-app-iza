import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ambilLaporanRegisterInventaris } from "@/store/slices/inventarisSlice";
import ReportShell from "@/components/common/ReportShell";
import { useReportYear } from "@/hooks/useReportYear";
import { downloadCsv, fmtDate, rp } from "@/utils/format";

export default function AdminInventarisKantorLaporanPage() {
  const dispatch = useAppDispatch();
  const {
    years: daftarTahun,
    year: tahun,
    setYear: aturTahun,
  } = useReportYear();
  const stateInventaris = useAppSelector((state) => state.aset);

  useEffect(() => {
    void dispatch(ambilLaporanRegisterInventaris(tahun));
  }, [dispatch, tahun]);

  const barisInventaris =
    stateInventaris.tahunLaporanRegisterAset === tahun
      ? stateInventaris.laporanRegisterInventaris
      : [];
  const jumlahKolom = (
    kolom:
      | "jumlahHargaPembelian"
      | "akumulasiPenyusutanTahunLalu"
      | "penyusutanTahunBerjalan"
      | "jumlahAkumulasiPenyusutan"
      | "nilaiBuku",
  ) => barisInventaris.reduce((jumlah, baris) => jumlah + baris[kolom], 0);
  const eksporCsv = () =>
    downloadCsv(
      `daftar-inventaris-${tahun}.csv`,
      [
        [
          "Kode",
          "Nama",
          "Tgl Beli",
          "Jumlah",
          "Harga Satuan",
          "Jumlah Harga",
          "Umur (th)",
          "Akum. Tahun Lalu",
          `Penyusutan ${tahun}`,
          "Jumlah Akumulasi",
          "Nilai Buku",
        ],
        ...barisInventaris.map((baris) => [
          baris.kodeBarang,
          baris.namaBarang,
          baris.tanggalPembelian,
          baris.jumlahBarang,
          baris.hargaSatuan,
          baris.jumlahHargaPembelian,
          baris.taksiranUmurTahun,
          baris.akumulasiPenyusutanTahunLalu,
          baris.penyusutanTahunBerjalan,
          baris.jumlahAkumulasiPenyusutan,
          baris.nilaiBuku,
        ]),
      ],
    );

  return (
    <ReportShell
      title="Daftar Inventaris"
      subtitle={`Tahun ${tahun}`}
      years={daftarTahun}
      year={tahun}
      onYear={aturTahun}
      onCsv={eksporCsv}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#17211C]/40 text-[10px] uppercase tracking-wider text-[#526158]">
              <th className="py-2 text-left">Kode</th>
              <th className="text-left">Nama Barang</th>
              <th className="text-left">Tgl Beli</th>
              <th className="text-right">Jml</th>
              <th className="text-right">Harga Perolehan</th>
              <th className="text-right">Umur</th>
              <th className="text-right">Akum. Th Lalu</th>
              <th className="text-right">Peny. {tahun}</th>
              <th className="text-right">Jml Akumulasi</th>
              <th className="text-right">Nilai Buku</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F3EF]">
            {barisInventaris.map((baris) => (
              <tr key={baris.id}>
                <td className="py-2 font-mono font-semibold">{baris.kodeBarang}</td>
                <td>{baris.namaBarang}</td>
                <td>{fmtDate(baris.tanggalPembelian)}</td>
                <td className="text-right">{baris.jumlahBarang}</td>
                <td className="text-right tabular-nums">
                  {rp(baris.jumlahHargaPembelian)}
                </td>
                <td className="text-right">{baris.taksiranUmurTahun} th</td>
                <td className="text-right tabular-nums">
                  {rp(baris.akumulasiPenyusutanTahunLalu)}
                </td>
                <td className="text-right tabular-nums">
                  {rp(baris.penyusutanTahunBerjalan)}
                </td>
                <td className="text-right tabular-nums">
                  {rp(baris.jumlahAkumulasiPenyusutan)}
                </td>
                <td className="text-right tabular-nums font-bold">
                  {rp(baris.nilaiBuku)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold border-t border-[#17211C]/40">
              <td colSpan={4} className="pt-3">
                Jumlah
              </td>
              <td className="pt-3 text-right tabular-nums">
                {rp(jumlahKolom("jumlahHargaPembelian"))}
              </td>
              <td />
              <td className="pt-3 text-right tabular-nums">
                {rp(jumlahKolom("akumulasiPenyusutanTahunLalu"))}
              </td>
              <td className="pt-3 text-right tabular-nums">
                {rp(jumlahKolom("penyusutanTahunBerjalan"))}
              </td>
              <td className="pt-3 text-right tabular-nums">
                {rp(jumlahKolom("jumlahAkumulasiPenyusutan"))}
              </td>
              <td className="pt-3 text-right tabular-nums">
                {rp(jumlahKolom("nilaiBuku"))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </ReportShell>
  );
}
