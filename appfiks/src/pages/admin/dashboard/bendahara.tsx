import { Briefcase, Building2, Clock, Wallet } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { ExecutiveBentoDashboard } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { AdminDashboardSkeleton } from "@/components/ui/Skeleton";
import { rp } from "@/utils/format";

export default function AdminDashboardBendaharaPage() {
  const d = useDashboardData();

  if (d.loading && d.cash === 0 && d.membersTotal === 0) {
    return <AdminDashboardSkeleton />;
  }

  return (
    <ExecutiveBentoDashboard
      roleSubtitle={`Dasbor Bendahara — Kas, simpanan, pinjaman, dan pembukuan tahun ${d.year}.`}
      primaryAction={{
        label: "Catat Kas",
        to: ROUTES.admin.keuangan.transaksi.baru,
      }}
      kpiRow={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Kas & Bank"
            value={rp(d.cash)}
            variant="highlight"
            icon={<Wallet size={18} />}
          />
          <StatCard
            label="Piutang Pinjaman"
            value={rp(d.receivable)}
            subValue={`${d.activeLoans} pinjaman aktif`}
            icon={<Briefcase size={18} />}
          />
          <StatCard
            label="Angsuran Lewat Tempo"
            value={d.overdue}
            subValue="tanpa denda"
            icon={<Clock size={18} />}
          />
          <StatCard
            label="Nilai Aktiva"
            value={rp(d.statements.balanceSheet.assets.total)}
            subValue={
              d.statements.balanceSheet.isBalanced
                ? "neraca seimbang"
                : "neraca tidak seimbang!"
            }
            icon={<Building2 size={18} />}
          />
        </div>
      }
      todoItems={[
        {
          label: "Pinjaman siap dicairkan",
          count: d.loansApproved,
          to: ROUTES.admin.pinjaman.pencairan,
        },
        {
          label: "Calon menunggu simpanan pokok",
          count: d.paymentPending,
          to: ROUTES.admin.keanggotaan.calon,
        },
        {
          label: "Transaksi kas belum diposting",
          count: d.txPending + d.txVerified,
          to: ROUTES.admin.keuangan.transaksi.root,
        },
        {
          label: "Pengeluaran menunggu pembayaran",
          count: d.expensesPending,
          to: ROUTES.admin.keuangan.pengeluaran.root,
        },
        {
          label: "Dokumen persediaan belum diposting",
          count: d.stockDocsOpen,
          to: ROUTES.admin.persediaan.root,
        },
        {
          label: "Jurnal draf",
          count: d.journalDrafts,
          to: ROUTES.admin.akuntansi.jurnal.root,
        },
        {
          label: "Hak SHU belum lunas",
          count: d.shuUnpaid,
          to: ROUTES.admin.shu.pembayaran,
        },
      ]}
    />
  );
}
