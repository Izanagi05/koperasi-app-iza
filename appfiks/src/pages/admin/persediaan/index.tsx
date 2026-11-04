import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { rp } from "@/utils/format";

export default function AdminPersediaanIndexPage() {
  const { persediaan } = useModules();
  const value = persediaan.items.reduce((s, i) => s + i.currentStock * i.averageCost, 0);
  const low = persediaan.items.filter((i) => i.isActive && i.currentStock <= (i.minimumStock ?? 0));
  const month = new Date().toISOString().slice(0, 7);
  const salesMonth = persediaan.sales.filter((s) => s.date.startsWith(month) && s.status !== "CANCELLED").reduce((a, s) => a + s.total, 0);
  const pending = persediaan.purchases.filter((p) => p.status === "DRAFT" || p.status === "RECEIVED").length + persediaan.sales.filter((s) => s.status === "DRAFT" || s.status === "COMPLETED").length;

  const links = [
    { to: ROUTES.admin.persediaan.barang.root, t: "Barang", d: `${persediaan.items.length} jenis barang` },
    { to: ROUTES.admin.persediaan.kategori, t: "Kategori", d: `${persediaan.categories.length} kategori` },
    { to: ROUTES.admin.persediaan.pembelian.root, t: "Pembelian", d: `${persediaan.purchases.length} dokumen` },
    { to: ROUTES.admin.persediaan.penjualan.root, t: "Penjualan", d: `${persediaan.sales.length} dokumen` },
    { to: ROUTES.admin.persediaan.mutasi, t: "Mutasi Stok", d: "Kartu stok semua barang" },
    { to: ROUTES.admin.persediaan.laporan, t: "Rekap Bulanan", d: "Stok awal, masuk, keluar, akhir" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Persediaan Barang Dagangan" description="Stok dihitung dari mutasi; harga pokok memakai rata-rata bergerak. Posting pembelian/penjualan otomatis membuat kas dan jurnal." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Nilai Persediaan" value={rp(value)} variant="highlight" />
        <StatCard label="Jenis Barang" value={persediaan.items.length} />
        <StatCard label="Stok Menipis" value={low.length} subValue="di bawah / sama dengan minimum" />
        <StatCard label="Penjualan Bulan Ini" value={rp(salesMonth)} subValue={`${pending} dokumen belum diposting`} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {links.map((l) => (<Link key={l.to} to={l.to} className="bg-white rounded-2xl p-5 border border-[#DCE3DE] shadow-xs hover:border-[#0B6B4F]/50 hover:shadow-md transition-all"><div className="font-bold text-sm text-[#17211C]">{l.t}</div><div className="text-xs text-[#526158] mt-1">{l.d}</div></Link>))}
      </div>
      <Card title="Perlu Restok">
        {low.length === 0 ? <p className="text-xs text-[#526158]">Semua stok di atas batas minimum.</p> : (
          <div className="divide-y divide-[#F0F3EF]">{low.map((i) => (<Link key={i.id} to={ROUTES.admin.persediaan.barang.detail.replace(":id", i.id)} className="flex justify-between py-2.5 text-xs hover:bg-[#F8FAF7] px-1 rounded-lg"><span><span className="font-mono text-[#0B6B4F] font-semibold">{i.code}</span> {i.name}</span><span className="font-semibold text-amber-700">{i.currentStock} {i.unit} (min {i.minimumStock ?? 0})</span></Link>))}</div>
        )}
      </Card>
    </div>
  );
}
