import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, SelectInput, TextArea } from "@/components/common/Field";
import { useModules } from "@/context/ModulesContext";
import { fmtDate } from "@/utils/format";
import type { MemberDocument } from "@/types/cooperative-modules";

const TYPES = [["KTP", "KTP"], ["FORMULIR", "Formulir Pendaftaran"], ["KK", "Kartu Keluarga"], ["FOTO", "Pas Foto"], ["LAINNYA", "Lainnya"]];

/** Daftar dokumen anggota. `canVerify` = sekretaris/ketua; `canUpload` = pemilik berkas / admin. */
export default function MemberDocuments({ memberId, canVerify, canUpload, onNotify }: { memberId: string; canVerify?: boolean; canUpload?: boolean; onNotify?: (m: string, t?: "success" | "error") => void }) {
  const { master, ops } = useModules();
  const docs = master.memberDocuments.filter((d) => d.memberId === memberId);
  const [reject, setReject] = useState<MemberDocument | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [up, setUp] = useState(false);
  const [type, setType] = useState("KTP");
  const [file, setFile] = useState<File | null>(null);

  const accept = (d: MemberDocument) => { const r = ops.master.verifyMemberDocument(d.id, "ACCEPTED"); onNotify?.(r.ok ? "Dokumen diterima." : r.message, r.ok ? "success" : "error"); };
  const doReject = () => { if (!reject) return; const r = ops.master.verifyMemberDocument(reject.id, "REJECTED", reason); if (!r.ok) return setError(r.message); onNotify?.("Dokumen ditolak."); setReject(null); setReason(""); };
  const doUpload = () => {
    if (!file) return setError("Pilih berkas.");
    if (file.size > 2 * 1024 * 1024) return setError("Ukuran maksimal 2 MB.");
    const r = ops.master.uploadMemberDocument(memberId, { type, filename: file.name });
    if (!r.ok) return setError(r.message);
    onNotify?.(`Dokumen ${file.name} dicatat. (Tanpa backend, hanya nama berkas yang disimpan.)`);
    setUp(false); setFile(null);
  };

  return (
    <div className="space-y-3">
      {docs.length === 0 && <p className="text-xs text-[#526158]">Belum ada dokumen. Berkas fisik tetap diperiksa langsung oleh sekretaris.</p>}
      {docs.map((d) => (
        <div key={d.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]">
          <div className="text-xs"><div className="font-semibold text-[#17211C]">{TYPES.find((t) => t[0] === d.type)?.[1] ?? d.type}</div><div className="text-[#7A857F]">{d.originalFilename} • diunggah {d.uploadedBy}{d.verifiedBy ? ` • diperiksa ${d.verifiedBy} (${fmtDate(d.verifiedAt)})` : ""}</div>{d.verificationNotes && <div className="text-rose-700 mt-0.5">Catatan: {d.verificationNotes}</div>}</div>
          <div className="flex items-center gap-3"><StatusBadge status={d.verificationStatus} />{canVerify && d.verificationStatus === "PENDING" && (<><button type="button" className="text-xs font-semibold text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => accept(d)}>Terima</button><button type="button" className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer" onClick={() => { setError(""); setReject(d); }}>Tolak</button></>)}</div>
        </div>
      ))}
      {canUpload && <Button size="sm" variant="secondary" onClick={() => { setError(""); setUp(true); }}>+ Unggah Dokumen</Button>}

      <Modal isOpen={!!reject} onClose={() => setReject(null)} title="Tolak Dokumen" maxWidth="sm"><div className="space-y-3 text-xs"><Field label="Alasan Penolakan"><TextArea value={reason} onChange={(e) => setReason(e.target.value)} /></Field><FormError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setReject(null)}>Batal</Button><Button variant="danger" size="sm" onClick={doReject}>Tolak</Button></div></div></Modal>
      <Modal isOpen={up} onClose={() => setUp(false)} title="Unggah Dokumen" maxWidth="sm"><div className="space-y-3 text-xs"><Field label="Jenis"><SelectInput value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</SelectInput></Field><Field label="Berkas (maks 2 MB)"><input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs" /></Field><FormError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setUp(false)}>Batal</Button><Button size="sm" onClick={doUpload}>Unggah</Button></div></div></Modal>
    </div>
  );
}
