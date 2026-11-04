import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { Field, FormError, TextArea, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import type { SimpananTypeMaster } from "@/types/cooperative-extra";
import { useAppDispatch } from "@/store/hooks";
import { saveSimpananType } from "@/store/slices/referensiSlice";

const blank = (): Omit<SimpananTypeMaster, "id"> & { id?: string } => ({ code: "", name: "", description: "", isActive: true });

export default function AdminSimpananJenisPage() {
  const { referensi, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");

  const columns: Column<SimpananTypeMaster>[] = [
    { key: "c", header: "Kode", render: (t) => <span className="font-mono font-semibold text-[#0B6B4F]">{t.code}</span> },
    { key: "n", header: "Jenis Simpanan", render: (t) => <span className="font-semibold text-[#17211C]">{t.name}</span> },
    { key: "d", header: "Keterangan", render: (t) => t.description ?? "-" },
    { key: "s", header: "Status", render: (t) => <Badge variant={t.isActive ? "success" : "neutral"} size="sm">{t.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (t: SimpananTypeMaster) => <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...t }); }}>Ubah</button> }] : []),
  ];
  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const type = await dispatch(saveSimpananType(form)).unwrap();
      notify(`Jenis ${type.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan jenis simpanan.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Jenis Simpanan" description="Master jenis simpanan koperasi (pokok dan wajib sesuai PRD)." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Jenis</Button>} />
      {notice}
      <Card><DataTable rows={referensi.savingsTypes} columns={columns} rowKey={(t) => t.id} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Jenis" : "Tambah Jenis"} maxWidth="sm">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nama"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Keterangan"><TextArea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
