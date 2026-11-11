import { useMe } from "@/hooks/useMe";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import CalonSteps from "@/components/anggota/CalonSteps";
import AnggotaTimeline from "@/components/members/MemberTimeline";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";

export default function CalonAnggotaStatusPendaftaranPage() {
  const { me } = useMe();
  if (!me) return <NoAnggotaProfile />;
  const memberStatus = (me.status as any) || "calon";
  return (
    <div className="space-y-6">
      <PageHeader
        title="Status Pendaftaran"
        description="Akun web saja belum menjadikan Anda anggota. Statusnya berubah setelah verifikasi berkas dan pembayaran simpanan pokok."
        actions={<AnggotaStatusBadge status={memberStatus} />}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Tahapan"><CalonSteps status={memberStatus} /></Card>
        <Card title="Riwayat Status"><AnggotaTimeline anggotaId={me.id} /></Card>
      </div>
    </div>
  );
}
