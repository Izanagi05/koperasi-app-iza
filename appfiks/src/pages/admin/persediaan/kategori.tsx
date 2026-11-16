import { useEffect, useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import type { MerchandiseCategory } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { fetchPersediaanCategories, fetchPersediaanItems, savePersediaanCategory } from "@/store/slices/persediaanSlice";

const blank = (): Omit<MerchandiseCategory, "id"> & { id?: string } => ({ code: "", name: "", description: "", isActive: true });

export default function AdminPersediaanKategoriPage() {
  const { persediaan, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("stock.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void dispatch(fetchPersediaanCategories());
    void dispatch(fetchPersediaanItems());
  }, [dispatch]);

  const safeItems = Array.isArray(persediaan.items) ? persediaan.items : [];
  const safeCategories = Array.isArray(persediaan.categories) ? persediaan.categories : [];

  const columns: Column<MerchandiseCategory>[] = [
    { key: "c", header: "Kode", render: (c) => <span className="font-mono font-semibold text-[#09A46E]">{c.code}</span> },
    { key: "n", header: "Nama", render: (c) => <span className="font-semibold text-[#17211C]">{c.name}</span> },
    { key: "d", header: "Deskripsi", render: (c) => c.description ?? "-" },
    { key: "i", header: "Jumlah Barang", align: "right", render: (c) => safeItems.filter((i) => String(i.categoryId) === String(c.id)).length },
    { key: "s", header: "Status", render: (c) => <Badge variant={c.isActive ? "success" : "neutral"} size="sm">{c.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (c: MerchandiseCategory) => <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...c }); }}>Ubah</button> }] : []),
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const category = await dispatch(savePersediaanCategory(form)).unwrap();
      notify(`Kategori ${category.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan kategori.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kategori Barang" description="Pengelompokan barang dagangan." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Kategori</Button>} />
      {notice}
      <Card><DataTable rows={safeCategories} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.code} ${c.name}`} /></Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Kategori" : "Tambah Kategori"} maxWidth="sm">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nama"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Deskripsi"><TextInput value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}