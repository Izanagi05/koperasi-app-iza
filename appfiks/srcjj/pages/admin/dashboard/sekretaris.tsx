import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader from "@/components/common/PageHeader";
import { TodoCard, RecentLogAudit } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";

export default function AdminDashboardSekretarisPage() {
  const d = useDashboardData();
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard Sekretaris" description="Keanggotaan, berkas, pengajuan pinjaman, dan konten website." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Anggota Aktif" value={d.activeMembers} variant="highlight" />
        <StatCard label="Menunggu Verifikasi Berkas" value={d.pendingVerification} />
        <StatCard label="Dokumen Belum Diperiksa" value={d.docsPending} />
        <StatCard label="Pengajuan Pinjaman Baru" value={d.loansSubmitted} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TodoCard items={[
          { label: "Verifikasi berkas calon anggota", count: d.pendingVerification, to: ROUTES.admin.keanggotaan.verifikasi },
          { label: "Pengajuan pinjaman perlu ditinjau", count: d.loansSubmitted, to: ROUTES.admin.pinjaman.pengajuan },
          { label: "Halaman website masih draf", count: d.draftPages, to: ROUTES.admin.konten.halaman.root },
        ]} />
        <RecentLogAudit />
      </div>
    </div>
  );
}
