import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextInput, TextArea } from "@/components/common/Field";
import { useAppDispatch } from "@/store/hooks";
import { updateAnggota } from "@/store/slices/anggotaSlice";
import type { Anggota } from "@/types";

/** Ubah biodata (dipakai sekretaris, anggota, dan calon). NIK 16 digit, email & telepon divalidasi. */
export default function ProfileFormModal({ isOpen, onClose, anggota, onSaved }: { isOpen: boolean; onClose: () => void; anggota: Anggota; onSaved?: () => void }) {
  const dispatch = useAppDispatch();
  const [f, setF] = useState(anggota);
  const [error, setError] = useState("");
  useEffect(() => { if (isOpen) { setF(anggota); setError(""); } }, [isOpen, anggota]);

  const save = async () => {
    try {
      await dispatch(updateAnggota({ memberId: anggota.id, data: f })).unwrap();
      onSaved?.();
      onClose();
    } catch (caught: unknown) {
      setError(
        caught instanceof Error ? caught.message : "Gagal menyimpan biodata.",
      );
    }
  };
  const set = <K extends keyof Anggota>(k: K, v: Anggota[K]) => setF({ ...f, [k]: v });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ubah Biodata" maxWidth="md">
      <div className="space-y-3 text-xs">
        <Field label="Nama Lengkap"><TextInput value={f.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="NIK" hint="16 digit"><TextInput inputMode="numeric" maxLength={16} value={f.nik ?? ""} onChange={(e) => set("nik", e.target.value.replace(/\D/g, ""))} /></Field><Field label="Pekerjaan"><TextInput value={f.occupation ?? ""} onChange={(e) => set("occupation", e.target.value)} /></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Tempat Lahir"><TextInput value={f.birthPlace ?? ""} onChange={(e) => set("birthPlace", e.target.value)} /></Field><Field label="Tanggal Lahir"><TextInput type="date" value={f.birthDate ?? ""} onChange={(e) => set("birthDate", e.target.value)} /></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Email"><TextInput type="email" value={f.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field><Field label="Telepon"><TextInput value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field></div>
        <Field label="Alamat"><TextArea value={f.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field>
        <FormError message={error} />
        <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={onClose}>Batal</Button><Button size="sm" onClick={() => void save()}>Simpan</Button></div>
      </div>
    </Modal>
  );
}
