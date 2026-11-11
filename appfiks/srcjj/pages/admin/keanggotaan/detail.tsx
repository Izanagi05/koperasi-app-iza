import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import AnggotaDocuments from "@/components/members/MemberDocuments";
import AnggotaTimeline from "@/components/members/MemberTimeline";
import ProfileFormModal from "@/components/members/ProfileFormModal";
import { useAnggotaFlow } from "@/components/members/useMemberFlow";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";

export default function AdminKeanggotaanDetailPage() {
  const { id } = useParams();
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const { anggota, canVerify } = useAnggotaFlow();
  const [notice, notify] = useNotice();
  const [edit, setEdit] = useState(false);
  const m = anggota.find((x) => x.id === id);
  if (!m) return <EmptyState title="Anggota Tidak Ditemukan" action={<Link to={ROUTES.admin.keanggotaan.root} className="text-[#09A46E] font-semibold text-sm">← Daftar anggota</Link>} />;

  const anggotaSimpanan = simpanan.filter((entry) => entry.memberId === m.id);
  const sv = {
    pokok: anggotaSimpanan.filter((entry) => entry.type === "POKOK").reduce((sum, entry) => sum + entry.amount, 0),
    wajib: anggotaSimpanan.filter((entry) => entry.type === "WAJIB").reduce((sum, entry) => sum + entry.amount, 0),
  };
  const totalSimpanan = sv.pokok + sv.wajib;
  const myPinjaman = pinjaman.filter((l) => l.memberId === m.id);
  const info: Array<[string, string]> = [
    ["No. Anggota", m.memberNumber || m.nomor_anggota || "-"],
    ["NIK", m.nik || "-"],
    ["Tempat/Tgl Lahir", `${m.birthPlace || m.tempat_lahir || "-"}, ${fmtDate(m.birthDate || m.tanggal_lahir || undefined)}`],
    ["Pekerjaan", m.occupation || m.pekerjaan || "-"],
    ["Email", m.email || "-"],
    ["Telepon", m.phone || m.nomor_telepon || "-"],
    ["Alamat", m.address || m.alamat || "-"],
    ["Tanggal Daftar", fmtDate(m.registrationDate || m.created_at || undefined)],
    ["Diverifikasi", m.verifiedAt ? `${fmtDate(m.verifiedAt)} oleh ${m.verifiedBy || "-"}` : "-"],
    ["Diaktifkan", fmtDate(m.activatedAt || undefined)],
    ["No. Kuitansi Simp. Pokok", m.simpananPokokReceiptNumber ?? "-"],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={m.fullName || m.nama_lengkap || m.name || "-"}
        description={`${m.memberNumber || m.nomor_anggota || "-"}`}
        actions={
          <>
            <Link to={ROUTES.admin.keanggotaan.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar</Link>
            <AnggotaStatusBadge status={(m.status as any) || 'ACTIVE'} />
            {canVerify && <Button size="sm" variant="secondary" onClick={() => setEdit(true)}>Ubah Biodata</Button>}
          </>
        }
      />
      {notice}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Simpanan Pokok" value={rp(sv.pokok)} /><StatCard label="Simpanan Wajib" value={rp(sv.wajib)} /><StatCard label="Total Simpanan" value={rp(totalSimpanan)} variant="highlight" /><StatCard label="Pinjaman" value={myPinjaman.length} subValue={rp(myPinjaman.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status)).reduce((s, l) => s + l.remainingBalance, 0)) + " sisa"} /></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Biodata" className="lg:col-span-2"><div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">{info.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}</div></Card>
        <Card title="Riwayat Status"><AnggotaTimeline anggotaId={m.id} /></Card>
      </div>
      <Card title="Dokumen" actions={<Link to={ROUTES.admin.keanggotaan.dokumen.replace(":id", m.id)} className="text-xs font-semibold text-[#09A46E] hover:underline">Halaman dokumen →</Link>}><AnggotaDocuments anggotaId={m.id} canVerify={canVerify} onNotify={notify} /></Card>
      <ProfileFormModal isOpen={edit} onClose={() => setEdit(false)} anggota={m} onSaved={() => notify("Biodata diperbarui.")} />
    </div>
  );
}
