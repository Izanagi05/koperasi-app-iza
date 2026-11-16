import { useMemo } from "react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";
import { useFinancialStatements } from "@/hooks/useFinancialStatements";
import { cashBalance } from "@/services/ops/financeOps";

/** Angka ringkas lintas modul untuk dashboard per peran. */
export function useDashboardData() {
  const anggota = useAppSelector((s) => s.anggota);
  const pinjaman = useAppSelector((s) => s.pinjaman.allItems);
  const pinjamanLoading = useAppSelector((s) => s.pinjaman.loadingAll);
  const keuangan = useAppSelector((s) => s.keuangan);
  const akuntansi = useAppSelector((s) => s.akuntansi);
  const shu = useAppSelector((s) => s.shu);
  const persediaan = useAppSelector((s) => s.persediaan);
  const akuntansiPeriods = Array.isArray(akuntansi?.periods) ? akuntansi.periods : [];
  const openYear = Number(
    (
      akuntansiPeriods.find((p) => String(p.status || "").toUpperCase() === "OPEN")?.endDate ??
      akuntansiPeriods[0]?.endDate ??
      `${new Date().getFullYear()}-12-31`
    ).slice(0, 4)
  );
  const statements = useFinancialStatements(openYear, COOPERATIVE_INFO.NAME);

  return useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const loanList = Array.isArray(pinjaman) ? pinjaman : [];
    const memberList = Array.isArray(anggota?.allItems) ? anggota.allItems : [];
    const txList = Array.isArray(keuangan?.transactions) ? keuangan.transactions : [];
    const cashAccounts = Array.isArray(keuangan?.cashBankAccounts) ? keuangan.cashBankAccounts : [];
    const categoryList = Array.isArray(keuangan?.categories) ? keuangan.categories : [];
    const journalList = Array.isArray(akuntansi?.journals) ? akuntansi.journals : [];
    const purchaseList = Array.isArray(persediaan?.purchases) ? persediaan.purchases : [];
    const saleList = Array.isArray(persediaan?.sales) ? persediaan.sales : [];
    const itemList = Array.isArray(persediaan?.items) ? persediaan.items : [];
    const shuCalcs = Array.isArray(shu?.calculations) ? shu.calculations : [];
    const shuRecipients = Array.isArray(shu?.recipients) ? shu.recipients : [];

    const activePinjaman = loanList.filter((l) => {
      const st = String(l.status || "").toLowerCase();
      return ["active", "extended", "aktif"].includes(st);
    });

    const calc = shuCalcs
      .filter((c) => {
        const st = String(c.status || "").toUpperCase();
        return st !== "CANCELLED" && String(c.status || "").toLowerCase() !== "dibatalkan";
      })
      .sort((a, b) => (Number(b.version) || 0) - (Number(a.version) || 0))[0];

    const loadedDocuments = Object.values(anggota?.documentsByMemberId || {}).flat();
    const categoryBebanIds = new Set(
      categoryList
        .filter((category) => (category.reportGroup || "").toUpperCase() === "BEBAN")
        .map((category) => String(category.id)),
    );

    const calculatedCash = cashAccounts.reduce(
      (s, a) => s + cashBalance(txList, a.id, a.openingBalance, a.openingBalanceDate),
      0
    );

    const totalCash = calculatedCash !== 0
      ? calculatedCash
      : (
        statements.balanceSheet?.assets?.rows?.find((a) =>
          a.code.startsWith("11") || a.name.toLowerCase().includes("kas")
        )?.current ??
        txList.reduce((sum, t) => {
          const st = String(t.status || "").toLowerCase();
          if (st === "cancelled" || st === "dibatalkan") return sum;
          const dir = String(t.direction || (t as any).arah_transaksi || "").toUpperCase();
          const amt = Number(t.amount ?? (t as any).nominal ?? 0);
          return dir === "INCOME" || dir === "MASUK" ? sum + amt : dir === "EXPENSE" || dir === "KELUAR" ? sum - amt : sum;
        }, 0)
      );

    return {
      year: openYear,
      statements,
      cash: totalCash,
      activeMembers: memberList.filter((m) => {
        const st = String(m.status_keanggotaan ?? m.status ?? "").toLowerCase();
        return st === "active" || st === "aktif";
      }).length,
      pendingVerification: memberList.filter((m) => {
        const st = String(m.status_keanggotaan ?? m.status ?? "").toLowerCase();
        return st === "pending_verification" || st === "menunggu_verifikasi";
      }).length,
      paymentPending: memberList.filter((m) => {
        const st = String(m.status_keanggotaan ?? m.status ?? "").toLowerCase();
        return st === "payment_pending" || st === "menunggu_sp";
      }).length,
      docsPending: loadedDocuments.filter((d) => {
        const st = String(d.verificationStatus || (d as any).status || "").toUpperCase();
        return st === "PENDING" || st === "MENUNGGU";
      }).length,
      loansSubmitted: loanList.filter((l) => {
        const st = String(l.status || "").toLowerCase();
        return st === "submitted" || st === "diajukan";
      }).length,
      loansUnderReview: loanList.filter((l) => {
        const st = String(l.status || "").toLowerCase();
        return st === "under_review" || st === "under review" || st === "diverifikasi";
      }).length,
      loansApproved: loanList.filter((l) => {
        const st = String(l.status || "").toLowerCase();
        return st === "approved" || st === "disetujui";
      }).length,
      activeLoans: activePinjaman.length,
      receivable: activePinjaman.reduce((s, l) => s + Number(l.remainingBalance ?? l.sisa_pinjaman ?? 0), 0),
      overdue: activePinjaman
        .flatMap((l) => ((l.installments || (l as any).angsuran || []) as any[]))
        .filter((i: any) => {
          const st = String(i.status || "").toUpperCase();
          const isPaid =
            st === "PAID" ||
            st === "LUNAS" ||
            Number(i.paidAmount ?? i.jumlah_bayar ?? 0) >= Number(i.amount ?? i.jumlah_angsuran ?? 1);
          const dueDate = i.dueDate || i.tanggal_jatuh_tempo || "";
          return !isPaid && dueDate && dueDate < today;
        }).length,
      txPending: txList.filter((t) =>
        ["pending_verification", "menunggu_verifikasi", "draft"].includes(String(t.status || "").toLowerCase())
      ).length,
      txVerified: txList.filter((t) =>
        ["verified", "terverifikasi", "dibukukan", "posted"].includes(String(t.status || "").toLowerCase())
      ).length,
      expensesPending: txList.filter((transaction) => {
        const dir = String(transaction.direction || (transaction as any).arah_transaksi || "").toUpperCase();
        const isExpense = dir === "EXPENSE" || dir === "KELUAR";
        const catId = String(transaction.categoryId || (transaction as any).id_kategori_keuangan || "");
        const st = String(transaction.status || "").toLowerCase();
        return (
          isExpense &&
          (categoryBebanIds.size === 0 || categoryBebanIds.has(catId)) &&
          ["pending_verification", "menunggu_verifikasi", "verified", "terverifikasi"].includes(st)
        );
      }).length,
      journalDrafts: journalList.filter((j) => String(j.status || "").toUpperCase() === "DRAFT").length,
      stockDocsOpen:
        purchaseList.filter((p) => ["DRAFT", "RECEIVED", "draft", "diterima"].includes(String(p.status || ""))).length +
        saleList.filter((s) => ["DRAFT", "COMPLETED", "draft", "selesai"].includes(String(s.status || ""))).length,
      lowStock:
        itemList.filter((i) =>
          (i.isActive ?? (i as any).status_aktif ?? true) &&
          Number(i.currentStock ?? (i as any).stok_tersedia ?? 0) <= Number(i.minimumStock ?? (i as any).stok_minimum ?? 0)
        ).length,
      calc,
      shuToApprove: shuCalcs.filter((c) =>
        ["REVIEWED", "diperiksa", "dihitung"].includes(String(c.status || "").toLowerCase()) ||
        String(c.status || "").toUpperCase() === "REVIEWED"
      ).length,
      shuUnpaid: shuRecipients.filter((r) => {
        const isFund = String(r.recipientType || "").toUpperCase() === "FUND";
        const isPaid = ["PAID", "LUNAS"].includes(String(r.paymentStatus || "").toUpperCase());
        return !isFund && !isPaid;
      }).length,
      draftPages: 0,
      membersTotal: memberList.length,
      loading: Boolean(anggota.loadingAll || keuangan.loadingOverview || pinjamanLoading || akuntansi.loadingJournals),
    };
  }, [anggota, pinjaman, pinjamanLoading, keuangan, akuntansi, shu, persediaan, statements, openYear]);
}
