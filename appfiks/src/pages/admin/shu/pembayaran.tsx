import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { useShuCalc } from "@/hooks/useShuCalc";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import CalcSelect from "@/components/shu/CalcSelect";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { cashBalance } from "@/services/ops/financeOps";
import { paidAmount } from "@/services/ops/shuOps";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { ShuPayment, ShuRecipient } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { payShuRecipient, fetchShuPayments, fetchShuRecipients } from "@/store/slices/shuSlice";

export default function AdminShuPembayaranPage() {
  const { keuangan, can } = useModules();
  const dispatch = useAppDispatch();
  const { shu, calc, recipients, setId } = useShuCalc();
  const canPay = can("shu.manage");
  const [notice, notify] = useNotice();
  const [target, setTarget] = useState<ShuRecipient | null>(null);
  const [f, setF] = useState({ amount: 0, date: todayStr(), method: "CASH" as "CASH" | "TRANSFER", account: "", notes: "" });
  const [error, setError] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  const safeRecipients = Array.isArray(recipients) ? recipients : [];
  const safePayments = Array.isArray(shu.payments) ? shu.payments : [];
  const safeCalculations = Array.isArray(shu.calculations) ? shu.calculations : [];
  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];

  const payable = safeRecipients.filter((r) => r.recipientType !== "FUND");
  const approved = calc?.status === "APPROVED";
  const totalNet = payable.reduce((s, r) => s + (r.netShu ?? 0), 0);
  const totalPaid = payable.reduce((s, r) => s + paidAmount(safePayments, r.id), 0);
  const payments = safePayments.filter((p) => payable.some((r) => String(r.id) === String(p.recipientResultId))).slice().sort((a, b) => (b.paymentDate ?? "").localeCompare(a.paymentDate ?? ""));
  const nameOf = (rid: string) => safeRecipients.find((r) => String(r.id) === String(rid))?.nameSnapshot ?? rid;

  const columns: Column<ShuRecipient>[] = [
    { key: "n", header: "Penerima", render: (r) => <div><div className="font-semibold text-[#17211C]">{r.nameSnapshot}</div><div className="text-[10px] text-[#7A857F]">{r.recipientType}</div></div> },
    { key: "g", header: "Bruto", align: "right", render: (r) => rp(r.grossShu ?? 0) },
    { key: "d", header: "Potongan", align: "right", render: (r) => (r.totalDeductions ? rp(r.totalDeductions) : "-") },
    { key: "b", header: "Hak Bersih", align: "right", render: (r) => <span className="tabular-nums font-bold">{rp(r.netShu ?? 0)}</span> },
    { key: "p", header: "Dibayar", align: "right", render: (r) => rp(paidAmount(safePayments, r.id)) },
    { key: "s", header: "Sisa", align: "right", render: (r) => <span className="tabular-nums font-bold text-amber-700">{rp((r.netShu ?? 0) - paidAmount(safePayments, r.id))}</span> },
    { key: "st", header: "Status", render: (r) => <StatusBadge status={r.paymentStatus} /> },
    ...(canPay && approved ? [{ key: "x", header: "", align: "right" as const, render: (r: ShuRecipient) => r.paymentStatus !== "PAID" ? <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setTarget(r); setError(""); setF({ amount: (r.netShu ?? 0) - paidAmount(safePayments, r.id), date: todayStr(), method: "CASH", account: keuangan.cashBankAccounts[0]?.id ?? "", notes: "" }); }}>Bayar</button> : null }] : []),
  ];
  const payCols: Column<ShuPayment>[] = [
    { key: "d", header: "Tanggal", render: (p) => fmtDate(p.paymentDate) },
    { key: "r", header: "Penerima", render: (p) => nameOf(p.recipientResultId) },
    { key: "m", header: "Metode", render: (p) => p.method },
    { key: "a", header: "Nominal", align: "right", render: (p) => <span className="tabular-nums font-bold">{rp(p.amount)}</span> },
    { key: "f", header: "Ref. Kas", render: (p) => <span className="font-mono">{p.referenceNumber}</span> },
    { key: "b", header: "Diproses", render: (p) => p.processedBy },
  ];

  const pay = async () => {
    if (!target || isPaying) return;
    setIsPaying(true);
    setError("");
    try {
      await dispatch(payShuRecipient({ recipientId: target.id, data: { amount: f.amount, paymentDate: f.date, method: f.method, cashBankAccountId: f.account, notes: f.notes } })).unwrap();
      notify(`Pembayaran ${rp(f.amount)} kepada ${target.nameSnapshot} dicatat.`);
      setTarget(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal mencatat pembayaran SHU.");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Pembayaran SHU" description="Pembayaran menyelesaikan hutang hak SHU (bukan beban baru dan tidak mengubah PHU). Boleh dicicil; sisa hak tampil jelas." actions={safeCalculations.length > 0 && <CalcSelect calculations={safeCalculations} periods={safePeriods} value={calc?.id} onChange={setId} />} />
      {notice}
      {!approved && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">Perhitungan belum disetujui (status {calc?.status ?? "-"}). Pembayaran hanya dapat dilakukan setelah disetujui.</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Total Hak Bersih" value={rp(totalNet)} /><StatCard label="Sudah Dibayar" value={rp(totalPaid)} /><StatCard label="Sisa Belum Dibayar" value={rp(totalNet - totalPaid)} variant="highlight" /></div>
      <Card title="Hak per Penerima">
        <DataTable
          rows={payable}
          columns={columns}
          rowKey={(r) => r.id}
          searchText={(r) => r.nameSnapshot}
          onRefresh={async () => {
            if (calc?.id) {
              await Promise.all([
                dispatch(fetchShuRecipients(calc.id)),
                dispatch(fetchShuPayments(calc.id)),
              ]);
            }
          }}
          loading={shu.loadingRecipients}
        />
      </Card>
      <Card title="Riwayat Pembayaran">
        <DataTable
          rows={payments}
          columns={payCols}
          rowKey={(p) => p.id}
          onRefresh={async () => {
            if (calc?.id) {
              await dispatch(fetchShuPayments(calc.id));
            }
          }}
          loading={shu.loadingPayments}
          emptyTitle="Belum Ada Pembayaran"
        />
      </Card>

      <Modal isOpen={!!target} onClose={() => setTarget(null)} title="Bayar SHU" subtitle={target ? `${target.nameSnapshot} • sisa ${rp(target.netShu - paidAmount(shu.payments, target.id))}` : undefined} maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Nominal"><MoneyInput value={f.amount} onChange={(n) => setF({ ...f, amount: n })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Tanggal"><TextInput type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Metode"><SelectInput value={f.method} onChange={(e) => setF({ ...f, method: e.target.value as "CASH" | "TRANSFER" })}><option value="CASH">Tunai</option><option value="TRANSFER">Transfer</option></SelectInput></Field></div>
          <Field label="Dibayar dari"><SelectInput value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })}>{keuangan.cashBankAccounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.name} ({rp(cashBalance(keuangan.transactions, a.id, a.openingBalance, a.openingBalanceDate))})</option>)}</SelectInput></Field>
          <Field label="Catatan"><TextInput value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setTarget(null)} disabled={isPaying}>Batal</Button>
            <Button size="sm" onClick={pay} disabled={isPaying} loading={isPaying} loadingText="Mencatat...">Catat Pembayaran</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
