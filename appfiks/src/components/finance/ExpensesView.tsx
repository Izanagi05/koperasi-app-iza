import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, MoneyInput, SelectInput, TextInput, TextArea } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { OperatingExpense } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import {
  approveOperatingExpense,
  cancelOperatingExpense,
  createOperatingExpense,
  payOperatingExpense,
} from "@/store/slices/keuanganSlice";

export default function ExpensesView({ autoOpenCreate, returnTo }: { autoOpenCreate?: boolean; returnTo?: string }) {
  const { keuangan, akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canWrite = can("cash.create");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(!!autoOpenCreate && canWrite);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ date: todayStr(), accountingAccountId: "", description: "", amount: 0, payee: "", receiptNumber: "", notes: "" });
  const [pay, setPay] = useState<OperatingExpense | null>(null);
  const [payAcc, setPayAcc] = useState("");
  const [payDate, setPayDate] = useState(todayStr());
  const [payError, setPayError] = useState("");
  const [dialog, setDialog] = useState<{ kind: "approve" | "cancel"; e: OperatingExpense } | null>(null);

  const expenseAccounts = akuntansi.accounts.filter((a) => a.type === "EXPENSE" && a.isActive && a.id !== "5101" && a.id !== "7101");
  const rows = keuangan.expenses.slice().sort((a, b) => b.date.localeCompare(a.date));
  const paid = rows.filter((e) => e.status === "PAID").reduce((s, e) => s + e.amount, 0);
  const waiting = rows.filter((e) => ["PENDING_APPROVAL", "APPROVED"].includes(e.status));
  const accLabel = (e: OperatingExpense) => { const a = akuntansi.accounts.find((x) => x.id === e.accountingAccountId); return a ? a.name : "-"; };

  const close = () => { setOpen(false); setError(""); if (returnTo) navigate(returnTo, { replace: true }); };

  const columns: Column<OperatingExpense>[] = [
    { key: "r", header: "Referensi", render: (e) => <span className="font-mono font-semibold text-[#09A46E]">{e.referenceNumber}</span> },
    { key: "d", header: "Tanggal", render: (e) => fmtDate(e.date) },
    { key: "u", header: "Uraian", render: (e) => <div><div className="font-medium text-[#17211C]">{e.description}</div><div className="text-[10px] text-[#7A857F]">{accLabel(e)}{e.payee ? ` • ${e.payee}` : ""}</div></div> },
    { key: "a", header: "Nominal", align: "right", render: (e) => <span className="tabular-nums font-bold">{rp(e.amount)}</span> },
    { key: "s", header: "Status", render: (e) => <StatusBadge status={e.status} /> },
    ...(canWrite ? [{ key: "x", header: "Aksi", align: "right" as const, render: (e: OperatingExpense) => (
      <div className="flex justify-end gap-3 font-semibold">
        {e.status === "PENDING_APPROVAL" && can("accounting.manage") && <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => setDialog({ kind: "approve", e })}>Setujui</button>}
        {e.status === "APPROVED" && <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => { setPay(e); setPayError(""); }}>Bayar</button>}
        {["PENDING_APPROVAL", "APPROVED", "DRAFT"].includes(e.status) && <button type="button" className="text-rose-700 hover:underline cursor-pointer" onClick={() => setDialog({ kind: "cancel", e })}>Batal</button>}
      </div>) }] : []),
  ];

  const create = async () => {
    setError("");
    try {
      const expense = await dispatch(createOperatingExpense({ ...form, categoryId: "CAT-OPS" })).unwrap();
      notify(`Pengajuan biaya ${expense.referenceNumber} dicatat.`);
      setForm({ ...form, description: "", amount: 0, payee: "", receiptNumber: "", notes: "" });
      close();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "Gagal mengajukan biaya.");
    }
  };

  const doPay = async () => {
    if (!pay) return;
    setPayError("");
    try {
      const expense = await dispatch(payOperatingExpense({
        id: pay.id,
        data: { cashBankAccountId: payAcc, paymentDate: payDate },
      })).unwrap();
      notify(`Biaya ${expense.referenceNumber} dibayar dan dijurnal.`);
      setPay(null);
    } catch (caught) {
      setPayError(typeof caught === "string" ? caught : "Gagal membayar biaya.");
    }
  };

  const confirmDialog = async () => {
    if (!dialog) return;
    try {
      if (dialog.kind === "approve") {
        await dispatch(approveOperatingExpense({ id: dialog.e.id })).unwrap();
        notify("Biaya disetujui.");
      } else {
        await dispatch(cancelOperatingExpense(dialog.e.id)).unwrap();
        notify("Pengajuan dibatalkan.");
      }
    } catch (caught) {
      return typeof caught === "string" ? caught : "Gagal memproses pengajuan biaya.";
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pengeluaran / Biaya Operasional" description="Alur: pengajuan → persetujuan → pembayaran (otomatis membuat transaksi kas dan jurnal beban)." actions={canWrite && <Button size="sm" onClick={() => { setError(""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Ajukan Biaya</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Biaya Dibayar" value={rp(paid)} />
        <StatCard label="Menunggu Proses" value={waiting.length} subValue={rp(waiting.reduce((s, e) => s + e.amount, 0))} />
        <StatCard label="Jumlah Pengajuan" value={rows.length} />
      </div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(e) => e.id} searchText={(e) => `${e.referenceNumber} ${e.description} ${e.payee ?? ""}`} /></Card>

      <Modal isOpen={open} onClose={close} title="Ajukan Biaya Operasional" maxWidth="md">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal"><TextInput type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Akun Beban"><SelectInput value={form.accountingAccountId} onChange={(e) => setForm({ ...form, accountingAccountId: e.target.value })}><option value="">Pilih...</option>{expenseAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</SelectInput></Field>
          </div>
          <Field label="Uraian"><TextInput value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nominal"><MoneyInput value={form.amount} onChange={(n) => setForm({ ...form, amount: n })} /></Field>
            <Field label="Penerima / Vendor"><TextInput value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} /></Field>
          </div>
          <Field label="No. Kuitansi"><TextInput value={form.receiptNumber} onChange={(e) => setForm({ ...form, receiptNumber: e.target.value })} /></Field>
          <Field label="Catatan"><TextArea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Batal</Button><Button size="sm" onClick={create}>Ajukan</Button></div>
        </div>
      </Modal>

      <Modal isOpen={!!pay} onClose={() => setPay(null)} title="Bayar Biaya" subtitle={pay ? `${pay.referenceNumber} • ${rp(pay.amount)}` : undefined} maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Tanggal Bayar"><TextInput type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></Field>
          <Field label="Dibayar dari"><SelectInput value={payAcc} onChange={(e) => setPayAcc(e.target.value)}><option value="">Pilih kas/bank...</option>{keuangan.cashBankAccounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.name} ({rp(cashBalance(keuangan.transactions, a.id, a.openingBalance, a.openingBalanceDate))})</option>)}</SelectInput></Field>
          <FormError message={payError} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setPay(null)}>Batal</Button><Button size="sm" onClick={doPay}>Bayar</Button></div>
        </div>
      </Modal>

      <ConfirmModal isOpen={!!dialog} onClose={() => setDialog(null)} danger={dialog?.kind === "cancel"} title={dialog?.kind === "approve" ? "Setujui Biaya" : "Batalkan Pengajuan"} message={dialog ? `${dialog.e.referenceNumber} • ${dialog.e.description} • ${rp(dialog.e.amount)}` : ""}
        onConfirm={confirmDialog} />
    </div>
  );
}
