import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import type { FinanceCategory } from "@/types/cooperative-extra";

const blank = (): Omit<FinanceCategory, "id"> & { id?: string } => ({ code: "", name: "", direction: "INCOME", accountingAccountId: "", isActive: true });

export default function AdminKeuanganKategoriPage() {
  const { finance, accounting, ops, can } = useModules();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");

  const columns: Column<FinanceCategory>[] = [
    { key: "c", header: "Kode", render: (c) => <span className="font-mono font-semibold text-[#0B6B4F]">{c.code}</span> },
    { key: "n", header: "Nama Kategori", render: (c) => <span className="font-semibold text-[#17211C]">{c.name}</span> },
    { key: "d", header: "Arah", render: (c) => <StatusBadge status={c.direction} /> },
    { key: "a", header: "Akun Lawan", render: (c) => { const a = accounting.accounts.find((x) => x.id === c.accountingAccountId); return a ? `${a.code} ${a.name}` : <span className="text-amber-700">Belum dipetakan</span>; } },
    { key: "s", header: "Status", render: (c) => <Badge variant={c.isActive ? "success" : "neutral"} size="sm">{c.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (c: FinanceCategory) => <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...c }); }}>Ubah</button> }] : []),
  ];

  const save = () => {
    if (!form) return;
    const r = ops.finance.saveFinanceCategory({ ...form, accountingAccountId: form.accountingAccountId || undefined });
    if (!r.ok) return setError(r.message);
    notify(`Kategori ${r.data.name} disimpan.`);
    setForm(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kategori Kas" description="Kategori menentukan akun lawan saat transaksi diposting ke jurnal." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Kategori</Button>} />
      {notice}
      <Card><DataTable rows={finance.categories} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.code} ${c.name}`} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Kategori" : "Tambah Kategori"} maxWidth="sm">
        {form && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
              <Field label="Arah"><SelectInput value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as FinanceCategory["direction"] })}><option value="INCOME">Pemasukan</option><option value="EXPENSE">Pengeluaran</option><option value="TRANSFER">Mutasi</option></SelectInput></Field>
            </div>
            <Field label="Nama"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Akun Lawan (opsional)" hint="Kosong = akun dipilih saat mencatat transaksi.">
              <SelectInput value={form.accountingAccountId ?? ""} onChange={(e) => setForm({ ...form, accountingAccountId: e.target.value })}><option value="">— tidak dipetakan —</option>{accounting.accounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</SelectInput>
            </Field>
            <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
            <FormError message={error} />
            <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
