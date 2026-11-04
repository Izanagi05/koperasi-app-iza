import { useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import PageHeader, { Card } from "@/components/common/PageHeader";
import MemberDocuments from "@/components/members/MemberDocuments";
import { useMemberFlow } from "@/components/members/useMemberFlow";
import { Field, FormError, TextArea } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Member } from "@/types";

export default function AdminKeanggotaanVerifikasiPage() {
  const { members, verify, ops, canVerify } = useMemberFlow();
  const [notice, notify] = useNotice();
  const [reject, setReject] = useState<Member | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const queue = members.filter((m) => m.status === "PENDING_VERIFICATION");

  const approve = (m: Member) => { const e = verify(m.id); notify(e ?? `Berkas ${m.fullName} terverifikasi; menunggu simpanan pokok.`, e ? "error" : "success"); };
  const doReject = () => { if (!reject) return; const r = ops.master.recordVerification(reject.id, "REVISION_REQUIRED", reason); if (!r.ok) return setError(r.message); notify(`Permintaan perbaikan dicatat untuk ${reject.fullName}.`); setReject(null); setReason(""); };

  return (
    <div className="space-y-6">
      <PageHeader title="Verifikasi Keanggotaan" description="Sekretaris mencocokkan dokumen fisik dengan data sistem. Verifikasi disetujui hanya jika semua dokumen unggahan berstatus Diterima." />
      {notice}
      {queue.length === 0 ? <EmptyState title="Antrean Verifikasi Kosong" description="Tidak ada calon anggota yang menunggu verifikasi berkas." /> : queue.map((m) => (
        <Card key={m.id} title={m.fullName} description={`${m.memberNumber} • NIK ${m.nik} • ${m.phone}`} actions={<Link to={ROUTES.admin.keanggotaan.detail.replace(":id", m.id)} className="text-xs font-semibold text-[#0B6B4F] hover:underline">Lihat profil →</Link>}>
          <MemberDocuments memberId={m.id} canVerify={canVerify} onNotify={notify} />
          {canVerify && <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]"><Button variant="secondary" size="sm" onClick={() => { setError(""); setReject(m); }}>Minta Perbaikan</Button><Button size="sm" onClick={() => approve(m)}>Setujui Verifikasi</Button></div>}
        </Card>
      ))}
      <Modal isOpen={!!reject} onClose={() => setReject(null)} title="Minta Perbaikan Berkas" subtitle={reject?.fullName} maxWidth="sm"><div className="space-y-3 text-xs"><Field label="Catatan untuk calon"><TextArea value={reason} onChange={(e) => setReason(e.target.value)} /></Field><FormError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setReject(null)}>Batal</Button><Button size="sm" onClick={doReject}>Kirim</Button></div></div></Modal>
    </div>
  );
}
