import { useMemo } from "react";
import { BaseTable, type BaseTableColumn, type BaseTableFilter } from "@/components/ui/BaseTable";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtDate, rp } from "@/utils/format";
import type { CashBankAccount, KeuanganTransaksi } from "@/types/cooperative-modules";
import type { KeuanganCategory } from "@/types/cooperative-extra";

interface Props {
  transactions: KeuanganTransaksi[];
  categories: KeuanganCategory[];
  cashBankAccounts: CashBankAccount[];
  directionFilter?: "ALL" | "INCOME" | "EXPENSE" | "TRANSFER";
  statusTab?: "ALL" | KeuanganTransaksi["status"];
  searchPlaceholder?: string;
  onRowClick?: (transaction: KeuanganTransaksi) => void;
  onDirectionFilterChange?: (direction: "ALL" | "INCOME" | "EXPENSE" | "TRANSFER") => void;
  onStatusTabChange?: (status: "ALL" | KeuanganTransaksi["status"]) => void;
  onRefresh?: () => void | Promise<void>;
  loading?: boolean;
}

export const TransaksiKeuanganTable = ({
  transactions,
  categories,
  cashBankAccounts,
  directionFilter = "ALL",
  statusTab = "ALL",
  searchPlaceholder = "Cari nomor transaksi, uraian, akun, atau kategori...",
  onRowClick,
  onStatusTabChange,
  onRefresh,
  loading = false,
}: Props) => {
  const catMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const accMap = useMemo(() => {
    const map = new Map<string, string>();
    cashBankAccounts.forEach((a) => map.set(a.id, a.name));
    return map;
  }, [cashBankAccounts]);

  const getAccountLabel = (t: KeuanganTransaksi) => {
    if (t.direction === "TRANSFER") {
      const src = accMap.get(t.sourceCashBankAccountId ?? "") ?? "Kas";
      const dst = accMap.get(t.targetCashBankAccountId ?? "") ?? "Bank";
      return `${src} → ${dst}`;
    }
    return accMap.get(t.cashBankAccountId ?? "") ?? "-";
  };

  const columns: BaseTableColumn<KeuanganTransaksi>[] = [
    {
      key: "referenceNumber",
      header: "No. Transaksi",
      render: (t: KeuanganTransaksi) => (
        <div>
          <span className="font-mono font-bold text-[#09A46E] text-xs">
            {t.referenceNumber}
          </span>
          {t.sourceModule && (
            <div className="text-[10px] text-[#7A857F] uppercase tracking-wider mt-0.5">
              Modul: {t.sourceModule}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      render: (t: KeuanganTransaksi) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {fmtDate(t.date)}
        </span>
      ),
    },
    {
      key: "description",
      header: "Uraian & Kategori",
      render: (t: KeuanganTransaksi) => (
        <div className="max-w-xs sm:max-w-sm">
          <div className="font-semibold text-xs text-[#17211C] line-clamp-1">
            {t.description || "-"}
          </div>
          <div className="text-[11px] text-[#526158] flex items-center gap-1.5 mt-0.5">
            <span className="font-medium text-[#09A46E]">
              {catMap.get(t.categoryId) ?? "Kategori Umum"}
            </span>
            <span>•</span>
            <span className="text-[#7A857F]">{getAccountLabel(t)}</span>
          </div>
        </div>
      ),
    },
    {
      key: "paymentMethod",
      header: "Metode",
      render: (t: KeuanganTransaksi) => (
        <span className="text-xs uppercase font-medium text-[#526158]">
          {t.paymentMethod ?? "Tunai"}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Nominal",
      align: "right",
      render: (t: KeuanganTransaksi) => {
        const isIncome = t.direction === "INCOME";
        const isExpense = t.direction === "EXPENSE";
        return (
          <span
            className={`font-bold tabular-nums text-xs whitespace-nowrap ${
              isIncome
                ? "text-emerald-700"
                : isExpense
                ? "text-rose-700"
                : "text-slate-800"
            }`}
          >
            {isIncome ? "+ " : isExpense ? "- " : ""}
            {rp(t.amount)}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (t: KeuanganTransaksi) => <StatusBadge status={t.status} />,
    },
  ];

  // Filter Pills untuk Arah Transaksi
  const pills: BaseTableFilter[] = [
    { value: "ALL", label: "Semua Arah", count: transactions.length },
    {
      value: "INCOME",
      label: "Pemasukan",
      count: transactions.filter((t) => t.direction === "INCOME").length,
    },
    {
      value: "EXPENSE",
      label: "Pengeluaran",
      count: transactions.filter((t) => t.direction === "EXPENSE").length,
    },
    {
      value: "TRANSFER",
      label: "Mutasi Kas/Bank",
      count: transactions.filter((t) => t.direction === "TRANSFER").length,
    },
  ];

  // Filter rows berdasarkan directionFilter & statusTab
  const filteredData = useMemo(() => {
    return transactions.filter((t) => {
      if (directionFilter !== "ALL" && t.direction !== directionFilter) return false;
      if (statusTab !== "ALL" && t.status !== statusTab) return false;
      return true;
    });
  }, [transactions, directionFilter, statusTab]);

  return (
    <div className="space-y-3">
      {/* Tab Navigasi Status jika ada callback onStatusTabChange */}
      {onStatusTabChange && (
        <div className="flex items-center gap-2 border-b border-[#DCE3DE] pb-2 text-xs">
          {[
            { key: "ALL", label: "Semua Status" },
            { key: "POSTED", label: "Dibukukan / Diposting" },
            { key: "PENDING_VERIFICATION", label: "Menunggu Verifikasi" },
            { key: "VERIFIED", label: "Terverifikasi" },
            { key: "CANCELLED", label: "Dibatalkan" },
          ].map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => onStatusTabChange(st.key as any)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                statusTab === st.key
                  ? "bg-[#09A46E] text-white"
                  : "text-[#526158] hover:bg-[#F2F6F3]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      <BaseTable
        data={filteredData}
        columns={columns}
        rowKey={(row) => row.id}
        filters={pills}
        getFilterValue={(row) => row.direction}
        searchPlaceholder={searchPlaceholder}
        searchableText={(row) => `${row.referenceNumber} ${row.description} ${row.paymentMethod}`}
        onRowClick={onRowClick}
        onRefresh={onRefresh}
        loading={loading}
        emptyTitle="Tidak ada transaksi keuangan yang sesuai dengan kriteria penyaringan."
      />
    </div>
  );
};
export default TransaksiKeuanganTable;
