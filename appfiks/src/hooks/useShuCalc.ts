import { useEffect, useState } from "react";
import { useAppSelector } from "@/store/hooks";
import { useAppDispatch } from "@/store/hooks";
import {
  fetchShuAllocations,
  fetchShuDeductions,
  fetchShuPayments,
  fetchShuRecipients,
  fetchShuSchemeComponents,
} from "@/store/slices/shuSlice";

/** Pemilihan perhitungan SHU aktif (default: yang disetujui, lalu versi terbaru yang tidak dibatalkan). */
export function useShuCalc(initialId?: string) {
  const shu = useAppSelector((s) => s.shu);
  const dispatch = useAppDispatch();
  const usable = shu.calculations.filter((c) => c.status !== "CANCELLED");
  const def = usable.find((c) => c.status === "APPROVED") ?? usable.slice().sort((a, b) => b.version - a.version)[0];
  const [id, setId] = useState<string | undefined>(initialId);
  const calc = shu.calculations.find((c) => c.id === (id ?? def?.id));
  const period = calc ? shu.periods.find((p) => p.id === calc.shuPeriodId) : undefined;
  const scheme = calc ? shu.schemes.find((s) => s.id === calc.schemeId) : undefined;
  const recipients = calc ? shu.recipients.filter((r) => r.calculationId === calc.id) : [];

  useEffect(() => {
    if (!calc) return;
    if (shu.allocationsCalculationId !== calc.id) {
      void dispatch(fetchShuAllocations(calc.id));
    }
    if (shu.recipientsCalculationId !== calc.id) {
      void dispatch(fetchShuRecipients(calc.id));
    }
    if (shu.schemeComponentsSchemeId !== calc.schemeId) {
      void dispatch(fetchShuSchemeComponents(calc.schemeId));
    }
    if (shu.paymentsRecipientId !== calc.id) {
      void dispatch(fetchShuPayments(calc.id));
    }
    if (shu.deductionsRecipientId !== calc.id) {
      void dispatch(fetchShuDeductions(calc.id));
    }
  }, [
    calc,
    dispatch,
    shu.allocationsCalculationId,
    shu.recipientsCalculationId,
    shu.schemeComponentsSchemeId,
    shu.paymentsRecipientId,
    shu.deductionsRecipientId,
  ]);

  return { shu, calc, period, scheme, recipients, setId, calculations: shu.calculations };
}
