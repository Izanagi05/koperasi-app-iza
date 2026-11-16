import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, TextArea, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { validateScheme } from "@/services/shuEngine";
import type { ShuScheme } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { createShuScheme, updateShuScheme } from "@/store/slices/shuSlice";

const blank = () => ({ code: "", name: "", description: "", fiscalYear: new Date().getFullYear(), allocationBasis: "SHU setelah pajak" });

export default function AdminShuSkemaIndexPage() {
  const { shu, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canEdit = can("shu.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<(ReturnType<typeof blank> & { id?: string }) | null>(null);
  const [error, setError] = useState("");
  const safeSchemes = Array.isArray(shu.schemes) ? shu.schemes : [];
  const safeComponents = Array.isArray(shu.schemeComponents) ? shu.schemeComponents : [];

  const columns: Column<ShuScheme>[] = [
    { key: "c", header: "Kode", render: (s) => <span className="font-mono font-semibold text-[#09A46E]">{s.code}</span> },
    { key: "n", header: "Skema", render: (s) => <div><div className="font-semibold text-[#17211C]">{s.name}</div><div className="text-[10px] text-[#7A857F] max-w-md">{s.description}</div></div> },
    { key: "y", header: "Tahun", render: (s) => s.fiscalYear },
    { key: "k", header: "Komponen", align: "right", render: (s) => { const components = shu.schemeComponentsSchemeId === s.id ? safeComponents : null; const v = components ? validateScheme(components) : null; return <span className={v && !v.valid ? "text-amber-700 font-semibold" : ""}>{components?.length ?? "—"}{v && !v.valid ? " ⚠" : ""}</span>; } },
    { key: "s", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (s: ShuScheme) => s.status !== "APPROVED" ? <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setError(""); setForm({ id: s.id, code: s.code, name: s.name, description: s.description ?? "", fiscalYear: s.fiscalYear, allocationBasis: s.allocationBasis }); }}>Ubah</button> : null }] : []),
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const { id, ...data } = form;
      const scheme = id
        ? await dispatch(updateShuScheme({ id, data })).unwrap()
        : await dispatch(createShuScheme(data)).unwrap();
      notify(`Skema ${scheme.name} disimpan. Atur komponennya pada halaman detail.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan skema SHU.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Skema Pembagian SHU" description="Skema tahun yang berbeda tidak boleh dicampur. Skema alternatif dari lembar lain disimpan sebagai DRAF sampai dikonfirmasi koperasi." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Skema Baru</Button>} />
      {notice}
      <Card><DataTable rows={safeSchemes} columns={columns} rowKey={(s) => s.id} onRowClick={(s) => navigate(ROUTES.admin.shu.skema.detail.replace(":id", s.id))} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Skema" : "Skema Baru"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Tahun Buku"><TextInput type="number" value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: Number(e.target.value) })} /></Field><Field label="Basis"><TextInput value={form.allocationBasis} onChange={(e) => setForm({ ...form, allocationBasis: e.target.value })} /></Field></div>
          <Field label="Nama Skema"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Deskripsi"><TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
