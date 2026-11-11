import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { SystemSetting } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { updateCmsSetting } from "@/store/slices/kontenSlice";

const GROUPS: Array<[string, string]> = [["koperasi", "Profil Koperasi"], ["simpanan", "Simpanan"], ["pinjaman", "Pinjaman"], ["shu", "SHU"]];

export default function AdminPengaturanPage() {
  const { konten, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();
  const [edit, setEdit] = useState<SystemSetting | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const show = (s: SystemSetting) => (s.valueType === "BOOLEAN" ? (s.value ? "Ya" : "Tidak") : s.valueType === "INTEGER" && typeof s.value === "number" && s.key !== "pinjaman.periode_bulan" ? s.value.toLocaleString("id-ID") : String(s.value));
  const save = async () => {
    if (!edit) return;
    let parsedValue: unknown = value;
    if (edit.valueType === "INTEGER") {
      if (!/^\d+$/.test(value.trim())) return setError("Harus bilangan bulat tidak negatif.");
      parsedValue = Number(value);
    } else if (edit.valueType === "DECIMAL") {
      const number = Number(value.replace(",", "."));
      if (!Number.isFinite(number) || number < 0) return setError("Harus angka tidak negatif.");
      parsedValue = number;
    } else if (edit.valueType === "BOOLEAN") {
      parsedValue = value === "true";
    } else if (!value.trim()) {
      return setError("Nilai wajib diisi.");
    }

    setError("");
    try {
      await dispatch(updateCmsSetting({ key: edit.key, value: parsedValue })).unwrap();
      notify(`Pengaturan ${edit.key} disimpan.`);
      setEdit(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan pengaturan.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan Sistem" description="Parameter koperasi. Catatan: perhitungan simpanan/pinjaman saat ini masih memakai konstanta di config/constants/rules.ts; nilai di sini akan menjadi sumber setelah dihubungkan ke backend." />
      {notice}
      {GROUPS.map(([prefix, label]) => (
        <Card key={prefix} title={label}>
          <div className="divide-y divide-[#F0F3EF]">
            {konten.settings.filter((s) => s.key.startsWith(`${prefix}.`)).map((s) => (
              <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-xs">
                <div><div className="font-semibold text-[#17211C]">{s.description ?? s.key}</div><div className="font-mono text-[10px] text-[#7A857F]">{s.key} • diubah {s.updatedBy}, {fmtDate(s.updatedAt)}</div></div>
                <div className="flex items-center gap-4"><span className="font-bold text-[#17211C]">{show(s)}</span>{canEdit && <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setEdit(s); setValue(String(s.value)); setError(""); }}>Ubah</button>}</div>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Modal isOpen={!!edit} onClose={() => setEdit(null)} title="Ubah Pengaturan" subtitle={edit?.key} maxWidth="sm">
        {edit && (<div className="space-y-3 text-xs">
          <Field label={edit.description ?? edit.key}>{edit.valueType === "BOOLEAN" ? <SelectInput value={value} onChange={(e) => setValue(e.target.value)}><option value="true">Ya</option><option value="false">Tidak</option></SelectInput> : <TextInput value={value} onChange={(e) => setValue(e.target.value)} />}</Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEdit(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
