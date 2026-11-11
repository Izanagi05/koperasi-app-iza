import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import AnggotaDocuments from "@/components/members/MemberDocuments";
import { useAnggotaFlow } from "@/components/members/useMemberFlow";
import { useNotice } from "@/hooks/useNotice";
import { EmptyState } from "@/components/ui/EmptyState";

export default function AdminKeanggotaanVerifikasiPage() {
  const { anggota, verify, canVerify } = useAnggotaFlow();
  const [notice, notify] = useNotice();
  const queue = anggota.filter((m) => m.status === "PENDING_VERIFICATION");

  const approve = async (anggotaId: string, fullName: string) => {
    try {
      await verify(anggotaId);
      notify(`Berkas ${fullName} berhasil diverifikasi; menunggu simpanan pokok.`);
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Verifikasi anggota gagal diproses.",
        "error",
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Verifikasi Keanggotaan" description="Sekretaris mencocokkan dokumen fisik dengan data sistem. Verifikasi disetujui hanya jika semua dokumen unggahan berstatus Diterima." />
      {notice}
      {queue.length === 0 ? <EmptyState title="Antrean Verifikasi Kosong" description="Tidak ada calon anggota yang menunggu verifikasi berkas." /> : queue.map((m) => (
        <Card key={m.id} title={m.fullName || m.nama_lengkap || "-"} description={`${m.memberNumber || "-"} • NIK ${m.nik || "-"} • ${m.phone || m.nomor_telepon || "-"}`} actions={<Link to={ROUTES.admin.keanggotaan.detail.replace(":id", m.id)} className="text-xs font-semibold text-[#09A46E] hover:underline">Lihat profil →</Link>}>
          <AnggotaDocuments anggotaId={m.id} canVerify={canVerify} onNotify={notify} />
          {canVerify && <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]"><Button size="sm" onClick={() => void approve(m.id, m.fullName || m.nama_lengkap || "Calon")}>Setujui Verifikasi</Button></div>}
        </Card>
      ))}
    </div>
  );
}
