import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { FormError } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import ModalKategoriTransaksiKeuangan, {
  type FormulirKategoriKeuangan,
} from "@/components/keuangan/ModalKategoriTransaksiKeuangan";
import type { KeuanganCategory } from "@/types/cooperative-extra";
import { useAppDispatch } from "@/store/hooks";
import { saveKeuanganCategory } from "@/store/slices/keuanganSlice";

const blank = (): FormulirKategoriKeuangan => ({
  code: "",
  name: "",
  direction: "INCOME",
  reportGroup: "PENDAPATAN",
  requiresVerification: false,
  isActive: true,
});

export default function AdminKeuanganKategoriPage() {
  const { keuangan, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<FormulirKategoriKeuangan | null>(null);
  const [error, setError] = useState("");

  const columns: Column<KeuanganCategory>[] = [
    { key: "c", header: "Kode", render: (c) => <span className="font-mono font-semibold text-[#0B6B4F]">{c.code}</span> },
    { key: "n", header: "Nama Kategori", render: (c) => <span className="font-semibold text-[#17211C]">{c.name}</span> },
    { key: "d", header: "Arah", render: (c) => c.direction === "INCOME" ? "Pemasukan" : c.direction === "EXPENSE" ? "Pengeluaran" : "Mutasi" },
    { key: "g", header: "Kelompok Laporan", render: (c) => c.reportGroup },
    { key: "p", header: "Pos Laporan", render: (c) => c.reportPosition ?? "-" },
    { key: "s", header: "Status", render: (c) => <Badge variant={c.isActive ? "success" : "neutral"} size="sm">{c.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (c: KeuanganCategory) => <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...c }); }}>Ubah</button> }] : []),
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const category = await dispatch(saveKeuanganCategory(form)).unwrap();
      notify(`Kategori ${category.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan kategori.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kategori Transaksi Keuangan" description="Kelola arah transaksi dan pengelompokan untuk laporan keuangan." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Kategori</Button>} />
      {notice}
      <FormError message={keuangan.error ?? ""} />
      <Card><DataTable rows={keuangan.categories} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.code} ${c.name}`} /></Card>
      <ModalKategoriTransaksiKeuangan
        value={form}
        error={error}
        onChange={setForm}
        onClose={() => setForm(null)}
        onSave={() => void save()}
      />
    </div>
  );
}
