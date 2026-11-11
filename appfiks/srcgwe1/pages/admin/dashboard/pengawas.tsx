import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";
import { TodoCard, RecentLogAudit } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { rp } from "@/utils/format";

export default function AdminDashboardPengawasPage() {
  const d = useDashboardData();
  const bs = d.statements.balanceSheet;
  const tb = d.statements.trialBalance;
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard Pengawas" description="Pemantauan baca-saja: keseimbangan pembukuan, kepatuhan alur, dan jejak audit." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Neraca Saldo" value={tb.totalDebit === tb.totalCredit ? "Seimbang" : "Selisih"} subValue={rp(tb.totalDebit - tb.totalCredit)} variant={tb.totalDebit === tb.totalCredit ? "highlight" : "default"} />
        <StatCard label="Neraca" value={bs.isBalanced ? "Seimbang" : "Tidak seimbang"} subValue={`aktiva ${rp(bs.assets.total)}`} />
        <StatCard label="Kas & Bank" value={rp(d.cash)} />
        <StatCard label="Angsuran Lewat Tempo" value={d.overdue} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodoCard title="Perlu Diperhatikan" items={[
          { label: "Jurnal masih draf", count: d.journalDrafts, to: ROUTES.admin.akuntansi.jurnal.root },
          { label: "Transaksi kas belum diverifikasi", count: d.txPending, to: ROUTES.admin.keuangan.transaksi.root },
          { label: "Stok di bawah minimum", count: d.lowStock, to: ROUTES.admin.persediaan.barang.root },
          { label: "Hak SHU belum lunas", count: d.shuUnpaid, to: ROUTES.admin.shu.pembayaran },
          { label: "Lihat audit log lengkap", count: 0, to: ROUTES.admin.auditLog },
        ]} />
        <RecentLogAudit limit={8} />
      </div>
    </div>
  );
}
