import { useState } from "react";
import { useMe } from "@/hooks/useMe";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import ProfileFormModal from "@/components/members/ProfileFormModal";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";

export default function AnggotaProfilPage() {
  const { me, summary, myPinjaman, pengguna } = useMe();
  const [edit, setEdit] = useState(false);
  const [notice, notify] = useNotice();
  if (!me) return <NoAnggotaProfile />;
  const info: Array<[string, string]> = [
    ["No. Anggota", me.memberNumber || me.nomor_anggota || "-"],
    ["NIK", me.nik || "-"],
    ["Tempat/Tgl Lahir", `${me.birthPlace || me.tempat_lahir || "-"}, ${fmtDate(me.birthDate || me.tanggal_lahir || undefined)}`],
    ["Pekerjaan", me.occupation || me.pekerjaan || "-"],
    ["Email", me.email || "-"],
    ["Telepon", me.phone || me.nomor_telepon || "-"],
    ["Alamat", me.address || me.alamat || "-"],
    ["Anggota Sejak", fmtDate(me.activatedAt || me.created_at || undefined)],
    ["Akun Login", pengguna.email || "-"]
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Saya"
        description="Data keanggotaan Anda. Perubahan NIK atau nama sebaiknya disertai dokumen pendukung ke sekretariat."
        actions={
          <>
            <AnggotaStatusBadge status={(me.status as any) || "aktif"} />
            <Button size="sm" variant="secondary" onClick={() => setEdit(true)}>
              Ubah Biodata
            </Button>
          </>
        }
      />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Total Simpanan" value={rp(summary.total)} variant="highlight" /><StatCard label="Simpanan Pokok" value={rp(summary.pokok)} /><StatCard label="Pinjaman Dimiliki" value={myPinjaman.length} /></div>
      <Card title="Biodata"><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">{info.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}</div></Card>
      <ProfileFormModal isOpen={edit} onClose={() => setEdit(false)} anggota={me} onSaved={() => notify("Biodata diperbarui.")} />
    </div>
  );
}
