import { useState } from "react";
import { useMe } from "@/hooks/useMe";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import ProfileFormModal from "@/components/members/ProfileFormModal";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";

export default function CalonAnggotaProfilPage() {
  const { me } = useMe();
  const [edit, setEdit] = useState(false);
  const [notice, notify] = useNotice();
  if (!me) return <NoAnggotaProfile />;
  const locked = me.status !== "PENDING_VERIFICATION";
  const info: Array<[string, string]> = [["No. Pendaftaran", me.memberNumber], ["Nama", me.fullName], ["NIK", me.nik], ["Tempat/Tgl Lahir", `${me.birthPlace}, ${fmtDate(me.birthDate)}`], ["Pekerjaan", me.occupation], ["Email", me.email], ["Telepon", me.phone], ["Alamat", me.address]];
  return (
    <div className="space-y-6">
      <PageHeader title="Profil Calon Anggota" description="Pastikan data sama dengan KTP agar verifikasi berkas lancar." actions={<><AnggotaStatusBadge status={me.status} />{!locked && <Button size="sm" variant="secondary" onClick={() => setEdit(true)}>Ubah Biodata</Button>}</>} />
      {notice}
      {locked && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">Biodata dikunci karena berkas sudah diverifikasi. Hubungi sekretariat bila ada koreksi.</div>}
      <Card><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">{info.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}</div></Card>
      <ProfileFormModal isOpen={edit} onClose={() => setEdit(false)} anggota={me} onSaved={() => notify("Biodata diperbarui.")} />
    </div>
  );
}
