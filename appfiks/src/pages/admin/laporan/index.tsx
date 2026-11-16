import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useFinancialStatements } from "@/context/ModulesContext";
import { useAppSelector } from "@/store/hooks";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";
import { FinancialReportsSkeleton } from "@/components/ui/Skeleton";
import { useReportYear } from "@/hooks/useReportYear";
import { SelectInput } from "@/components/common/Field";
import { rp } from "@/utils/format";

export default function AdminLaporanIndexPage() {
  const { years, year, setYear } = useReportYear();
  const s = useFinancialStatements(year, COOPERATIVE_INFO.NAME);
  const akuntansiLoading = useAppSelector(
    (st) => st.akuntansi.loadingAccounts || st.akuntansi.loadingJournals,
  );
  const akuntansiAccounts = useAppSelector((st) => st.akuntansi.accounts);

  if (akuntansiLoading && akuntansiAccounts.length === 0) {
    return <FinancialReportsSkeleton />;
  }
  const cards = [
    { to: ROUTES.admin.laporan.phu, title: "Perhitungan Hasil Usaha (PHU)", desc: "Hasil perdagangan, pendapatan jasa, beban, dan SHU." },
    { to: ROUTES.admin.laporan.neraca, title: "Neraca", desc: "Posisi aktiva, kewajiban, dan modal." },
    { to: ROUTES.admin.laporan.arusKas, title: "Arus Kas", desc: "Penerimaan dan pengeluaran kas/bank." },
    { to: ROUTES.admin.persediaan.laporan, title: "Rekap Persediaan", desc: "Stok awal, masuk, keluar, akhir per bulan." },
    { to: ROUTES.admin.inventarisKantor.laporan, title: "Daftar Inventaris", desc: "Nilai perolehan, penyusutan, nilai buku." },
    { to: ROUTES.admin.shu.root, title: "Sisa Hasil Usaha", desc: "Alokasi dan pembagian SHU." },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Laporan" description="Semua laporan dihitung dari jurnal yang diposting." actions={<SelectInput value={year} onChange={(e) => setYear(Number(e.target.value))} className="!w-auto">{years.map((y) => <option key={y} value={y}>Tahun {y}</option>)}</SelectInput>} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Hasil Perdagangan" value={rp(s.profitAndLoss.pendapatanPenjualanBruto)} />
        <StatCard label="SHU Sebelum Pajak" value={rp(s.profitAndLoss.shuSebelumPajak)} />
        <StatCard label="SHU Setelah Pajak" value={rp(s.profitAndLoss.shuSetelahPajak)} variant="highlight" />
        <StatCard label="Kas & Bank Akhir" value={rp(s.cashFlow.closingCash)} subValue={s.balanceSheet.isBalanced ? "Neraca seimbang" : "Neraca TIDAK seimbang"} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (<Link key={c.to} to={c.to} className="bg-white rounded-2xl p-5 border border-[#DCE3DE] shadow-xs hover:border-[#09A46E]/50 hover:shadow-md transition-all"><div className="font-bold text-sm text-[#17211C]">{c.title}</div><div className="text-xs text-[#526158] mt-1">{c.desc}</div></Link>))}
      </div>
    </div>
  );
}
