import { Clock, FileSpreadsheet, ShieldCheck, Wallet } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { ExecutiveBentoDashboard } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { AdminDashboardSkeleton } from "@/components/ui/Skeleton";
import { rp } from "@/utils/format";

export default function AdminDashboardPengawasPage() {
  const d = useDashboardData();

  if (d.loading && d.cash === 0 && d.membersTotal === 0) {
    return <AdminDashboardSkeleton />;
  }

  const bs = d.statements.balanceSheet;
  const tb = d.statements.trialBalance;

  return (
    <ExecutiveBentoDashboard
      roleSubtitle="Dasbor Badan Pengawas — Pemantauan baca-saja keseimbangan pembukuan, kepatuhan alur, dan jejak audit."
      primaryAction={{
        label: "Audit Log",
        to: ROUTES.admin.auditLog,
      }}
      kpiRow={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Neraca Saldo"
            value={tb.totalDebit === tb.totalCredit ? "Seimbang" : "Selisih"}
            subValue={rp(tb.totalDebit - tb.totalCredit)}
            variant={
              tb.totalDebit === tb.totalCredit ? "highlight" : "default"
            }
            icon={<ShieldCheck size={18} />}
          />
          <StatCard
            label="Neraca"
            value={bs.isBalanced ? "Seimbang" : "Tidak seimbang"}
            subValue={`aktiva ${rp(bs.assets.total)}`}
            icon={<FileSpreadsheet size={18} />}
          />
          <StatCard
            label="Kas & Bank"
            value={rp(d.cash)}
            icon={<Wallet size={18} />}
          />
          <StatCard
            label="Angsuran Lewat Tempo"
            value={d.overdue}
            icon={<Clock size={18} />}
          />
        </div>
      }
      todoTitle="Perlu Diperhatikan"
      todoItems={[
        {
          label: "Jurnal masih draf",
          count: d.journalDrafts,
          to: ROUTES.admin.akuntansi.jurnal.root,
        },
        {
          label: "Transaksi kas belum diverifikasi",
          count: d.txPending,
          to: ROUTES.admin.keuangan.transaksi.root,
        },
        {
          label: "Stok di bawah minimum",
          count: d.lowStock,
          to: ROUTES.admin.persediaan.barang.root,
        },
        {
          label: "Hak SHU belum lunas",
          count: d.shuUnpaid,
          to: ROUTES.admin.shu.pembayaran,
        },
        {
          label: "Lihat audit log lengkap",
          count: 0,
          to: ROUTES.admin.auditLog,
        },
      ]}
      auditLimit={8}
    />
  );
}
