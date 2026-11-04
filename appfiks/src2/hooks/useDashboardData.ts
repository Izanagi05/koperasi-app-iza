import { useMemo } from "react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";
import { useFinancialStatements } from "@/context/ModulesContext";
import { cashBalance } from "@/services/ops/financeOps";

/** Angka ringkas lintas modul untuk dashboard per peran. */
export function useDashboardData() {
  const coop = useAppSelector((s) => s.cooperative);
  const finance = useAppSelector((s) => s.finance);
  const accounting = useAppSelector((s) => s.accounting);
  const shu = useAppSelector((s) => s.shu);
  const stock = useAppSelector((s) => s.stock);
  const master = useAppSelector((s) => s.master);
  const cms = useAppSelector((s) => s.cms);
  const openYear = Number((accounting.periods.find((p) => p.status === "OPEN")?.endDate ?? `${new Date().getFullYear()}-12-31`).slice(0, 4));
  const statements = useFinancialStatements(openYear, COOPERATIVE_INFO.NAME);

  return useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const activeLoans = coop.loans.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status));
    const calc = shu.calculations.filter((c) => c.status !== "CANCELLED").sort((a, b) => b.version - a.version)[0];
    return {
      year: openYear,
      statements,
      cash: finance.accounts.reduce((s, a) => s + cashBalance(finance.transactions, a.id), 0),
      activeMembers: coop.members.filter((m) => m.status === "ACTIVE").length,
      pendingVerification: coop.members.filter((m) => m.status === "PENDING_VERIFICATION").length,
      paymentPending: coop.members.filter((m) => m.status === "PAYMENT_PENDING").length,
      docsPending: master.memberDocuments.filter((d) => d.verificationStatus === "PENDING").length,
      loansSubmitted: coop.loans.filter((l) => l.status === "SUBMITTED").length,
      loansUnderReview: coop.loans.filter((l) => l.status === "UNDER_REVIEW").length,
      loansApproved: coop.loans.filter((l) => l.status === "APPROVED").length,
      activeLoans: activeLoans.length,
      receivable: activeLoans.reduce((s, l) => s + l.remainingBalance, 0),
      overdue: activeLoans.flatMap((l) => l.installments).filter((i) => i.status !== "PAID" && i.dueDate < today).length,
      txPending: finance.transactions.filter((t) => t.status === "PENDING_VERIFICATION").length,
      txVerified: finance.transactions.filter((t) => t.status === "VERIFIED").length,
      expensesPending: finance.expenses.filter((e) => ["PENDING_APPROVAL", "APPROVED"].includes(e.status)).length,
      journalDrafts: accounting.journals.filter((j) => j.status === "DRAFT").length,
      stockDocsOpen: stock.purchases.filter((p) => ["DRAFT", "RECEIVED"].includes(p.status)).length + stock.sales.filter((s) => ["DRAFT", "COMPLETED"].includes(s.status)).length,
      lowStock: stock.items.filter((i) => i.isActive && i.currentStock <= (i.minimumStock ?? 0)).length,
      calc,
      shuToApprove: shu.calculations.filter((c) => c.status === "REVIEWED").length,
      shuUnpaid: shu.recipients.filter((r) => r.recipientType !== "FUND" && r.paymentStatus !== "PAID" && shu.calculations.find((c) => c.id === r.calculationId)?.status === "APPROVED").length,
      draftPages: cms.pages.filter((p) => p.status === "DRAFT").length,
    };
  }, [coop, finance, accounting, shu, stock, master, cms, statements, openYear]);
}
