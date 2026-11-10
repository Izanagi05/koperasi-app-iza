import { useMemo } from "react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";
import { useFinancialStatements } from "@/context/ModulesContext";
import { cashBalance } from "@/services/ops/financeOps";

/** Angka ringkas lintas modul untuk dashboard per peran. */
export function useDashboardData() {
  const anggota = useAppSelector((s) => s.anggota);
  const pinjaman = useAppSelector((s) => s.pinjaman.allItems);
  const keuangan = useAppSelector((s) => s.keuangan);
  const akuntansi = useAppSelector((s) => s.akuntansi);
  const shu = useAppSelector((s) => s.shu);
  const persediaan = useAppSelector((s) => s.persediaan);
  const konten = useAppSelector((s) => s.konten);
  const openYear = Number((akuntansi.periods.find((p) => p.status === "OPEN")?.endDate ?? `${new Date().getFullYear()}-12-31`).slice(0, 4));
  const statements = useFinancialStatements(openYear, COOPERATIVE_INFO.NAME);

  return useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const activePinjaman = pinjaman.filter((l) => ["ACTIVE", "EXTENDED"].includes(l.status));
    const calc = shu.calculations.filter((c) => c.status !== "CANCELLED").sort((a, b) => b.version - a.version)[0];
    const loadedDocuments = Object.values(anggota.documentsByMemberId).flat();
    const categoryBebanIds = new Set(
      keuangan.categories
        .filter((category) => category.reportGroup.toUpperCase() === "BEBAN")
        .map((category) => category.id),
    );
    return {
      year: openYear,
      statements,
      cash: keuangan.cashBankAccounts.reduce((s, a) => s + cashBalance(keuangan.transactions, a.id, a.openingBalance, a.openingBalanceDate), 0),
      activeMembers: anggota.allItems.filter((m) => m.status === "ACTIVE").length,
      pendingVerification: anggota.allItems.filter((m) => m.status === "PENDING_VERIFICATION").length,
      paymentPending: anggota.allItems.filter((m) => m.status === "PAYMENT_PENDING").length,
      docsPending: loadedDocuments.filter((d) => d.verificationStatus === "PENDING").length,
      loansSubmitted: pinjaman.filter((l) => l.status === "SUBMITTED").length,
      loansUnderReview: pinjaman.filter((l) => l.status === "UNDER_REVIEW").length,
      loansApproved: pinjaman.filter((l) => l.status === "APPROVED").length,
      activeLoans: activePinjaman.length,
      receivable: activePinjaman.reduce((s, l) => s + l.remainingBalance, 0),
      overdue: activePinjaman.flatMap((l) => l.installments).filter((i) => i.status !== "PAID" && i.dueDate < today).length,
      txPending: keuangan.transactions.filter((t) => t.status === "PENDING_VERIFICATION").length,
      txVerified: keuangan.transactions.filter((t) => t.status === "VERIFIED").length,
      expensesPending: keuangan.transactions.filter((transaction) =>
        transaction.direction === "EXPENSE" &&
        categoryBebanIds.has(transaction.categoryId) &&
        ["PENDING_VERIFICATION", "VERIFIED"].includes(transaction.status),
      ).length,
      journalDrafts: akuntansi.journals?.filter((j) => j.status === "DRAFT").length,
      stockDocsOpen: persediaan.purchases?.filter((p) => ["DRAFT", "RECEIVED"].includes(p.status)).length + persediaan.sales?.filter((s) => ["DRAFT", "COMPLETED"].includes(s.status)).length,
      lowStock: persediaan.items?.filter((i) => i.isActive && i.currentStock <= (i.minimumStock ?? 0)).length,
      calc,
      shuToApprove: shu.calculations?.filter((c) => c.status === "REVIEWED").length,
      shuUnpaid: shu.recipients?.filter((r) => r.recipientType !== "FUND" && r.paymentStatus !== "PAID" && shu.calculations.find((c) => c.id === r.calculationId)?.status === "APPROVED").length,
      draftPages: konten.pages?.filter((p) => p.status === "DRAFT").length,
    };
  }, [anggota, pinjaman, keuangan, akuntansi, shu, persediaan, konten, statements, openYear]);
}
