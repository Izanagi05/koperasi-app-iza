import { Briefcase, FileText, UserCheck, Users } from "lucide-react";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { ExecutiveBentoDashboard } from "@/components/dashboard/DashboardParts";
import { useDashboardData } from "@/hooks/useDashboardData";
import { AdminDashboardSkeleton } from "@/components/ui/Skeleton";

export default function AdminDashboardSekretarisPage() {
  const d = useDashboardData();

  if (d.loading && d.membersTotal === 0) {
    return <AdminDashboardSkeleton />;
  }

  return (
    <ExecutiveBentoDashboard
      roleSubtitle={`Dasbor Sekretaris — Keanggotaan, berkas verifikasi, pengajuan pinjaman, dan konten website.`}
      primaryAction={{
        label: `Verifikasi (${d.pendingVerification})`,
        to: ROUTES.admin.keanggotaan.verifikasi,
      }}
      kpiRow={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Anggota Aktif"
            value={d.activeMembers}
            variant="highlight"
            icon={<Users size={18} />}
          />
          <StatCard
            label="Menunggu Verifikasi Berkas"
            value={d.pendingVerification}
            subValue="validasi dokumen KTP & profil"
            icon={<UserCheck size={18} />}
          />
          <StatCard
            label="Dokumen Belum Diperiksa"
            value={d.docsPending}
            icon={<FileText size={18} />}
          />
          <StatCard
            label="Pengajuan Pinjaman Baru"
            value={d.loansSubmitted}
            icon={<Briefcase size={18} />}
          />
        </div>
      }
      todoItems={[
        {
          label: "Verifikasi berkas calon anggota",
          count: d.pendingVerification,
          to: ROUTES.admin.keanggotaan.verifikasi,
        },
        {
          label: "Pengajuan pinjaman perlu ditinjau",
          count: d.loansSubmitted,
          to: ROUTES.admin.pinjaman.pengajuan,
        },
        {
          label: "Kelola konten website",
          count: 0,
          to: ROUTES.admin.konten.root,
        },
      ]}
    />
  );
}
