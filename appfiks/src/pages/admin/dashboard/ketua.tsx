import { Briefcase, Coins, TrendingUp, Users } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { ExecutiveBentoDashboard } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { AdminDashboardSkeleton } from "@/components/ui/Skeleton";
import { rp } from "@/utils/format";

export default function AdminDashboardKetuaPage() {
  const d = useDashboardData();

  if (d.loading && d.cash === 0 && d.membersTotal === 0) {
    return <AdminDashboardSkeleton />;
  }

  const p = d.statements.profitAndLoss;

  return (
    <ExecutiveBentoDashboard
      roleSubtitle={`Ringkasan eksekutif Ketua Pengurus Koperasi tahun buku ${d.year}.`}
      primaryAction={{
        label: "Kelola Pengurus",
        to: ROUTES.admin.pengguna.root,
      }}
      kpiRow={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Kas & Bank"
            value={rp(d.cash)}
            variant="highlight"
            icon={<Coins size={18} />}
          />
          <StatCard
            label="Anggota Aktif"
            value={d.activeMembers}
            subValue={`${d.pendingVerification + d.paymentPending} calon dalam proses`}
            icon={<Users size={18} />}
          />
          <StatCard
            label="Piutang Pinjaman"
            value={rp(d.receivable)}
            subValue={`${d.activeLoans} pinjaman berjalan`}
            icon={<Briefcase size={18} />}
          />
          <StatCard
            label="SHU Setelah Pajak (Berjalan)"
            value={rp(p.shuSetelahPajak)}
            subValue={`sebelum pajak ${rp(p.shuSebelumPajak)}`}
            icon={<TrendingUp size={18} />}
          />
        </div>
      }
      todoItems={[
        {
          label: "Pinjaman menunggu persetujuan",
          count: d.loansUnderReview,
          to: ROUTES.admin.pinjaman.persetujuan,
        },
        {
          label: "Perhitungan SHU menunggu persetujuan",
          count: d.shuToApprove,
          to: ROUTES.admin.shu.perhitungan.root,
        },
        {
          label: "Pengeluaran menunggu proses",
          count: d.expensesPending,
          to: ROUTES.admin.keuangan.pengeluaran.root,
        },
        {
          label: "Transaksi kas menunggu verifikasi",
          count: d.txPending,
          to: ROUTES.admin.keuangan.transaksi.root,
        },
      ]}
    />
  );
}
