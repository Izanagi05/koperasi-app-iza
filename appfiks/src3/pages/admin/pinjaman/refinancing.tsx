import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useModules } from "@/context/ModulesContext";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { Loan } from "@/types";

export default function AdminPinjamanRefinancingPage() {
  const { loans, extendLoan } = useApp();
  const { can } = useModules();
  const [notice, notify] = useNotice();
  const [target, setTarget] = useState<Loan | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const candidates = loans.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status) && l.remainingBalance > 0);
  const lastPeriodEnd = (l: Loan) => l.periods[l.periods.length - 1]?.endDate ?? "";
  const due = (l: Loan) => lastPeriodEnd(l) !== "" && lastPeriodEnd(l) <= today;

  const columns: Column<Loan>[] = [
    { key: "n", header: "Pinjaman", render: (l) => <div><span className="font-mono font-semibold text-[#0B6B4F]">{l.loanNumber}</span><div className="text-[10px] text-[#7A857F]">{l.memberName}</div></div> },
    { key: "s", header: "Status", render: (l) => <StatusBadge status={l.status} /> },
    { key: "p", header: "Periode", align: "right", render: (l) => l.periods.length },
    { key: "e", header: "Periode Berakhir", render: (l) => <span className={due(l) ? "text-amber-700 font-semibold" : ""}>{fmtDate(lastPeriodEnd(l))}</span> },
    { key: "r", header: "Sisa Pokok", align: "right", render: (l) => <span className="tabular-nums font-bold">{rp(l.remainingBalance)}</span> },
    { key: "x", header: "", align: "right", render: (l) => can("loans.extend") ? <button type="button" className="text-[#0B6B4F] font-semibold hover:underline cursor-pointer" onClick={() => setTarget(l)}>Perpanjang</button> : null },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Perpanjangan Pinjaman" description={`Pinjaman yang belum lunas setelah periode 3 bulan diperpanjang ke periode baru dengan biaya admin ${rp(COOPERATIVE_RULES.LOAN_ADMIN_FEE)}. Tidak ada denda keterlambatan.`} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Dapat Diperpanjang" value={candidates.length} /><StatCard label="Periode Sudah Berakhir" value={candidates.filter(due).length} /><StatCard label="Sudah Diperpanjang" value={loans.filter((l) => l.status === "EXTENDED").length} /></div>
      <Card><DataTable rows={candidates} columns={columns} rowKey={(l) => l.id} searchText={(l) => `${l.loanNumber} ${l.memberName}`} emptyTitle="Tidak Ada Pinjaman Berjalan" /></Card>
      <ConfirmModal isOpen={!!target} onClose={() => setTarget(null)} title="Perpanjang Pinjaman" message={target ? `${target.loanNumber} • ${target.memberName}. Periode baru 3 bulan dibuat dan biaya admin ${rp(COOPERATIVE_RULES.LOAN_ADMIN_FEE)} dicatat.` : ""} confirmLabel="Perpanjang" onConfirm={() => { if (!target) return; extendLoan(target.id); notify(`${target.loanNumber} diperpanjang.`); }} />
    </div>
  );
}
