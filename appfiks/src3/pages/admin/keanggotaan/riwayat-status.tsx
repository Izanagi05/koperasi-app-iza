import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useApp } from "@/context/AppContext";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import MemberTimeline from "@/components/members/MemberTimeline";
import MemberStatusBadge from "@/components/members/MemberStatusBadge";

export default function AdminKeanggotaanRiwayatStatusPage() {
  const { id } = useParams();
  const { members } = useApp();
  const m = members.find((x) => x.id === id);
  if (!m) return <EmptyState title="Anggota Tidak Ditemukan" action={<Link to={ROUTES.admin.keanggotaan.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar anggota</Link>} />;
  return (
    <div className="space-y-6">
      <PageHeader title={`Riwayat Status — ${m.fullName}`} description={m.memberNumber} actions={<><MemberStatusBadge status={m.status} /><Link to={ROUTES.admin.keanggotaan.detail.replace(":id", m.id)} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Profil Anggota</Link></>} />
      <Card><MemberTimeline memberId={m.id} /></Card>
    </div>
  );
}
