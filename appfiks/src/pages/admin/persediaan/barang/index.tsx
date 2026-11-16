import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";
import type { MerchandiseItem } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { useEffect, useState } from "react";

// (2) import slice
import { adjustPersediaanItem, createPersediaanItem, fetchPersediaanCategories, fetchPersediaanItems, updatePersediaanItem } from "@/store/slices/persediaanSlice";

type Form = { id?: string; code: string; categoryId: string; name: string; unit: string; minimumStock: number; sellingPrice: number; averageCost: number; isActive: boolean };
const blank = (): Form => ({ code: "", categoryId: "", name: "", unit: "kg", minimumStock: 0, sellingPrice: 0, averageCost: 0, isActive: true });

export default function AdminPersediaanBarangIndexPage() {
  const { persediaan, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canEdit = can("stock.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<Form | null>(null);
  const [adjust, setAdjust] = useState<{ item: MerchandiseItem; qty: number; notes: string } | null>(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const safeCategories = Array.isArray(persediaan.categories) ? persediaan.categories : [];
  const safeItems = Array.isArray(persediaan.items) ? persediaan.items : [];

  useEffect(() => {
    void dispatch(fetchPersediaanCategories());
    void dispatch(fetchPersediaanItems());
  }, [dispatch]);

  const catName = (id?: string) => safeCategories.find((c) => String(c.id) === String(id))?.name ?? "-";
  const columns: Column<MerchandiseItem>[] = [
    { key: "c", header: "Kode", render: (i) => <span className="font-mono font-semibold text-[#09A46E]">{i.code}</span> },
    { key: "n", header: "Barang", render: (i) => <div><div className="font-semibold text-[#17211C]">{i.name}</div><div className="text-[10px] text-[#7A857F]">{catName(i.categoryId)}</div></div> },
    { key: "s", header: "Stok", align: "right", render: (i) => <span className={`tabular-nums font-bold ${i.currentStock <= (i.minimumStock ?? 0) ? "text-amber-700" : ""}`}>{i.currentStock} {i.unit}</span> },
    { key: "h", header: "HPP Rata-rata", align: "right", render: (i) => <span className="tabular-nums">{rp(i.averageCost)}</span> },
    { key: "j", header: "Harga Jual", align: "right", render: (i) => <span className="tabular-nums">{rp(i.sellingPrice)}</span> },
    { key: "v", header: "Nilai", align: "right", render: (i) => <span className="tabular-nums font-semibold">{rp(i.currentStock * i.averageCost)}</span> },
    { key: "t", header: "", render: (i) => (i.isActive ? null : <Badge variant="neutral" size="sm">Nonaktif</Badge>) },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (i: MerchandiseItem) => (
      <div className="flex justify-end gap-3 font-semibold" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...i, categoryId: i.categoryId ?? "", minimumStock: i.minimumStock ?? 0 }); }}>Ubah</button>
        <button type="button" className="text-amber-700 hover:underline cursor-pointer" onClick={() => { setError(""); setAdjust({ item: i, qty: i.currentStock, notes: "" }); }}>Opname</button>
      </div>) }] : []),
  ];

  const save = async () => {
    if (!form || isSaving) return;
    setIsSaving(true);
    setError("");
    try {
      const { id, averageCost, ...data } = form;
      const item = id
        ? await dispatch(updatePersediaanItem({ id, data: { ...data, averageCost } })).unwrap()
        : await dispatch(createPersediaanItem(data)).unwrap();
      notify(`Barang ${item.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan barang.");
    } finally {
      setIsSaving(false);
    }
  };
  const doAdjust = async () => {
    if (!adjust || isAdjusting) return;
    setIsAdjusting(true);
    setError("");
    try {
      await dispatch(adjustPersediaanItem({ id: adjust.item.id, quantity: adjust.qty, notes: adjust.notes })).unwrap();
      notify(`Stok ${adjust.item.name} disesuaikan.`);
      setAdjust(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyesuaikan stok.");
    } finally {
      setIsAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Barang Dagangan" description="Klik baris untuk melihat kartu stok." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Barang</Button>} />
      {notice}
      <Card>
        <DataTable
          rows={safeItems}
          columns={columns}
          rowKey={(i) => i.id}
          searchText={(i) => `${i.code} ${i.name}`}
          searchPlaceholder="Cari kode / nama barang..."
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchPersediaanCategories()),
              dispatch(fetchPersediaanItems()),
            ]);
          }}
          onRowClick={(i) => navigate(ROUTES.admin.persediaan.barang.detail.replace(":id", i.id))}
        />
      </Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Barang" : "Tambah Barang"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="H-007" /></Field><Field label="Kategori"><SelectInput value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Pilih...</option>{safeCategories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectInput></Field></div>
          <Field label="Nama Barang"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3"><Field label="Satuan"><TextInput value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field><Field label="Stok Minimum"><TextInput type="number" min={0} value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: Number(e.target.value) })} /></Field><Field label="Harga Jual"><MoneyInput value={form.sellingPrice} onChange={(n) => setForm({ ...form, sellingPrice: n })} /></Field></div>
          {!form.id && <Field label="HPP Awal" hint="Selanjutnya diperbarui otomatis dari pembelian."><MoneyInput value={form.averageCost} onChange={(n) => setForm({ ...form, averageCost: n })} /></Field>}
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif dijual</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)} disabled={isSaving}>Batal</Button><Button size="sm" onClick={save} disabled={isSaving} loading={isSaving} loadingText="Menyimpan...">Simpan</Button></div>
        </div>)}
      </Modal>

      <Modal isOpen={!!adjust} onClose={() => setAdjust(null)} title="Penyesuaian Stok (Opname)" subtitle={adjust?.item.name} maxWidth="sm">
        {adjust && (<div className="space-y-3 text-xs">
          <p className="text-[#526158]">Stok sistem: <strong>{adjust.item.currentStock} {adjust.item.unit}</strong>. Isi jumlah hasil hitung fisik.</p>
          <Field label="Jumlah Fisik"><TextInput type="number" min={0} step="any" value={adjust.qty} onChange={(e) => setAdjust({ ...adjust, qty: Number(e.target.value) })} /></Field>
          <Field label="Catatan"><TextInput value={adjust.notes} onChange={(e) => setAdjust({ ...adjust, notes: e.target.value })} placeholder="Alasan selisih" /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setAdjust(null)} disabled={isAdjusting}>Batal</Button><Button size="sm" onClick={doAdjust} disabled={isAdjusting} loading={isAdjusting} loadingText="Menyimpan...">Simpan Penyesuaian</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
