import { Badge } from "@/components/ui/Badge";
import { IconSimpanan } from "@/components/ui/Icons";

import {
  BaseTable,
  type BaseTableColumn,
  type BaseTableFilter,
} from "@/components/ui/BaseTable";

/**
 * Representasi jenis simpanan dari MasterState.
 */
export interface SavingsTypeOption {
  id: string;
  code: string;
  name: string;
  standardAmount: number;
}

/**
 * Struktur setiap baris mutasi simpanan.
 */
export interface SavingsMutationRow {
  id: number;
  savingsAccountId: number;
  memberId: number;
  memberName: string;
  memberNumber: string;
  savingsAccountNumber: string;

  typeId: string;
  typeCode: string;
  typeName: string;

  amount: number;
  transactionDate: string;
  period: string;
  paymentMethod: string;
  status: string;
  recordedBy: number | null;
  notes: string;
}

/**
 * Props komponen tabel simpanan.
 */
interface SimpananMutationTableProps {
  transactions: SavingsMutationRow[];
  savingsTypes: SavingsTypeOption[];
  loading?: boolean;
}

/**
 * Format nominal rupiah.
 */
function formatCurrency(value: number) {
  return value.toLocaleString("id-ID");
}

/**
 * Format tanggal transaksi.
 */
function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format periode.
 */
function formatPeriod(value: string) {
  if (!value) return "-";

  const [year, month] = value.split("-").map(Number);

  if (
    !year ||
    !month ||
    month < 1 ||
    month > 12
  ) {
    return value;
  }

  return new Date(year, month - 1, 1).toLocaleDateString(
    "id-ID",
    {
      month: "long",
      year: "numeric",
    },
  );
}

/**
 * Format label.
 */
function formatLabel(value: string) {
  if (!value) return "-";

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase(),
    );
}

/**
 * Label status transaksi.
 */
function getStatusLabel(status: string) {
  switch (status?.toLowerCase()) {
    case "terverifikasi":
      return "Terverifikasi";

    case "menunggu_verifikasi":
      return "Menunggu Verifikasi";

    case "menunggu":
    case "pending":
      return "Menunggu";

    case "ditolak":
      return "Ditolak";

    case "dibatalkan":
      return "Dibatalkan";

    default:
      return formatLabel(status);
  }
}

/**
 * Warna status transaksi.
 */
function getStatusClass(status: string) {
  switch (status?.toLowerCase()) {
    case "terverifikasi":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "ditolak":
    case "dibatalkan":
      return "bg-rose-50 text-rose-700 border-rose-200";

    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

export function SimpananMutationTable({
  transactions,
  savingsTypes,
  loading = false,
}: SimpananMutationTableProps) {
  /**
   * Filter utama: semua jenis simpanan.
   */
  const filters: BaseTableFilter[] = [
    {
      value: "ALL",
      label: "Semua",
      count: transactions.length,
      all: true,
    },

    /**
     * Filter jenis simpanan dinamis
     * berdasarkan MasterState.savingsTypes.
     */
    ...savingsTypes.map((type) => ({
      value: type.id,
      label: type.name,
      count: transactions.filter(
        (transaction) =>
          transaction.typeId === type.id,
      ).length,
    })),
  ];

  /**
   * Definisi kolom tabel.
   */
  const columns: BaseTableColumn<SavingsMutationRow>[] = [
    {
      key: "id",
      header: "ID Transaksi",
      render: (transaction) => (
        <span className="font-mono text-xs text-[#0B6B4F] font-semibold whitespace-nowrap">
          #{transaction.id}
        </span>
      ),
    },

    {
      key: "member",
      header: "Nama Anggota",
      render: (transaction) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {transaction.memberName}
          </div>

          <div className="text-[11px] text-[#7A857F]">
            {transaction.memberNumber}
          </div>
        </div>
      ),
    },

    {
      key: "account",
      header: "Rekening Simpanan",
      render: (transaction) => (
        <span className="font-mono text-xs text-[#526158] whitespace-nowrap">
          {transaction.savingsAccountNumber}
        </span>
      ),
    },

    {
      key: "type",
      header: "Jenis Simpanan",
      render: (transaction) => (
        <div className="whitespace-nowrap">
          <Badge variant="info" size="sm">
            {transaction.typeName}
          </Badge>

          <div className="text-[10px] text-[#7A857F] mt-1">
            {transaction.typeCode}
          </div>
        </div>
      ),
    },

    {
      key: "period",
      header: "Periode",
      render: (transaction) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {formatPeriod(transaction.period)}
        </span>
      ),
    },

    {
      key: "date",
      header: "Tanggal Pembayaran",
      render: (transaction) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {formatDate(transaction.transactionDate)}
        </span>
      ),
    },

    {
      key: "method",
      header: "Metode",
      render: (transaction) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {formatLabel(transaction.paymentMethod)}
        </span>
      ),
    },

    {
      key: "officer",
      header: "ID Petugas",
      render: (transaction) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {transaction.recordedBy !== null
            ? `ID #${transaction.recordedBy}`
            : "-"}
        </span>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (transaction) => (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${getStatusClass(
            transaction.status,
          )}`}
        >
          {getStatusLabel(transaction.status)}
        </span>
      ),
    },

    {
      key: "amount",
      header: "Nominal Transaksi",
      align: "right",
      render: (transaction) => (
        <span className="font-bold text-[#0B6B4F] tabular-nums whitespace-nowrap">
          Rp{formatCurrency(transaction.amount)}
        </span>
      ),
    },
  ];

  return (
    <BaseTable<SavingsMutationRow>
      title="Catatan Mutasi Simpanan"
      data={transactions}
      columns={columns}
      rowKey={(transaction) => transaction.id}

      /**
       * Menentukan nilai yang bisa dicari.
       */
      searchableText={(transaction) =>
        [
          transaction.memberName,
          transaction.memberNumber,
          transaction.savingsAccountNumber,
          transaction.typeName,
          transaction.typeCode,
          String(transaction.id),
          transaction.period,
          transaction.paymentMethod,
          transaction.status,
          transaction.notes,
          String(transaction.recordedBy ?? ""),
        ].join(" ")
      }
      searchPlaceholder="Cari anggota / transaksi..."

      /**
       * Filter jenis simpanan.
       */
      filters={filters}
      getFilterValue={(transaction) =>
        transaction.typeId
      }

      /**
       * Tampilan ketika kosong atau loading.
       */
      loading={loading}
      loadingLabel="Memuat mutasi simpanan..."
      emptyTitle="Tidak Ada Mutasi Simpanan"
      emptyDescription="Belum ada transaksi simpanan yang tercatat."
      emptyIcon={<IconSimpanan size={28} />}

      /**
       * Pagination.
       */
      pageSizeOptions={[10, 25, 50]}
      defaultPageSize={10}
    />
  );
}