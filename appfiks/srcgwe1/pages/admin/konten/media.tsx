import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { CmsMedia } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { deleteCmsMedia, uploadCmsMedia } from "@/store/slices/kontenSlice";

export default function AdminKontenMediaPage() {
  const { konten, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("content.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [del, setDel] = useState<CmsMedia | null>(null);

  const upload = async () => {
    if (!file) return setError("Pilih berkas.");
    if (file.size > 1024 * 1024) return setError("Ukuran maksimal 1 MB.");
    setError("");
    const data = new FormData();
    data.append("file", file);
    data.append("altText", alt);
    try {
      await dispatch(uploadCmsMedia(data)).unwrap();
      notify(`${file.name} diunggah.`);
      setOpen(false);
      setFile(null);
      setAlt("");
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal mengunggah media.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Media" description="Gambar dan PDF untuk halaman publik." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setOpen(true); }}>Unggah Media</Button>} />
      {notice}
      <Card>
        {konten.media.length === 0 ? <EmptyState title="Belum Ada Media" description="Unggah gambar atau PDF untuk dipakai di halaman." /> : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{konten.media.map((m) => (
            <div key={m.id} className="rounded-xl border border-[#DCE3DE] overflow-hidden bg-[#F8FAF7]">
              {m.mimeType.startsWith("image/") ? <img src={m.location} alt={m.altText ?? m.filename} className="w-full h-28 object-cover" /> : <div className="h-28 flex items-center justify-center text-xs font-bold text-[#526158]">PDF</div>}
              <div className="p-2.5 text-[11px]"><div className="font-semibold text-[#17211C] truncate">{m.filename}</div><div className="text-[#7A857F]">{fmtDate(m.createdAt)}</div>{canEdit && <button type="button" className="text-rose-700 font-semibold hover:underline cursor-pointer mt-1" onClick={() => setDel(m)}>Hapus</button>}</div>
            </div>))}</div>)}
      </Card>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Unggah Media" maxWidth="sm"><div className="space-y-3 text-xs"><Field label="Berkas (gambar/PDF, maks 1 MB)"><input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field><Field label="Teks Alternatif"><TextInput value={alt} onChange={(e) => setAlt(e.target.value)} /></Field><FormError message={error} /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Batal</Button><Button size="sm" onClick={upload}>Unggah</Button></div></div></Modal>
      <ConfirmModal isOpen={!!del} onClose={() => setDel(null)} danger title="Hapus Media" message={`Hapus ${del?.filename}?`} confirmLabel="Hapus" onConfirm={async () => { if (!del) return; try { await dispatch(deleteCmsMedia(del.id)).unwrap(); notify("Media dihapus."); } catch (error) { return typeof error === "string" ? error : "Gagal menghapus media."; } }} />
    </div>
  );
}
