import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { useModules } from "@/context/ModulesContext";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { Pinjaman, PinjamanStatus, Permission } from "@/types";

/** Antrean pinjaman per tahap: pengajuan → tinjau → setujui → cairkan. */
export default function PinjamanQueueView({
  title, description, statuses, action,
}: {
  title: string; description: string; statuses: PinjamanStatus[];
  action?: { label: string; permission: Permission; confirm: string; run: (id: string) => unknown | Promise<unknown> };
}) {
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const { can } = useModules();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [target, setTarget] = useState<Pinjaman | null>(null);
  const rows = pinjaman.filter((l) => statuses.includes(l.status)).slice().sort((a, b) => a.applicationDate.localeCompare(b.applicationDate));

  const columns: Column<Pinjaman>[] = [
    { key: "n", header: "No. Pinjaman", render: (l) => <span className="font-mono font-semibold text-[#09A46E]">{l.loanNumber}</span> },
    { key: "m", header: "Peminjam", render: (l) => <div><div className="font-semibold text-[#17211C]">{l.memberName}</div><div className="text-[10px] text-[#7A857F]">{l.memberNumber}</div></div> },
    { key: "p", header: "Pokok", align: "right", render: (l) => <span className="tabular-nums font-bold">{rp(l.principalAmount)}</span> },
    { key: "t", header: "Tenor", align: "right", render: (l) => `${l.tenorMonths} bln` },
    { key: "u", header: "Tujuan", render: (l) => <span className="text-[#526158]">{l.purpose}</span> },
    { key: "d", header: "Diajukan", render: (l) => fmtDate(l.applicationDate) },
    { key: "s", header: "Status", render: (l) => <StatusBadge status={l.status} /> },
    { key: "x", header: "", align: "right", render: (l) => (
      <div className="flex justify-end gap-3 font-semibold" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="text-[#526158] hover:underline cursor-pointer" onClick={() => navigate(ROUTES.admin.pinjaman.detail.replace(":id", l.id))}>Detail</button>
        {action && can(action.permission) && <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => setTarget(l)}>{action.label}</button>}
      </div>) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><StatCard label="Dalam Antrean" value={rows.length} /><StatCard label="Total Pokok" value={rp(rows.reduce((s, l) => s + l.principalAmount, 0))} /></div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(l) => l.id} searchText={(l) => `${l.loanNumber} ${l.memberName}`} emptyTitle="Antrean Kosong" emptyDescription="Tidak ada pinjaman pada tahap ini." /></Card>
      <ConfirmModal isOpen={!!target} onClose={() => setTarget(null)} title={action?.label ?? ""} message={target ? `${target.loanNumber} • ${target.memberName} • ${rp(target.principalAmount)}. ${action?.confirm ?? ""}` : ""} confirmLabel={action?.label} onConfirm={async () => { if (!target || !action) return; await action.run(target.id); notify(`${action.label} berhasil untuk ${target.loanNumber}.`); }} />
    </div>
  );
}
