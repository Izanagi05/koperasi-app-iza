import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useFinancialStatements } from "@/context/ModulesContext";
import ReportShell, { ReportRow } from "@/components/common/ReportShell";
import { useReportYear } from "@/hooks/useReportYear";
import { downloadCsv, fmtDate, rp } from "@/utils/format";
import type { FinancialAmount } from "@/types/cooperative-reports";

export default function AdminLaporanArusKasPage() {
  const { years, year, setYear } = useReportYear();
  const { cashFlow: c } = useFinancialStatements(year, COOPERATIVE_INFO.NAME);

  const block = (title: string, rows: FinancialAmount[], net: number, netLabel: string) => (
    <>
      <ReportRow label={title} value="" bold />
      {rows.length === 0 && <tr><td className="py-1.5 pl-6 text-[#7A857F] italic" colSpan={2}>Tidak ada transaksi</td></tr>}
      {rows.map((r) => (<ReportRow key={r.akun} label={r.currentYear >= 0 ? `Penerimaan: ${r.akun}` : `Pengeluaran: ${r.akun}`} value={r.currentYear >= 0 ? rp(r.currentYear) : `(${rp(-r.currentYear)})`} indent />))}
      <ReportRow label={netLabel} value={net >= 0 ? rp(net) : `(${rp(-net)})`} bold top />
      <tr><td colSpan={2} className="py-1.5" /></tr>
    </>
  );

  const csv = () => downloadCsv(`arus-kas-${year}.csv`, [["Uraian", "Jumlah"], ["Saldo kas awal", c.openingCash], ...[...c.operating, ...c.investing, ...c.financing].map((r) => [r.akun, r.currentYear] as [string, number]), ["Kenaikan (penurunan) kas", c.netChange], ["Saldo kas akhir", c.closingCash]]);

  return (
    <ReportShell title="Laporan Arus Kas" subtitle={`Periode ${fmtDate(c.startDate)} s.d. ${fmtDate(c.endDate)} (metode langsung)`} years={years} year={year} onYear={setYear} onCsv={csv}>
      <table className="w-full text-sm">
        <tbody>
          {block("A. ARUS KAS DARI AKTIVITAS OPERASI", c.operating, c.netOperating, "Kas neto dari aktivitas operasi")}
          {block("B. ARUS KAS DARI AKTIVITAS INVESTASI", c.investing, c.netInvesting, "Kas neto dari aktivitas investasi")}
          {block("C. ARUS KAS DARI AKTIVITAS PENDANAAN (SIMPANAN ANGGOTA)", c.financing, c.netFinancing, "Kas neto dari aktivitas pendanaan")}
          <ReportRow label="Kenaikan (penurunan) kas dan bank" value={c.netChange >= 0 ? rp(c.netChange) : `(${rp(-c.netChange)})`} bold top />
          <ReportRow label="Saldo kas dan bank awal tahun" value={rp(c.openingCash)} />
          <ReportRow label="SALDO KAS DAN BANK AKHIR TAHUN" value={rp(c.closingCash)} bold top />
        </tbody>
      </table>
      <p className="text-[11px] text-[#7A857F] mt-5 print:hidden">Penjualan, pembelian barang, biaya, serta pencairan dan pengembalian pokok pinjaman diklasifikasikan sebagai aktivitas operasi koperasi simpan pinjam; simpanan anggota sebagai pendanaan. Klasifikasi dapat disesuaikan dengan kebijakan koperasi.</p>
    </ReportShell>
  );
}
