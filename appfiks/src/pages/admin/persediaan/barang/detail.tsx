import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { PersediaanMovement } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { fetchPersediaanCategories, fetchPersediaanItems, fetchPersediaanMovements } from "@/store/slices/persediaanSlice";

const TYPE: Record<string, string> = { OPENING_STOCK: "Stok Awal", PURCHASE_IN: "Pembelian", SALE_OUT: "Penjualan", ADJUSTMENT: "Penyesuaian", RETURN_IN: "Retur Masuk", RETURN_OUT: "Retur Keluar" };

export default function AdminPersediaanBarangDetailPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { persediaan } = useModules();

  useEffect(() => {
    void dispatch(fetchPersediaanCategories());
    void dispatch(fetchPersediaanItems());
    void dispatch(fetchPersediaanMovements());
  }, [dispatch]);

  const item = persediaan.items.find((i) => i.id === id);
  if (!item) {
    if (persediaan.loadingItems || (!persediaan.itemsLoaded && !persediaan.error)) {
      return <div className="py-10 text-center text-sm text-gray-500">Memuat data barang...</div>;
    }
    return <EmptyState title="Barang Tidak Ditemukan" action={<Link to={ROUTES.admin.persediaan.barang.root} className="text-[#09A46E] font-semibold text-sm">← Daftar barang</Link>} />;
  }

  const safeMovements = Array.isArray(persediaan.movements) ? persediaan.movements : [];
  const safeCategories = Array.isArray(persediaan.categories) ? persediaan.categories : [];

  const mv = safeMovements.filter((m) => String(m.itemId) === String(item.id)).slice().sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  let run = 0;
  const rows = mv.map((m) => { run += (m.quantityIn ?? 0) - (m.quantityOut ?? 0); return { m, bal: run }; }).reverse();
  const cat = safeCategories.find((c) => String(c.id) === String(item.categoryId))?.name ?? "-";

  const columns: Column<{ m: PersediaanMovement; bal: number }>[] = [
    { key: "d", header: "Tanggal", render: ({ m }) => fmtDate(m.date) },
    { key: "t", header: "Jenis", render: ({ m }) => TYPE[m.type] ?? m.type },
    { key: "i", header: "Masuk", align: "right", render: ({ m }) => (m.quantityIn ? <span className="tabular-nums text-emerald-700 font-semibold">{m.quantityIn}</span> : "") },
    { key: "o", header: "Keluar", align: "right", render: ({ m }) => (m.quantityOut ? <span className="tabular-nums text-rose-700 font-semibold">{m.quantityOut}</span> : "") },
    { key: "b", header: "Saldo", align: "right", render: ({ bal }) => <span className="tabular-nums font-bold">{bal}</span> },
    { key: "c", header: "HPP/Unit", align: "right", render: ({ m }) => rp(m.unitCost) },
    { key: "v", header: "Nilai", align: "right", render: ({ m }) => rp(m.value) },
    { key: "n", header: "Catatan", render: ({ m }) => m.notes ?? m.sourceId ?? "" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={`${item.code} — ${item.name}`} description={`${cat} • satuan ${item.unit}`} actions={<Link to={ROUTES.admin.persediaan.barang.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Barang</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Stok Saat Ini" value={`${item.currentStock} ${item.unit}`} subValue={`minimum ${item.minimumStock}`} />
        <StatCard label="HPP Rata-rata" value={rp(item.averageCost)} />
        <StatCard label="Harga Jual" value={rp(item.sellingPrice)} subValue={`margin ${item.averageCost ? Math.round(((item.sellingPrice - item.averageCost) / item.averageCost) * 100) : 0}%`} />
        <StatCard label="Nilai Persediaan" value={rp(item.currentStock * item.averageCost)} variant="highlight" />
      </div>
      <Card title="Kartu Stok"><DataTable rows={rows} columns={columns} rowKey={({ m }) => m.id} pageSize={15} emptyTitle="Belum Ada Mutasi" /></Card>
    </div>
  );
}