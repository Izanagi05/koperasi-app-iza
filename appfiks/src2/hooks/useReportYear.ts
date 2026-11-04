import { useState } from "react";
import { useAppSelector } from "@/store/hooks";

/** Tahun laporan: daftar tahun dari periode akuntansi, default tahun periode terbuka. */
export function useReportYear() {
  const periods = useAppSelector((s) => s.accounting.periods);
  const years = [...new Set(periods.map((p) => Number(p.endDate.slice(0, 4))))].sort((a, b) => b - a);
  const open = periods.find((p) => p.status === "OPEN");
  const [year, setYear] = useState(open ? Number(open.endDate.slice(0, 4)) : years[0] ?? new Date().getFullYear());
  return { years: years.length ? years : [year], year, setYear };
}
