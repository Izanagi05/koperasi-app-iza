import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import AssetFormModal from "@/components/inventory/AssetFormModal";
import { useNotice } from "@/hooks/useNotice";
import { inventoryRegister } from "@/services/ops/assetOps";
import { fmtDate, rp } from "@/utils/format";
import type { FixedAsset } from "@/types/cooperative-modules";

export default function AdminInventarisKantorIndexPage() {
  const { inventory, can } = useModules();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<{ open: boolean; asset?: FixedAsset }>({ open: false });
  const year = new Date().getFullYear();
  const reg = inventoryRegister(inventory.assets, inventory.depreciations, year);
  const bookOf = (id: string) => reg.find((r) => r.id === id)?.nilaiBuku ?? 0;
  const canEdit = can("accounting.manage");

  const columns: Column<FixedAsset>[] = [
    { key: "c", header: "Kode", render: (a) => <span className="font-mono font-semibold text-[#0B6B4F]">{a.code}</span> },
    { key: "n", header: "Barang", render: (a) => <div><div className="font-semibold text-[#17211C]">{a.name}</div><div className="text-[10px] text-[#7A857F]">{a.location ?? ""}</div></div> },
    { key: "d", header: "Perolehan", render: (a) => fmtDate(a.purchaseDate) },
    { key: "h", header: "Harga Perolehan", align: "right", render: (a) => <span className="tabular-nums">{rp(a.acquisitionCost)}</span> },
    { key: "b", header: "Nilai Buku", align: "right", render: (a) => <span className="tabular-nums font-bold">{rp(bookOf(a.id))}</span> },
    { key: "s", header: "Status", render: (a) => <Badge variant={a.status === "ACTIVE" ? "success" : "neutral"} size="sm">{a.status === "ACTIVE" ? "Aktif" : a.status}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (a: FixedAsset) => <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setForm({ open: true, asset: a }); }}>Ubah</button> }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Inventaris Kantor" description="Aset tetap kantor (bukan barang dagangan). Klik baris untuk melihat riwayat penyusutan." actions={canEdit && <Button size="sm" onClick={() => setForm({ open: true })} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Inventaris</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Harga Perolehan" value={rp(inventory.assets.reduce((s, a) => s + a.acquisitionCost, 0))} />
        <StatCard label="Akumulasi Penyusutan" value={rp(reg.reduce((s, r) => s + r.jumlahAkumulasiPenyusutan, 0))} />
        <StatCard label="Nilai Buku" value={rp(reg.reduce((s, r) => s + r.nilaiBuku, 0))} variant="highlight" />
      </div>
      <Card><DataTable rows={inventory.assets} columns={columns} rowKey={(a) => a.id} searchText={(a) => `${a.code} ${a.name}`} onRowClick={(a) => navigate(ROUTES.admin.inventarisKantor.detail.replace(":id", a.id))} /></Card>
      <AssetFormModal isOpen={form.open} asset={form.asset} onClose={() => setForm({ open: false })} onSaved={(a) => notify(`Inventaris ${a.name} disimpan.`)} />
    </div>
  );
}
