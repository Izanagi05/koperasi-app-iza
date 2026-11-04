import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useFinancialStatements } from "@/context/ModulesContext";
import ReportShell, { ReportRow } from "@/components/common/ReportShell";
import { useReportYear } from "@/hooks/useReportYear";
import { downloadCsv, fmtDate, rp } from "@/utils/format";

export default function AdminLaporanPhuPage() {
  const { years, year, setYear } = useReportYear();
  const { profitAndLoss: p } = useFinancialStatements(year, COOPERATIVE_INFO.NAME);
  const lainnya = p.pendapatanJasaSimpanPinjam + (p.pendapatanLain ?? 0) + p.partisipasiNetoAnggota;

  const csv = () =>
    downloadCsv(`phu-${year}.csv`, [
      ["Uraian", "Jumlah"],
      ["Penjualan", p.penjualan], ["Persediaan Awal", p.persediaanAwal], ["Pembelian", p.pembelian],
      ["Barang Siap Dijual", p.barangSiapDijual], ["Persediaan Akhir", p.persediaanAkhir], ["Harga Pokok Penjualan", p.hargaPokokPembelian],
      ["Hasil Perdagangan", p.pendapatanPenjualanBruto], ["Pendapatan Jasa Pinjaman", p.pendapatanJasaSimpanPinjam], ["Pendapatan Lain", p.pendapatanLain ?? 0],
      ...p.bebanUsaha.map((b) => [`Beban: ${b.akun}`, b.currentYear] as [string, number]),
      ["Jumlah Beban Usaha", p.jumlahBebanUsaha], ["SHU Sebelum Pajak", p.shuSebelumPajak], ["Pajak Penghasilan", p.pajakPenghasilan], ["SHU Setelah Pajak", p.shuSetelahPajak],
    ]);

  return (
    <ReportShell title="Perhitungan Hasil Usaha (PHU)" subtitle={`Periode ${fmtDate(p.startDate)} s.d. ${fmtDate(p.endDate)}`} years={years} year={year} onYear={setYear} onCsv={csv}>
      <table className="w-full text-sm">
        <tbody>
          <ReportRow label="I. HASIL USAHA PERDAGANGAN" value="" bold />
          <ReportRow label="Penjualan" value={rp(p.penjualan)} indent />
          <ReportRow label="Persediaan awal barang dagangan" value={rp(p.persediaanAwal)} indent />
          <ReportRow label="Pembelian barang dagangan" value={rp(p.pembelian)} indent />
          <ReportRow label="Barang siap dijual" value={rp(p.barangSiapDijual)} indent top />
          <ReportRow label="Persediaan akhir barang dagangan" value={`(${rp(p.persediaanAkhir)})`} indent />
          <ReportRow label="Harga pokok penjualan (HPP)" value={`(${rp(p.hargaPokokPembelian)})`} indent top />
          <ReportRow label="Hasil usaha perdagangan" value={rp(p.pendapatanPenjualanBruto)} bold top />
          <tr><td colSpan={2} className="py-2" /></tr>
          <ReportRow label="II. PENDAPATAN LAINNYA" value="" bold />
          <ReportRow label="Pendapatan jasa pinjaman (biaya administrasi)" value={rp(p.pendapatanJasaSimpanPinjam)} indent />
          <ReportRow label="Partisipasi neto anggota" value={rp(p.partisipasiNetoAnggota)} indent />
          <ReportRow label="Pendapatan bunga bank & lain-lain" value={rp(p.pendapatanLain ?? 0)} indent />
          <ReportRow label="Jumlah pendapatan lainnya" value={rp(lainnya)} bold top />
          <tr><td colSpan={2} className="py-2" /></tr>
          <ReportRow label="III. BEBAN USAHA" value="" bold />
          {p.bebanUsaha.map((b) => (<ReportRow key={b.akun} label={b.akun} value={rp(b.currentYear)} indent />))}
          <ReportRow label="Jumlah beban usaha" value={`(${rp(p.jumlahBebanUsaha)})`} bold top />
          <tr><td colSpan={2} className="py-2" /></tr>
          <ReportRow label="SISA HASIL USAHA SEBELUM PAJAK" value={rp(p.shuSebelumPajak)} bold top />
          <ReportRow label="Pajak penghasilan" value={`(${rp(p.pajakPenghasilan)})`} indent />
          <ReportRow label="SISA HASIL USAHA SETELAH PAJAK" value={rp(p.shuSetelahPajak)} bold top />
        </tbody>
      </table>
      <p className="text-[11px] text-[#7A857F] mt-5 leading-relaxed print:hidden">
        Simpanan pokok/wajib, pencairan pinjaman, dan pengembalian pokok pinjaman <strong>tidak</strong> termasuk pendapatan. Angka pajak pada data simulasi hanya contoh; ganti dengan hasil perhitungan pajak yang benar.
      </p>
    </ReportShell>
  );
}
