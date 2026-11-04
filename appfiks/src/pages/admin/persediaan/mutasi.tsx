import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { SelectInput } from "@/components/common/Field";
import { fmtDate, rp } from "@/utils/format";
import type { PersediaanMovement } from "@/types/cooperative-modules";

const TYPE: Record<string, string> = { OPENING_STOCK: "Stok Awal", PURCHASE_IN: "Pembelian", SALE_OUT: "Penjualan", ADJUSTMENT: "Penyesuaian", RETURN_IN: "Retur Masuk", RETURN_OUT: "Retur Keluar" };

export default function AdminPersediaanMutasiPage() {
  const { persediaan } = useModules();
  const [type, setType] = useState("ALL");
  const [itemId, setItemId] = useState("ALL");
  const item = (id: string) => persediaan.items.find((i) => i.id === id);
  const rows = persediaan.movements.filter((m) => (type === "ALL" || m.type === type) && (itemId === "ALL" || m.itemId === itemId)).slice().sort((a, b) => b.date.localeCompare(a.date));

  const columns: Column<PersediaanMovement>[] = [
    { key: "d", header: "Tanggal", render: (m) => fmtDate(m.date) },
    { key: "i", header: "Barang", render: (m) => <span><span className="font-mono text-[#0B6B4F] font-semibold">{item(m.itemId)?.code}</span> {item(m.itemId)?.name}</span> },
    { key: "t", header: "Jenis", render: (m) => TYPE[m.type] ?? m.type },
    { key: "in", header: "Masuk", align: "right", render: (m) => (m.quantityIn ? <span className="tabular-nums text-emerald-700 font-semibold">{m.quantityIn}</span> : "") },
    { key: "out", header: "Keluar", align: "right", render: (m) => (m.quantityOut ? <span className="tabular-nums text-rose-700 font-semibold">{m.quantityOut}</span> : "") },
    { key: "c", header: "HPP/Unit", align: "right", render: (m) => rp(m.unitCost) },
    { key: "v", header: "Nilai", align: "right", render: (m) => <span className="tabular-nums font-semibold">{rp(m.value)}</span> },
    { key: "s", header: "Sumber", render: (m) => m.notes ?? m.sourceModule ?? "" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Mutasi Stok" description="Riwayat semua pergerakan stok. Data ini bersifat catatan (tidak diubah manual); koreksi dilakukan lewat opname." />
      <Card actions={<div className="flex gap-2">
        <SelectInput value={itemId} onChange={(e) => setItemId(e.target.value)} className="!w-auto !py-1.5 text-xs"><option value="ALL">Semua barang</option>{persediaan.items.map((i) => <option key={i.id} value={i.id}>{i.code} {i.name}</option>)}</SelectInput>
        <SelectInput value={type} onChange={(e) => setType(e.target.value)} className="!w-auto !py-1.5 text-xs"><option value="ALL">Semua jenis</option>{Object.entries(TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</SelectInput>
      </div>}>
        <DataTable rows={rows} columns={columns} rowKey={(m) => m.id} pageSize={20} />
      </Card>
    </div>
  );
}
