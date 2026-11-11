import { useMemo, useState } from "react";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/common/Field";
import { useAppSelector } from "@/store/hooks";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp } from "@/utils/format";
import type {
  CashBankAccount,
  KeuanganTransaksi,
} from "@/types/cooperative-modules";
import type { KeuanganCategory } from "@/types/cooperative-extra";

function movementForAccount(
  transaction: KeuanganTransaksi,
  accountId: string,
): number {
  if (transaction.status !== "POSTED") return 0;
  if (transaction.direction === "TRANSFER") {
    if (transaction.sourceCashBankAccountId === accountId) return -transaction.amount;
    if (transaction.targetCashBankAccountId === accountId) return transaction.amount;
    return 0;
  }
  if (transaction.cashBankAccountId !== accountId) return 0;
  return transaction.direction === "INCOME"
    ? transaction.amount
    : -transaction.amount;
}

interface CategorySummary {
  id: string;
  code: string;
  name: string;
  reportGroup: string;
  income: number;
  expense: number;
}

export default function RingkasanKeuangan() {
  const { categories, cashBankAccounts, transactions, error } = useAppSelector(
    (state) => state.keuangan,
  );
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const postedTransactions = useMemo(
    () =>
      transactions.filter(
        (transaction) =>
          transaction.status === "POSTED" &&
          (!from || transaction.date >= from) &&
          (!to || transaction.date <= to),
      ),
    [transactions, from, to],
  );
  const totalMasuk = postedTransactions
    .filter((transaction) => transaction.direction === "INCOME")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalKeluar = postedTransactions
    .filter((transaction) => transaction.direction === "EXPENSE")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const saldoKasBank = cashBankAccounts.reduce(
    (total, account) =>
      total +
        cashBalance(
          transactions,
          account.id,
          account.openingBalance,
          account.openingBalanceDate,
        ),
    0,
  );
  const categorySummaries: CategorySummary[] = categories
    .filter((category) =>
      ["PENDAPATAN", "BEBAN"].includes(category.reportGroup.toUpperCase()),
    )
    .map((category) => {
      const related = postedTransactions.filter(
        (transaction) => transaction.categoryId === category.id,
      );
      return {
        id: category.id,
        code: category.code,
        name: category.name,
        reportGroup: category.reportGroup,
        income: related
          .filter((transaction) => transaction.direction === "INCOME")
          .reduce((total, transaction) => total + transaction.amount, 0),
        expense: related
          .filter((transaction) => transaction.direction === "EXPENSE")
          .reduce((total, transaction) => total + transaction.amount, 0),
      };
    });

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? id;
  const accountName = (id: string) =>
    cashBankAccounts.find((account) => account.id === id)?.name ?? id;
  const transactionAccounts = (transaction: KeuanganTransaksi) =>
    transaction.direction === "TRANSFER"
      ? `${accountName(transaction.sourceCashBankAccountId ?? "")} → ${accountName(transaction.targetCashBankAccountId ?? "")}`
      : accountName(transaction.cashBankAccountId);

  const accountColumns: Column<CashBankAccount>[] = [
    {
      key: "account",
      header: "Kas / Bank",
      render: (account) => (
        <div>
          <div className="font-semibold text-[#17211C]">{account.name}</div>
          <div className="text-[10px] text-[#7A857F]">
            {account.code} · {account.type === "BANK" ? "Bank" : "Kas"}
          </div>
        </div>
      ),
    },
    {
      key: "opening",
      header: "Saldo Awal",
      align: "right",
      render: (account) => rp(account.openingBalance ?? 0),
    },
    {
      key: "movement",
      header: "Mutasi Periode",
      align: "right",
      render: (account) =>
        rp(
          postedTransactions.reduce(
            (total, transaction) =>
              total + movementForAccount(transaction, account.id),
            0,
          ),
        ),
    },
    {
      key: "balance",
      header: "Saldo Saat Ini",
      align: "right",
      render: (account) => (
        <span className="font-bold tabular-nums">
          {rp(
            cashBalance(
              transactions,
              account.id,
              account.openingBalance,
              account.openingBalanceDate,
            ),
          )}
        </span>
      ),
    },
  ];

  const transactionColumns: Column<KeuanganTransaksi>[] = [
    {
      key: "reference",
      header: "Nomor Transaksi",
      render: (transaction) => (
        <span className="font-mono font-semibold text-[#0B6B4F]">
          {transaction.referenceNumber}
        </span>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      render: (transaction) => fmtDate(transaction.date),
    },
    {
      key: "description",
      header: "Uraian",
      render: (transaction) => (
        <div>
          <div className="font-medium text-[#17211C]">
            {transaction.description || "-"}
          </div>
          <div className="text-[10px] text-[#7A857F]">
            {categoryName(transaction.categoryId)} ·{" "}
            {transactionAccounts(transaction)}
          </div>
        </div>
      ),
    },
    {
      key: "direction",
      header: "Arah",
      render: (transaction) =>
        transaction.direction === "INCOME"
          ? "Masuk"
          : transaction.direction === "EXPENSE"
            ? "Keluar"
            : "Mutasi",
    },
    {
      key: "method",
      header: "Metode",
      render: (transaction) => transaction.paymentMethod ?? "-",
    },
    {
      key: "amount",
      header: "Nominal",
      align: "right",
      render: (transaction) => (
        <span className="font-semibold tabular-nums">
          {rp(transaction.amount)}
        </span>
      ),
    },
  ];

  const categoryColumns: Column<KeuanganCategory>[] = [
    {
      key: "code",
      header: "Kode",
      render: (category) => (
        <span className="font-mono text-[#0B6B4F]">{category.code}</span>
      ),
    },
    { key: "name", header: "Kategori", render: (category) => category.name },
    {
      key: "direction",
      header: "Arah",
      render: (category) =>
        category.direction === "INCOME"
          ? "Pemasukan"
          : category.direction === "EXPENSE"
            ? "Pengeluaran"
            : "Mutasi",
    },
    { key: "group", header: "Kelompok Laporan", render: (category) => category.reportGroup },
  ];

  const reportColumns: Column<CategorySummary>[] = [
    { key: "code", header: "Kode", render: (category) => category.code },
    { key: "name", header: "Kategori", render: (category) => category.name },
    { key: "group", header: "Kelompok", render: (category) => category.reportGroup },
    {
      key: "income",
      header: "Pendapatan",
      align: "right",
      render: (category) => rp(category.income),
    },
    {
      key: "expense",
      header: "Beban",
      align: "right",
      render: (category) => rp(category.expense),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ringkasan Keuangan"
        description="Ringkasan kas, bank, dan transaksi berdasarkan data akun, kategori, serta buku kas yang tersedia di API."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="print:hidden"
          >
            Cetak
          </Button>
        }
      />
      <FormError message={error ?? ""} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Saldo Kas & Bank" value={rp(saldoKasBank)} variant="highlight" />
        <StatCard label="Pemasukan Dibukukan" value={rp(totalMasuk)} />
        <StatCard label="Pengeluaran Dibukukan" value={rp(totalKeluar)} />
      </div>

      <Card
        title="Arus Kas Periode"
        actions={
          <div className="flex items-center gap-2 text-xs">
            <label>
              Dari{" "}
              <input
                aria-label="Tanggal mulai periode"
                className="rounded border border-[#DCE3DE] px-2 py-1"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label>
              Sampai{" "}
              <input
                aria-label="Tanggal akhir periode"
                className="rounded border border-[#DCE3DE] px-2 py-1"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
          </div>
        }
      >
        <p className="mb-3 text-xs text-[#7A857F]">
          Perhitungan menggunakan transaksi berstatus dibukukan; mutasi antar-akun
          mengubah saldo akun tetapi tidak dihitung sebagai pemasukan atau
          pengeluaran koperasi.
        </p>
        <DataTable
          rows={cashBankAccounts}
          columns={accountColumns}
          rowKey={(account) => account.id}
          emptyTitle="Belum Ada Akun Kas/Bank"
        />
      </Card>

      <Card title="Mutasi Keuangan Terbaru">
        <DataTable
          rows={transactions
            .slice()
            .sort(
              (first, second) =>
                second.date.localeCompare(first.date) ||
                second.referenceNumber.localeCompare(first.referenceNumber),
            )
            .slice(0, 20)}
          columns={transactionColumns}
          rowKey={(transaction) => transaction.id}
          emptyTitle="Belum Ada Transaksi Keuangan"
        />
      </Card>

      <Card title="Ringkasan Pendapatan & Beban">
        <p className="mb-3 text-xs text-[#7A857F]">
          Nilai dihitung dari transaksi yang dibukukan dan kategori berkelompok
          PENDAPATAN atau BEBAN pada periode yang dipilih.
        </p>
        <DataTable
          rows={categorySummaries}
          columns={reportColumns}
          rowKey={(category) => category.id}
          emptyTitle="Belum Ada Transaksi Pendapatan atau Beban"
        />
      </Card>

      <Card title="Kategori Transaksi">
        <DataTable
          rows={categories}
          columns={categoryColumns}
          rowKey={(category) => category.id}
          emptyTitle="Belum Ada Kategori"
        />
      </Card>
    </div>
  );
}
