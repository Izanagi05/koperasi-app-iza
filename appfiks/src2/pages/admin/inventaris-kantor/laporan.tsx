import { useModules } from "@/context/ModulesContext";
import ReportShell from "@/components/common/ReportShell";
import { useReportYear } from "@/hooks/useReportYear";
import { inventoryRegister } from "@/services/ops/assetOps";
import { downloadCsv, fmtDate, rp } from "@/utils/format";

export default function AdminInventarisKantorLaporanPage() {
  const { inventory } = useModules();
  const { years, year, setYear } = useReportYear();
  const rows = inventoryRegister(inventory.assets, inventory.depreciations, year);
  const sum = (k: "jumlahHargaPembelian" | "akumulasiPenyusutanTahunLalu" | "penyusutanTahunBerjalan" | "jumlahAkumulasiPenyusutan" | "nilaiBuku") => rows.reduce((s, r) => s + r[k], 0);
  const csv = () => downloadCsv(`daftar-inventaris-${year}.csv`, [["Kode", "Nama", "Tgl Beli", "Jumlah", "Harga Satuan", "Jumlah Harga", "Umur (th)", "Akum. Tahun Lalu", `Penyusutan ${year}`, "Jumlah Akumulasi", "Nilai Buku"], ...rows.map((r) => [r.kodeBarang, r.namaBarang, r.tanggalPembelian, r.jumlahBarang, r.hargaSatuan, r.jumlahHargaPembelian, r.taksiranUmurTahun, r.akumulasiPenyusutanTahunLalu, r.penyusutanTahunBerjalan, r.jumlahAkumulasiPenyusutan, r.nilaiBuku])]);

  return (
    <ReportShell title="Daftar Inventaris" subtitle={`Tahun ${year}`} years={years} year={year} onYear={setYear} onCsv={csv}>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="border-b border-[#17211C]/40 text-[10px] uppercase tracking-wider text-[#526158]"><th className="py-2 text-left">Kode</th><th className="text-left">Nama Barang</th><th className="text-left">Tgl Beli</th><th className="text-right">Jml</th><th className="text-right">Harga Perolehan</th><th className="text-right">Umur</th><th className="text-right">Akum. Th Lalu</th><th className="text-right">Peny. {year}</th><th className="text-right">Jml Akumulasi</th><th className="text-right">Nilai Buku</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">
            {rows.map((r) => (<tr key={r.id}><td className="py-2 font-mono font-semibold">{r.kodeBarang}</td><td>{r.namaBarang}</td><td>{fmtDate(r.tanggalPembelian)}</td><td className="text-right">{r.jumlahBarang}</td><td className="text-right tabular-nums">{rp(r.jumlahHargaPembelian)}</td><td className="text-right">{r.taksiranUmurTahun} th</td><td className="text-right tabular-nums">{rp(r.akumulasiPenyusutanTahunLalu)}</td><td className="text-right tabular-nums">{rp(r.penyusutanTahunBerjalan)}</td><td className="text-right tabular-nums">{rp(r.jumlahAkumulasiPenyusutan)}</td><td className="text-right tabular-nums font-bold">{rp(r.nilaiBuku)}</td></tr>))}
          </tbody>
          <tfoot><tr className="font-bold border-t border-[#17211C]/40"><td colSpan={4} className="pt-3">Jumlah</td><td className="pt-3 text-right tabular-nums">{rp(sum("jumlahHargaPembelian"))}</td><td /><td className="pt-3 text-right tabular-nums">{rp(sum("akumulasiPenyusutanTahunLalu"))}</td><td className="pt-3 text-right tabular-nums">{rp(sum("penyusutanTahunBerjalan"))}</td><td className="pt-3 text-right tabular-nums">{rp(sum("jumlahAkumulasiPenyusutan"))}</td><td className="pt-3 text-right tabular-nums">{rp(sum("nilaiBuku"))}</td></tr></tfoot>
        </table>
      </div>
    </ReportShell>
  );
}
