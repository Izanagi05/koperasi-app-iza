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
import type { PinjamanProduct } from "@/types/cooperative-modules";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { savePinjamanProduct } from "@/store/slices/pinjamanSlice";

const blank = (): Omit<PinjamanProduct, "id"> & { id?: string } => ({ code: "", name: "", description: "", forProspectiveMembers: false, isActive: true });

export default function AdminPinjamanJenisPage() {
  const { can } = useModules();
  const dispatch = useAppDispatch();
  const products = useAppSelector((state) => state.pinjaman.products);
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");

  const columns: Column<PinjamanProduct>[] = [
    { key: "c", header: "Kode", render: (p) => <span className="font-mono font-semibold text-[#0B6B4F]">{p.code}</span> },
    { key: "n", header: "Produk", render: (p) => <div><div className="font-semibold text-[#17211C]">{p.name}</div><div className="text-[10px] text-[#7A857F] max-w-md">{p.description}</div></div> },
    { key: "t", header: "Untuk", render: (p) => (p.forProspectiveMembers ? "Calon anggota" : "Anggota aktif") },
    { key: "s", header: "Status", render: (p) => <Badge variant={p.isActive ? "success" : "neutral"} size="sm">{p.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (p: PinjamanProduct) => <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...p }); }}>Ubah</button> }] : []),
  ];
  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const product = await dispatch(savePinjamanProduct(form)).unwrap();
      notify(`Produk ${product.name} disimpan.`);
      setForm(null);
    } catch (saveError) {
      setError(typeof saveError === "string" ? saveError : "Gagal menyimpan produk pinjaman.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Jenis Pinjaman" description="Produk pinjaman koperasi." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Produk</Button>} />
      {notice}
      <Card><DataTable rows={products} columns={columns} rowKey={(p) => p.id} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Produk" : "Tambah Produk"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nama" className="col-span-2"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Deskripsi"><TextArea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.forProspectiveMembers} onChange={(e) => setForm({ ...form, forProspectiveMembers: e.target.checked })} /> Boleh diajukan calon anggota</label>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
