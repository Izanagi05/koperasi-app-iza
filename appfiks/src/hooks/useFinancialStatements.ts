import { useMemo } from "react";
import { useAppSelector } from "@/store/hooks";
import * as engine from "@/services/accountingEngine";

/**
 * Hook kalkulasi laporan keuangan dari jurnal berstatus POSTED di Redux store akuntansi.
 */
export function useFinancialStatements(year: number, koperasi: string) {
  const { accounts, journals } = useAppSelector((s) => s.akuntansi);
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeJournals = Array.isArray(journals) ? journals : [];
  return useMemo(() => {
    const asOf = `${year}-12-31`;
    return {
      profitAndLoss: engine.buildProfitAndLoss(safeAccounts, safeJournals, year, koperasi),
      balanceSheet: engine.buildBalanceSheet(safeAccounts, safeJournals, asOf),
      cashFlow: engine.buildCashFlow(safeAccounts, safeJournals, year),
      trialBalance: engine.buildTrialBalance(safeAccounts, safeJournals, asOf),
    };
  }, [safeAccounts, safeJournals, year, koperasi]);
}
