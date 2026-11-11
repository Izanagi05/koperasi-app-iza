import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";
import { TodoCard, RecentLogAudit } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { rp } from "@/utils/format";

export default function AdminDashboardBendaharaPage() {
  const d = useDashboardData();
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard Bendahara" description={`Kas, simpanan, pinjaman, dan pembukuan tahun ${d.year}.`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Kas & Bank" value={rp(d.cash)} variant="highlight" />
        <StatCard label="Piutang Pinjaman" value={rp(d.receivable)} />
        <StatCard label="Angsuran Lewat Tempo" value={d.overdue} subValue="tanpa denda" />
        <StatCard label="Nilai Aktiva" value={rp(d.statements.balanceSheet.assets.total)} subValue={d.statements.balanceSheet.isBalanced ? "neraca seimbang" : "neraca tidak seimbang!"} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodoCard items={[
          { label: "Pinjaman siap dicairkan", count: d.loansApproved, to: ROUTES.admin.pinjaman.pencairan },
          { label: "Calon menunggu simpanan pokok", count: d.paymentPending, to: ROUTES.admin.keanggotaan.calon },
          { label: "Transaksi kas belum diposting", count: d.txPending + d.txVerified, to: ROUTES.admin.keuangan.transaksi.root },
          { label: "Pengeluaran menunggu pembayaran", count: d.expensesPending, to: ROUTES.admin.keuangan.pengeluaran.root },
          { label: "Dokumen persediaan belum diposting", count: d.stockDocsOpen, to: ROUTES.admin.persediaan.root },
          { label: "Jurnal draf", count: d.journalDrafts, to: ROUTES.admin.akuntansi.jurnal.root },
          { label: "Hak SHU belum lunas", count: d.shuUnpaid, to: ROUTES.admin.shu.pembayaran },
        ]} />
        <RecentLogAudit />
      </div>
    </div>
  );
}
