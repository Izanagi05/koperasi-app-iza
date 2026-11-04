import { useMe } from "@/hooks/useMe";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoMemberProfile from "@/components/common/NoMemberProfile";
import CalonSteps from "@/components/anggota/CalonSteps";
import MemberTimeline from "@/components/members/MemberTimeline";
import MemberStatusBadge from "@/components/members/MemberStatusBadge";

export default function CalonAnggotaStatusPendaftaranPage() {
  const { me } = useMe();
  if (!me) return <NoMemberProfile />;
  return (
    <div className="space-y-6">
      <PageHeader title="Status Pendaftaran" description="Akun web saja belum menjadikan Anda anggota. Statusnya berubah setelah verifikasi berkas dan pembayaran simpanan pokok." actions={<MemberStatusBadge status={me.status} />} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><Card title="Tahapan"><CalonSteps status={me.status} /></Card><Card title="Riwayat Status"><MemberTimeline memberId={me.id} /></Card></div>
    </div>
  );
}
