import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import AnggotaTimeline from "@/components/members/MemberTimeline";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";

export default function AdminKeanggotaanRiwayatStatusPage() {
  const { id } = useParams();
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const m = anggota.find((x) => x.id === id);
  if (!m) return <EmptyState title="Anggota Tidak Ditemukan" action={<Link to={ROUTES.admin.keanggotaan.root} className="text-[#09A46E] font-semibold text-sm">← Daftar anggota</Link>} />;
  return (
    <div className="space-y-6">
      <PageHeader title={`Riwayat Status — ${m.fullName || m.nama_lengkap || "-"}`} description={m.memberNumber || m.nomor_anggota || "-"} actions={<><AnggotaStatusBadge status={(m.status as any) || 'ACTIVE'} /><Link to={ROUTES.admin.keanggotaan.detail.replace(":id", m.id)} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Profil Anggota</Link></>} />
      <Card><AnggotaTimeline anggotaId={m.id} /></Card>
    </div>
  );
}
