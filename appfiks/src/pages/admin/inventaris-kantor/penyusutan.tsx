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
import { useAppDispatch } from "@/store/hooks";
import { calculateDepreciation, cancelDepreciation, postDepreciation } from "@/store/slices/asetSlice";

export default function AdminInventarisKantorPenyusutanPage() {
  const { aset, akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [periodId, setPeriodId] = useState(akuntansi.periods.find((p) => p.status === "OPEN")?.id ?? akuntansi.periods[0]?.id ?? "");
  const [dialog, setDialog] = useState<{ kind: "post" | "cancel"; d: AssetDepreciation } | null>(null);

  const rows = aset.depreciations.filter((d) => d.accountingPeriodId === periodId && d.status !== "CANCELLED");
  const assetName = (id: string) => aset.allItems.find((a) => a.id === id);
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

  const calculate = async () => {
    try {
      const result = await dispatch(calculateDepreciation({ accountingPeriodId: periodId })).unwrap();
      notify(`${result.length} aset dihitung (draf).`);
    } catch (error) {
      notify(typeof error === "string" ? error : "Gagal menghitung penyusutan.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Penyusutan Inventaris" description="Hitung penyusutan garis lurus per periode, periksa, lalu posting ke jurnal (beban penyusutan ↔ akumulasi penyusutan). Penyusutan tidak mengeluarkan kas."
        actions={<><SelectInput value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="!w-auto">{akuntansi.periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</SelectInput>{canEdit && <Button size="sm" onClick={calculate}>Hitung Penyusutan</Button>}</>} />
      {notice}
      <Card title="Daftar Penyusutan" actions={<span className="text-xs font-bold">Total: {rp(total)}</span>}><DataTable rows={rows} columns={columns} rowKey={(d) => d.id} emptyTitle="Belum Ada Perhitungan" emptyDescription="Klik Hitung Penyusutan untuk periode ini." /></Card>
      <ConfirmModal isOpen={!!dialog} onClose={() => setDialog(null)} danger={dialog?.kind === "cancel"} title={dialog?.kind === "post" ? "Posting Penyusutan" : "Batalkan Draf"} message={dialog ? `${assetName(dialog.d.assetId)?.name} — ${rp(dialog.d.periodDepreciation)}` : ""} onConfirm={async () => { if (!dialog) return; try { if (dialog.kind === "post") await dispatch(postDepreciation({ depreciationId: dialog.d.id })).unwrap(); else await dispatch(cancelDepreciation(dialog.d.id)).unwrap(); notify("Berhasil."); } catch (error) { return typeof error === "string" ? error : "Gagal memproses penyusutan."; } }} />
    </div>
  );
}
