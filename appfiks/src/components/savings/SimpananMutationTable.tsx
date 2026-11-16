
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
 * Struktur relasi jenis simpanan dari Laravel.
 */
interface SavingsMutationApiType {
  id_jenis_simpanan: number;
  kode: string;
  nama: string;
  deskripsi?: string | null;
  nominal_standar: string | number | null;
}

/**
 * Struktur relasi simpanan dari Laravel.
 */
interface SavingsMutationApiSavings {
  id_simpanan: number;
  id_anggota: number;
  id_jenis_simpanan: number;
  nomor_rekening_simpanan: string;
  target_simpanan: string | null;
  tanggal_dibuka: string;
  status: string;
  jenis_simpanan?: SavingsMutationApiType | null;
}

/**
 * Struktur relasi anggota dari Laravel.
 */
interface SavingsMutationApiMember {
  id_anggota: number;
  id_pengguna?: number;
  nomor_anggota: string;
  nama_lengkap: string;
}

/**
 * Struktur JSON transaksi simpanan dari Laravel.
 */
export interface SavingsMutationApiItem {
  id_transaksi_simpanan: number;
  id_simpanan: number;
  id_anggota: number;
  jenis_transaksi?: "setor" | "tarik" | string;
  nominal: string | number;
  tanggal_pembayaran: string;
  metode_pembayaran: string;
  periode: string | null;
  status: string;
  id_transaksi_keuangan: number | null;
  dicatat_oleh: number | null;
  catatan: string | null;

  simpanan?: SavingsMutationApiSavings | null;
  anggota?: SavingsMutationApiMember | null;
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
  transactionKind: "setor" | "tarik";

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
  transactions: SavingsMutationApiItem[];
  savingsTypes: SavingsTypeOption[];
  loading?: boolean;
  canVerify?: boolean;
  onApprove?: (row: SavingsMutationRow) => void;
  onReject?: (row: SavingsMutationRow) => void;
  onRefresh?: () => void | Promise<void>;
}

/**
 * Mapping JSON Laravel ke struktur baris tabel.
 */
function mapSavingsMutation(
  item: SavingsMutationApiItem,
): SavingsMutationRow {
  const savings = item.simpanan;
  const savingsType = savings?.jenis_simpanan;
  const member = item.anggota;
  const transactionKind: "setor" | "tarik" =
    String(item.jenis_transaksi || "setor").toLowerCase() === "tarik"
      ? "tarik"
      : "setor";

  return {
    id: item.id_transaksi_simpanan,

    savingsAccountId: item.id_simpanan,
    memberId: item.id_anggota,

    memberName: member?.nama_lengkap ?? "-",
    memberNumber: member?.nomor_anggota ?? "-",

    savingsAccountNumber:
      savings?.nomor_rekening_simpanan ?? "-",

    typeId: String(
      savingsType?.id_jenis_simpanan ??
        savings?.id_jenis_simpanan ??
        "",
    ),

    typeCode: savingsType?.kode ?? "-",
    typeName: savingsType?.nama ?? "-",
    transactionKind,

    amount: Number(item.nominal ?? 0),

    transactionDate: item.tanggal_pembayaran ?? "",
    period: item.periode ?? "",
    paymentMethod: item.metode_pembayaran ?? "",

    status: item.status ?? "menunggu",

    recordedBy: item.dicatat_oleh ?? null,
    notes: item.catatan ?? "",
  };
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
    case "menunggu":
    case "menunggu_verifikasi":
    case "pending":
      return "Belum Diverifikasi";

    case "diterima":
      return "Diterima";

    case "terverifikasi":
      return "Terverifikasi";

    case "ditolak":
      return "Ditolak";

    default:
      return formatLabel(status);
  }
}

/**
 * Warna status transaksi.
 */
function getStatusClass(status: string) {
  switch (status?.toLowerCase()) {
    case "diterima":
    case "terverifikasi":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "ditolak":
      return "bg-rose-50 text-rose-700 border-rose-200";

    case "menunggu":
    case "menunggu_verifikasi":
    case "pending":
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

export function SimpananMutationTable({
  transactions,
  savingsTypes,
  loading = false,
  canVerify = false,
  onApprove,
  onReject,
  onRefresh,
}: SimpananMutationTableProps) {
  /**
   * Mapping data API ke format tabel.
   */
  const rows = transactions.map(mapSavingsMutation);

  /**
   * Filter jenis simpanan.
   *
   * Label disesuaikan dengan tampilan temanmu.
   */
  const filters: BaseTableFilter[] = [
    {
      value: "ALL",
      label: "Semua",
      count: rows.length,
      all: true,
    },

    ...savingsTypes.map((type) => ({
      value: type.id,
      label:
        type.code === "POKOK"
          ? "Pokok"
          : type.code === "WAJIB"
            ? "Wajib"
            : type.code === "SUKARELA"
              ? "Sukarela"
              : type.name,
      count: rows.filter(
        (transaction) =>
          transaction.typeId === type.id ||
          transaction.typeCode.toUpperCase() === type.code.toUpperCase(),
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
        <span className="font-mono text-xs text-[#09A46E] font-semibold whitespace-nowrap">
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
      header: "Status Verifikasi",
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
        <span
          className={`font-bold tabular-nums whitespace-nowrap ${
            transaction.transactionKind === "tarik" ? "text-rose-700" : "text-[#09A46E]"
          }`}
        >
          {transaction.transactionKind === "tarik" ? "-" : "+"}Rp
          {formatCurrency(transaction.amount)}
        </span>
      ),
    },

    ...(canVerify
      ? ([
          {
            key: "actions",
            header: "Aksi",
            align: "center",
            render: (transaction: SavingsMutationRow) => {
              const st = transaction.status?.toLowerCase();
              const isPending =
                st === "menunggu" || st === "menunggu_verifikasi" || st === "pending";
              if (!isPending) {
                return <span className="text-xs text-[#7A857F]">-</span>;
              }
              return (
                <div
                  className="flex items-center justify-center gap-1.5 whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  {onApprove && (
                    <button
                      type="button"
                      onClick={() => onApprove(transaction)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#09A46E] hover:bg-[#078559] text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Terima
                    </button>
                  )}
                  {onReject && (
                    <button
                      type="button"
                      onClick={() => onReject(transaction)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#DCE3DE] bg-white hover:bg-rose-50 text-rose-700 hover:border-rose-200 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Tolak
                    </button>
                  )}
                </div>
              );
            },
          },
        ] as BaseTableColumn<SavingsMutationRow>[])
      : []),
  ];

  return (
    <BaseTable<SavingsMutationRow>
      title="Buku Mutasi Simpanan Anda"
      description="Catatan mutasi setor simpanan pokok, simpanan wajib, dan simpanan sukarela."
      data={rows}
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
          getStatusLabel(transaction.status),
          transaction.notes,
          String(transaction.recordedBy ?? ""),
        ].join(" ")
      }
      searchPlaceholder="Cari no. bukti / catatan..."

      /**
       * Filter jenis simpanan.
       */
      filters={filters}
      getFilterValue={(transaction) =>
        transaction.typeId
      }

      /**
       * Layout search dan filter sejajar dengan judul.
       */
      toolbarLayout="inline"
      showFilterCount={false}
      showTotalCount={false}

      /**
       * Tampilan ketika kosong atau loading.
       */
      loading={loading}
      loadingLabel="Memuat mutasi simpanan..."
      onRefresh={onRefresh}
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
