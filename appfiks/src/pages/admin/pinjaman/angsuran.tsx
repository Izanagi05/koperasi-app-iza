import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { payPinjamanInstallment, fetchPinjaman } from "@/store/slices/pinjamanSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";
import { useModules } from "@/context/ModulesContext";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import Tabs from "@/components/common/Tabs";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { InstallmentSchedule, Pinjaman } from "@/types";

type Row = { loan: Pinjaman; inst: InstallmentSchedule };

export default function AdminPinjamanAngsuranPage() {
  const dispatch = useAppDispatch();
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const { can } = useModules();
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"NEXT" | "DUE" | "ALL">("NEXT");
  const [target, setTarget] = useState<Row | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const all: Row[] = pinjaman.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status)).flatMap((pinjaman) => pinjaman.installments.map((inst) => ({ loan: pinjaman, inst })));
  const nextOf = (l: Pinjaman) => l.installments.find((i) => i.status !== "PAID");
  const rows = (tab === "ALL" ? all.filter((r) => r.inst.status !== "PAID") : tab === "DUE" ? all.filter((r) => r.inst.status !== "PAID" && r.inst.dueDate <= today) : all.filter((r) => nextOf(r.loan)?.id === r.inst.id))
    .sort((a, b) => a.inst.dueDate.localeCompare(b.inst.dueDate));
  const overdue = all.filter((r) => r.inst.status !== "PAID" && r.inst.dueDate < today);

  const columns: Column<Row>[] = [
    { key: "l", header: "Pinjaman", render: ({ loan: pinjaman }) => <div><span className="font-mono font-semibold text-[#09A46E]">{pinjaman.loanNumber}</span><div className="text-[10px] text-[#7A857F]">{pinjaman.memberName}</div></div> },
    { key: "b", header: "Bulan ke", align: "right", render: ({ inst }) => `${inst.monthNumber} (periode ${inst.periodNumber})` },
    { key: "d", header: "Jatuh Tempo", render: ({ inst }) => <span className={inst.dueDate < today && inst.status !== "PAID" ? "text-rose-700 font-semibold" : ""}>{fmtDate(inst.dueDate)}</span> },
    { key: "a", header: "Angsuran Pokok", align: "right", render: ({ inst }) => <span className="tabular-nums font-bold">{rp(inst.amount)}</span> },
    { key: "s", header: "Status", render: ({ inst }) => <StatusBadge status={inst.status === "UPCOMING" ? "PENDING" : inst.status === "DUE" ? "UNPAID" : "PAID"} /> },
    { key: "x", header: "", align: "right", render: (r) => can("cash.create") && nextOf(r.loan)?.id === r.inst.id ? <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => setTarget(r)}>Catat Bayar</button> : null },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Angsuran Pinjaman" description="Angsuran dibayar berurutan. Pembayaran pokok mengurangi piutang dan bukan pendapatan; biaya admin periode (Rp30.000) dicatat terpisah sebagai pendapatan jasa." />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Pinjaman Berjalan" value={pinjaman.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status)).length} /><StatCard label="Angsuran Lewat Jatuh Tempo" value={overdue.length} subValue="tanpa denda sesuai PRD" /><StatCard label="Sisa Pokok Piutang" value={rp(pinjaman.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status)).reduce((s, l) => s + l.remainingBalance, 0))} variant="highlight" /></div>
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "NEXT", label: "Berikutnya" }, { id: "DUE", label: "Jatuh Tempo" }, { id: "ALL", label: "Semua Belum Lunas" }]} />}>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={({ inst }) => inst.id}
          searchText={({ loan }) => `${loan.loanNumber} ${loan.memberName}`}
          onRefresh={async () => {
            await dispatch(fetchPinjaman());
          }}
          emptyTitle="Tidak Ada Angsuran"
        />
      </Card>
      <ConfirmModal isOpen={!!target} onClose={() => setTarget(null)} title="Catat Pembayaran Angsuran" message={target ? `${target.loan.loanNumber} • ${target.loan.memberName} • bulan ke-${target.inst.monthNumber} • ${rp(target.inst.amount)}` : ""} confirmLabel="Catat Pembayaran" onConfirm={async () => { if (!target) return; try { await dispatch(payPinjamanInstallment({ loanId: target.loan.id, installmentId: target.inst.id, date: new Date().toISOString().slice(0, 10), method: "TUNAI" })).unwrap(); void dispatch(fetchCashTransaksi()); void dispatch(fetchKeuanganOverview()); notify("Angsuran berhasil dicatat."); } catch (error) { return typeof error === "string" ? error : "Gagal mencatat angsuran."; } }} />
    </div>
  );
}
