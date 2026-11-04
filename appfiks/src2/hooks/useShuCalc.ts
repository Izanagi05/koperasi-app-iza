import { useState } from "react";
import { useAppSelector } from "@/store/hooks";

/** Pemilihan perhitungan SHU aktif (default: yang disetujui, lalu versi terbaru yang tidak dibatalkan). */
export function useShuCalc(initialId?: string) {
  const shu = useAppSelector((s) => s.shu);
  const usable = shu.calculations.filter((c) => c.status !== "CANCELLED");
  const def = usable.find((c) => c.status === "APPROVED") ?? usable.slice().sort((a, b) => b.version - a.version)[0];
  const [id, setId] = useState<string | undefined>(initialId);
  const calc = shu.calculations.find((c) => c.id === (id ?? def?.id));
  const period = calc ? shu.periods.find((p) => p.id === calc.shuPeriodId) : undefined;
  const scheme = calc ? shu.schemes.find((s) => s.id === calc.schemeId) : undefined;
  const recipients = calc ? shu.recipients.filter((r) => r.calculationId === calc.id) : [];
  return { shu, calc, period, scheme, recipients, setId, calculations: shu.calculations };
}
