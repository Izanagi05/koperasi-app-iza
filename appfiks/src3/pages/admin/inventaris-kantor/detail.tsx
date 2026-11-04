import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { inventoryRegister } from "@/services/ops/assetOps";
import { fmtDate, rp } from "@/utils/format";
import type { AssetDepreciation } from "@/types/cooperative-modules";

export default function AdminInventarisKantorDetailPage() {
  const { id } = useParams();
  const { inventory, accounting } = useModules();
  const a = inventory.assets.find((x) => x.id === id);
  if (!a) return <EmptyState title="Inventaris Tidak Ditemukan" action={<Link to={ROUTES.admin.inventarisKantor.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar inventaris</Link>} />;

  const deps = inventory.depreciations.filter((d) => d.assetId === a.id).slice().sort((x, y) => y.calculationDate.localeCompare(x.calculationDate));
  const reg = inventoryRegister([a], inventory.depreciations, new Date().getFullYear())[0];
  const periodName = (pid: string) => accounting.periods.find((p) => p.id === pid)?.name ?? pid;

  const columns: Column<AssetDepreciation>[] = [
    { key: "p", header: "Periode", render: (d) => periodName(d.accountingPeriodId) },
    { key: "o", header: "Akumulasi Awal", align: "right", render: (d) => rp(d.openingAccumulatedDepreciation) },
    { key: "d", header: "Penyusutan", align: "right", render: (d) => <span className="tabular-nums font-bold">{rp(d.periodDepreciation)}</span> },
    { key: "c", header: "Akumulasi Akhir", align: "right", render: (d) => rp(d.closingAccumulatedDepreciation) },
    { key: "b", header: "Nilai Buku", align: "right", render: (d) => rp(d.closingBookValue) },
    { key: "s", header: "Status", render: (d) => <StatusBadge status={d.status} /> },
  ];

  const info: Array<[string, string]> = [["Kode", a.code], ["Tanggal Perolehan", fmtDate(a.purchaseDate)], ["Jumlah", `${a.quantity} unit`], ["Harga Satuan", rp(a.unitPrice)], ["Umur Manfaat", `${a.usefulLifeMonths / 12} tahun`], ["Nilai Residu", rp(a.residualValue)], ["Lokasi", a.location ?? "-"], ["Penanggung Jawab", a.responsiblePerson ?? "-"]];

  return (
    <div className="space-y-6">
      <PageHeader title={a.name} description={`${a.code} • ${a.status === "ACTIVE" ? "Aktif" : a.status}`} actions={<Link to={ROUTES.admin.inventarisKantor.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Inventaris</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Harga Perolehan" value={rp(a.acquisitionCost)} />
        <StatCard label="Akumulasi Tahun Lalu" value={rp(reg.akumulasiPenyusutanTahunLalu)} />
        <StatCard label="Penyusutan Tahun Ini" value={rp(reg.penyusutanTahunBerjalan)} />
        <StatCard label="Nilai Buku" value={rp(reg.nilaiBuku)} variant="highlight" />
      </div>
      <Card title="Data Aset"><div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">{info.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}</div></Card>
      <Card title="Riwayat Penyusutan"><DataTable rows={deps} columns={columns} rowKey={(d) => d.id} emptyTitle="Belum Ada Penyusutan" /></Card>
    </div>
  );
}
