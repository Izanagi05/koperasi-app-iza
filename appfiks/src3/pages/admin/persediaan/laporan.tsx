import { useMemo, useState } from "react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useModules } from "@/context/ModulesContext";
import ReportShell from "@/components/common/ReportShell";
import { SelectInput } from "@/components/common/Field";
import { useReportYear } from "@/hooks/useReportYear";
import { monthlyRecap } from "@/services/ops/stockOps";
import { downloadCsv, rp } from "@/utils/format";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export default function AdminPersediaanLaporanPage() {
  const { stock } = useModules();
  const { years, year, setYear } = useReportYear();
  const [month, setMonth] = useState(12);
  const rows = useMemo(() => monthlyRecap(stock.items, stock.movements, year, month), [stock.items, stock.movements, year, month]);
  const sum = (k: "openingValue" | "valueIn" | "valueOut" | "closingValue") => rows.reduce((s, r) => s + r[k], 0);

  const csv = () => downloadCsv(`rekap-persediaan-${year}-${month}.csv`, [["Kode", "Barang", "Stok Awal", "Masuk", "Keluar", "Stok Akhir", "Nilai Awal", "Nilai Masuk", "Nilai Keluar", "Nilai Akhir"], ...rows.map((r) => [r.itemCode, r.itemName, r.openingQuantity, r.quantityIn, r.quantityOut, r.closingQuantity, r.openingValue, r.valueIn, r.valueOut, r.closingValue])]);

  return (
    <ReportShell title="Rekap Persediaan Barang Dagangan" subtitle={`Bulan ${MONTHS[month - 1]} ${year}`} years={years} year={year} onYear={setYear} onCsv={csv}>
      <div className="mb-4 print:hidden"><SelectInput value={month} onChange={(e) => setMonth(Number(e.target.value))} className="!w-auto">{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</SelectInput></div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="border-b border-[#17211C]/40 text-[10px] uppercase tracking-wider text-[#526158]"><th className="py-2 text-left">Kode</th><th className="text-left">Barang</th><th className="text-right">Stok Awal</th><th className="text-right">Masuk</th><th className="text-right">Keluar</th><th className="text-right">Stok Akhir</th><th className="text-right">Nilai Awal</th><th className="text-right">Nilai Akhir</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">
            {rows.map((r) => (<tr key={r.itemId}><td className="py-2 font-mono font-semibold">{r.itemCode}</td><td>{r.itemName}</td><td className="text-right tabular-nums">{r.openingQuantity}</td><td className="text-right tabular-nums text-emerald-700">{r.quantityIn || ""}</td><td className="text-right tabular-nums text-rose-700">{r.quantityOut || ""}</td><td className="text-right tabular-nums font-bold">{r.closingQuantity}</td><td className="text-right tabular-nums">{rp(r.openingValue)}</td><td className="text-right tabular-nums font-semibold">{rp(r.closingValue)}</td></tr>))}
          </tbody>
          <tfoot><tr className="font-bold border-t border-[#17211C]/40"><td colSpan={6} className="pt-3">Jumlah</td><td className="pt-3 text-right tabular-nums">{rp(sum("openingValue"))}</td><td className="pt-3 text-right tabular-nums">{rp(sum("closingValue"))}</td></tr></tfoot>
        </table>
      </div>
      <p className="text-[11px] text-[#7A857F] mt-4 print:hidden">Pembelian bulan ini: {rp(sum("valueIn"))} • Barang keluar (nilai HPP): {rp(sum("valueOut"))}.</p>
    </ReportShell>
  );
}
