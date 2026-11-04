import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { SelectInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";
import type { AssetDepreciation } from "@/types/cooperative-modules";

export default function AdminInventarisKantorPenyusutanPage() {
  const { inventory, accounting, ops, can } = useModules();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [periodId, setPeriodId] = useState(accounting.periods.find((p) => p.status === "OPEN")?.id ?? accounting.periods[0]?.id ?? "");
  const [dialog, setDialog] = useState<{ kind: "post" | "cancel"; d: AssetDepreciation } | null>(null);

  const rows = inventory.depreciations.filter((d) => d.accountingPeriodId === periodId && d.status !== "CANCELLED");
  const assetName = (id: string) => inventory.assets.find((a) => a.id === id);
  const total = rows.reduce((s, d) => s + d.periodDepreciation, 0);

  const columns: Column<AssetDepreciation>[] = [
    { key: "a", header: "Aset", render: (d) => <span><span className="font-mono text-[#0B6B4F] font-semibold">{assetName(d.assetId)?.code}</span> {assetName(d.assetId)?.name}</span> },
    { key: "c", header: "Harga Perolehan", align: "right", render: (d) => rp(d.acquisitionCostSnapshot) },
    { key: "o", header: "Akumulasi Awal", align: "right", render: (d) => rp(d.openingAccumulatedDepreciation) },
    { key: "p", header: "Penyusutan", align: "right", render: (d) => <span className="tabular-nums font-bold">{rp(d.periodDepreciation)}</span> },
    { key: "b", header: "Nilai Buku", align: "right", render: (d) => rp(d.closingBookValue) },
    { key: "s", header: "Status", render: (d) => <StatusBadge status={d.status} /> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (d: AssetDepreciation) => d.status === "DRAFT" ? (<div className="flex justify-end gap-3 font-semibold"><button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => setDialog({ kind: "post", d })}>Posting</button><button type="button" className="text-rose-700 hover:underline cursor-pointer" onClick={() => setDialog({ kind: "cancel", d })}>Batal</button></div>) : null }] : []),
  ];

  const calculate = () => { const r = ops.asset.calculateDepreciation(periodId); notify(r.ok ? `${r.data.length} aset dihitung (draf).` : r.message, r.ok ? "success" : "error"); };

  return (
    <div className="space-y-6">
      <PageHeader title="Penyusutan Inventaris" description="Hitung penyusutan garis lurus per periode, periksa, lalu posting ke jurnal (beban penyusutan ↔ akumulasi penyusutan). Penyusutan tidak mengeluarkan kas."
        actions={<><SelectInput value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="!w-auto">{accounting.periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</SelectInput>{canEdit && <Button size="sm" onClick={calculate}>Hitung Penyusutan</Button>}</>} />
      {notice}
      <Card title="Daftar Penyusutan" actions={<span className="text-xs font-bold">Total: {rp(total)}</span>}><DataTable rows={rows} columns={columns} rowKey={(d) => d.id} emptyTitle="Belum Ada Perhitungan" emptyDescription="Klik Hitung Penyusutan untuk periode ini." /></Card>
      <ConfirmModal isOpen={!!dialog} onClose={() => setDialog(null)} danger={dialog?.kind === "cancel"} title={dialog?.kind === "post" ? "Posting Penyusutan" : "Batalkan Draf"} message={dialog ? `${assetName(dialog.d.assetId)?.name} — ${rp(dialog.d.periodDepreciation)}` : ""} onConfirm={() => { if (!dialog) return; const r = dialog.kind === "post" ? ops.asset.postDepreciation(dialog.d.id) : ops.asset.cancelDepreciation(dialog.d.id); if (!r.ok) return r.message; notify("Berhasil."); }} />
    </div>
  );
}
