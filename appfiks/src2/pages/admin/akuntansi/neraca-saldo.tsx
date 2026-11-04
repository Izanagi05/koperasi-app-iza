import { useMemo, useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { IconPrinter } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { Field, TextInput } from "@/components/common/Field";
import { buildTrialBalance } from "@/services/accountingEngine";
import { downloadCsv, fmtDate, rp } from "@/utils/format";

export default function AdminAkuntansiNeracaSaldoPage() {
  const { accounting } = useModules();
  const [asOf, setAsOf] = useState(accounting.periods.find((p) => p.status === "OPEN")?.endDate ?? new Date().toISOString().slice(0, 10));
  const tb = useMemo(() => buildTrialBalance(accounting.accounts, accounting.journals, asOf), [accounting, asOf]);
  const balanced = Math.round(tb.totalDebit) === Math.round(tb.totalCredit);

  return (
    <div className="space-y-6">
      <PageHeader title="Neraca Saldo" description="Saldo seluruh akun dari jurnal yang diposting sampai tanggal terpilih."
        actions={<>
          <Field label="Per tanggal" className="!mb-0"><TextInput type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></Field>
          <Button variant="outline" size="sm" onClick={() => downloadCsv(`neraca-saldo-${asOf}.csv`, [["Kode", "Akun", "Debit", "Kredit"], ...tb.rows.map((r) => [r.accountCode, r.accountName, r.debit, r.credit]), ["", "Total", tb.totalDebit, tb.totalCredit]])}>Unduh CSV</Button>
          <Button variant="outline" size="sm" onClick={() => window.print()} className="flex items-center gap-1.5"><IconPrinter size={16} />Cetak</Button>
        </>} />
      <Card title={`Neraca Saldo per ${fmtDate(asOf)}`} actions={<span className={`text-xs font-bold px-3 py-1 rounded-full border ${balanced ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>{balanced ? "SEIMBANG" : `SELISIH ${rp(tb.totalDebit - tb.totalCredit)}`}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#DCE3DE] text-[#7A857F] uppercase tracking-wider text-[10px]"><th className="py-2 text-left font-medium">Kode</th><th className="text-left font-medium">Nama Akun</th><th className="text-right font-medium">Debit</th><th className="text-right font-medium">Kredit</th></tr></thead>
            <tbody className="divide-y divide-[#F0F3EF]">
              {tb.rows.map((r) => (<tr key={r.accountingAccountId}><td className="py-2.5 font-mono font-semibold text-[#0B6B4F]">{r.accountCode}</td><td className="font-medium">{r.accountName}</td><td className="text-right tabular-nums">{r.debit ? rp(r.debit) : ""}</td><td className="text-right tabular-nums">{r.credit ? rp(r.credit) : ""}</td></tr>))}
            </tbody>
            <tfoot><tr className="font-bold border-t-2 border-[#17211C]/20 text-sm"><td colSpan={2} className="pt-3">Jumlah</td><td className="pt-3 text-right tabular-nums">{rp(tb.totalDebit)}</td><td className="pt-3 text-right tabular-nums">{rp(tb.totalCredit)}</td></tr></tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
}
