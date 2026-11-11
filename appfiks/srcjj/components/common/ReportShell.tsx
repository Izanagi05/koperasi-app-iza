import type { ReactNode } from "react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { Button } from "@/components/ui/Button";
import { IconPrinter } from "@/components/ui/Icons";
import { SelectInput } from "./Field";

/** Kerangka laporan: pilih tahun, tombol cetak/unduh, dan kop laporan. */
export default function ReportShell({
  title,
  subtitle,
  years,
  year,
  onYear,
  onCsv,
  children,
}: {
  title: string;
  subtitle: string;
  years: number[];
  year: number;
  onYear: (y: number) => void;
  onCsv?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex min-w-0 flex-col items-start justify-between gap-4 rounded-[24px] border border-[#E4EDE8] bg-white p-5 shadow-xs print:hidden sm:flex-row sm:items-center sm:p-6">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#17211C] sm:text-2xl">{title}</h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">Dihitung otomatis dari jurnal yang sudah diposting.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SelectInput value={year} onChange={(e) => onYear(Number(e.target.value))} className="!w-auto">
            {years.map((y) => (<option key={y} value={y}>Tahun {y}</option>))}
          </SelectInput>
          {onCsv && <Button variant="outline" size="sm" onClick={onCsv}>Unduh CSV</Button>}
          <Button variant="outline" size="sm" onClick={() => window.print()} className="flex items-center gap-1.5"><IconPrinter size={16} />Cetak</Button>
        </div>
      </div>
      <div className="min-w-0 rounded-[24px] border border-[#E4EDE8] bg-white p-5 shadow-xs sm:p-8 print:border-0 print:shadow-none">
        <div className="text-center border-b-2 border-[#17211C]/80 pb-4 mb-5">
          <div className="text-sm font-black tracking-wide uppercase text-[#17211C]">{COOPERATIVE_INFO.NAME}</div>
          <div className="text-base font-bold text-[#17211C] mt-1">{title}</div>
          <div className="text-xs text-[#526158] mt-0.5">{subtitle}</div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ReportRow({
  label,
  value,
  previous,
  bold,
  indent,
  top,
}: {
  label: string;
  value: string;
  previous?: string;
  bold?: boolean;
  indent?: boolean;
  top?: boolean;
}) {
  return (
    <tr className={`${bold ? "font-bold" : ""} ${top ? "border-t border-[#17211C]/30" : ""}`}>
      <td className={`py-1.5 ${indent ? "pl-6" : ""}`}>{label}</td>
      <td className="py-1.5 text-right tabular-nums">{value}</td>
      {previous !== undefined && <td className="py-1.5 text-right tabular-nums text-[#7A857F]">{previous}</td>}
    </tr>
  );
}
