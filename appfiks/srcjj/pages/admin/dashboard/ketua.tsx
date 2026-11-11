import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";
import { TodoCard, RecentLogAudit } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { rp } from "@/utils/format";

export default function AdminDashboardKetuaPage() {
  const d = useDashboardData();
  const p = d.statements.profitAndLoss;
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard Ketua" description={`Ringkasan koperasi tahun buku ${d.year}.`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Kas & Bank" value={rp(d.cash)} variant="highlight" />
        <StatCard label="Anggota Aktif" value={d.activeMembers} subValue={`${d.pendingVerification + d.paymentPending} calon dalam proses`} />
        <StatCard label="Piutang Pinjaman" value={rp(d.receivable)} subValue={`${d.activeLoans} pinjaman berjalan`} />
        <StatCard label="SHU Setelah Pajak (berjalan)" value={rp(p.shuSetelahPajak)} subValue={`sebelum pajak ${rp(p.shuSebelumPajak)}`} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodoCard items={[
          { label: "Pinjaman menunggu persetujuan", count: d.loansUnderReview, to: ROUTES.admin.pinjaman.persetujuan },
          { label: "Perhitungan SHU menunggu persetujuan", count: d.shuToApprove, to: ROUTES.admin.shu.perhitungan.root },
          { label: "Pengeluaran menunggu proses", count: d.expensesPending, to: ROUTES.admin.keuangan.pengeluaran.root },
          { label: "Transaksi kas menunggu verifikasi", count: d.txPending, to: ROUTES.admin.keuangan.transaksi.root },
        ]} />
        <RecentLogAudit />
      </div>
    </div>
  );
}
