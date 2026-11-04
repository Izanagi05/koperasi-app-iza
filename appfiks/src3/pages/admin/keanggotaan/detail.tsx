import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import MemberStatusBadge from "@/components/members/MemberStatusBadge";
import MemberDocuments from "@/components/members/MemberDocuments";
import MemberTimeline from "@/components/members/MemberTimeline";
import ProfileFormModal from "@/components/members/ProfileFormModal";
import { useMemberFlow } from "@/components/members/useMemberFlow";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";

export default function AdminKeanggotaanDetailPage() {
  const { id } = useParams();
  const { loans, getMemberSavingsSummary } = useApp();
  const { members, canVerify } = useMemberFlow();
  const [notice, notify] = useNotice();
  const [edit, setEdit] = useState(false);
  const m = members.find((x) => x.id === id);
  if (!m) return <EmptyState title="Anggota Tidak Ditemukan" action={<Link to={ROUTES.admin.keanggotaan.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar anggota</Link>} />;

  const sv = getMemberSavingsSummary(m.id);
  const myLoans = loans.filter((l) => l.memberId === m.id);
  const info: Array<[string, string]> = [["No. Anggota", m.memberNumber], ["NIK", m.nik], ["Tempat/Tgl Lahir", `${m.birthPlace}, ${fmtDate(m.birthDate)}`], ["Pekerjaan", m.occupation], ["Email", m.email], ["Telepon", m.phone], ["Alamat", m.address], ["Tanggal Daftar", fmtDate(m.registrationDate)], ["Diverifikasi", m.verifiedAt ? `${fmtDate(m.verifiedAt)} oleh ${m.verifiedBy}` : "-"], ["Diaktifkan", fmtDate(m.activatedAt)], ["No. Kuitansi Simp. Pokok", m.simpananPokokReceiptNumber ?? "-"]];

  return (
    <div className="space-y-6">
      <PageHeader title={m.fullName} description={`${m.memberNumber}`} actions={<><Link to={ROUTES.admin.keanggotaan.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar</Link><MemberStatusBadge status={m.status} />{canVerify && <Button size="sm" variant="secondary" onClick={() => setEdit(true)}>Ubah Biodata</Button>}</>} />
      {notice}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Simpanan Pokok" value={rp(sv.pokok)} /><StatCard label="Simpanan Wajib" value={rp(sv.wajib)} /><StatCard label="Total Simpanan" value={rp(sv.total)} variant="highlight" /><StatCard label="Pinjaman" value={myLoans.length} subValue={rp(myLoans.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status)).reduce((s, l) => s + l.remainingBalance, 0)) + " sisa"} /></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Biodata" className="lg:col-span-2"><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">{info.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}</div></Card>
        <Card title="Riwayat Status"><MemberTimeline memberId={m.id} /></Card>
      </div>
      <Card title="Dokumen" actions={<Link to={ROUTES.admin.keanggotaan.dokumen.replace(":id", m.id)} className="text-xs font-semibold text-[#0B6B4F] hover:underline">Halaman dokumen →</Link>}><MemberDocuments memberId={m.id} canVerify={canVerify} onNotify={notify} /></Card>
      <ProfileFormModal isOpen={edit} onClose={() => setEdit(false)} member={m} onSaved={() => notify("Biodata diperbarui.")} />
    </div>
  );
}
