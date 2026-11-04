import { Badge } from "@/components/ui/Badge";
import {
  IconPinjaman,
  IconSearch,
  IconCheck,
  IconDollar,
} from "@/components/ui/Icons";

import {
  BaseTable,
  type BaseTableColumn,
  type BaseTableFilter,
} from "@/components/ui/BaseTable";

/**
 * Struktur data periode pinjaman.
 */
export interface PinjamanPeriodRow {
  id_periode_pinjaman: number;
  id_pinjaman: number;
  nomor_periode: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  saldo_awal: string | number;
  biaya_administrasi: string | number;
  status_biaya: string;
  saldo_akhir: string | number;
  status: string;
  angsuran?: PinjamanInstallmentRow[];
}

/**
 * Struktur angsuran.
 */
export interface PinjamanInstallmentRow {
  id_angsuran_pinjaman: number | string;
  nomor_angsuran?: number;
  bulan_ke?: number;
  tanggal_jatuh_tempo?: string;
  nominal_angsuran?: string | number;
  jumlah_pokok?: string | number;
  nominal?: string | number;
  status: string;
  pembayaran?: PinjamanPaymentRow[];
}

/**
 * Struktur detail alokasi pembayaran.
 */
export interface PinjamanPaymentAllocation {
  id_detail_pembayaran_pinjaman?: number;
  jenis_alokasi?: string;
  nominal?: string | number;
  keterangan?: string;
}

/**
 * Struktur pembayaran.
 */
export interface PinjamanPaymentRow {
  id_pembayaran_pinjaman: number | string;
  tanggal_pembayaran?: string;
  nominal_diterima?: string | number;
  metode_pembayaran?: string;
  status?: string;
  dicatat_oleh?: number | null;
  detail_pembayaran?: PinjamanPaymentAllocation[];
}

/**
 * Struktur pinjaman berdasarkan JSON backend.
 */
export interface PinjamanTableRow {
  id_pinjaman: number | string;
  id_anggota: number;
  id_jenis_pinjaman: number;

  id_penyetuju_satu?: number | null;
  id_penyetuju_dua?: number | null;

  nomor_pengajuan: string;
  skema_pembayaran: string;

  jumlah_pokok_pengajuan: string | number;
  jumlah_pokok_disetujui: string | number | null;

  tenor_bulan_diajukan: number;
  tenor_bulan_disetujui: number | null;

  tujuan: string;
  status: string;

  total_kewajiban: string | number;
  sisa_pinjaman: string | number;

  diubah_oleh: number | null;

  tanggal_pengajuan: string;
  diajukan_pada: string | null;
  disetujui_pada: string | null;
  dicairkan_pada: string | null;
  dilunasi_pada: string | null;

  waktu_penyetujuan_satu?: string | null;
  waktu_penyetujuan_dua?: string | null;

  anggota?: {
    id_anggota: number;
    nomor_anggota: string;
    nama_lengkap: string;
    status_keanggotaan: string;
  };

  jenis_pinjaman?: {
    id_jenis_pinjaman: number;
    nama: string;
  };

  periode?: PinjamanPeriodRow[];
  pembayaran?: PinjamanPaymentRow[];

  /**
   * Opsional jika backend menyediakan penanda kapitalisasi SP.
   */
  is_kapitalisasi_sp?: boolean;
}

/**
 * Props tabel.
 */
interface PinjamanTableProps {
  data: PinjamanTableRow[];
  loading?: boolean;

  canReview: boolean;
  canApprove: boolean;
  canDisburse: boolean;
  canExtend: boolean;

  onReview: (pinjaman: PinjamanTableRow) => void;
  onApprove: (pinjaman: PinjamanTableRow) => void;
  onDisburse: (pinjaman: PinjamanTableRow) => void;
  onExtend: (pinjaman: PinjamanTableRow) => void;
  onDetail: (pinjaman: PinjamanTableRow) => void;
}

/**
 * Normalisasi status backend.
 */
function normalizeStatus(status: string) {
  return (status ?? "").trim().toLowerCase();
}

function getPinjamanGroup(status: string) {
  const value = normalizeStatus(status);

  if (
    ["diajukan", "diproses", "disetujui", "submitted", "under_review", "approved"].includes(value)
  ) {
    return "pending";
  }

  if (
    ["dicairkan", "aktif", "diperpanjang", "active", "extended"].includes(value)
  ) {
    return "active";
  }

  if (
    ["lunas", "ditolak", "paid_off", "rejected"].includes(value)
  ) {
    return "completed";
  }

  return "other";
}

function getStatusLabel(status: string) {
  switch (normalizeStatus(status)) {
    case "diajukan":
    case "submitted":
      return "Menunggu Review";

    case "diproses":
    case "under_review":
      return "Sedang Ditinjau";

    case "disetujui":
    case "approved":
      return "Disetujui, Siap Cair";

    case "dicairkan":
    case "aktif":
    case "active":
      return "Pinjaman Aktif";

    case "diperpanjang":
    case "extended":
      return "Periode Diperpanjang";

    case "lunas":
    case "paid_off":
      return "Lunas";

    case "ditolak":
    case "rejected":
      return "Ditolak";

    default:
      return status || "-";
  }
}

function getStatusVariant(
  status: string,
): "success" | "warning" | "neutral" | "info" {
  const value = normalizeStatus(status);

  if (["aktif", "active", "dicairkan"].includes(value)) {
    return "success";
  }

  if (["diperpanjang", "extended", "diproses", "under_review"].includes(value)) {
    return "warning";
  }

  if (["lunas", "paid_off", "ditolak", "rejected"].includes(value)) {
    return "neutral";
  }

  return "info";
}

function formatCurrency(value: string | number | null) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatDate(value: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Komponen tabel pinjaman.
 */
export function PinjamanTable({
  data,
  loading = false,
  canReview,
  canApprove,
  canDisburse,
  canExtend,
  onReview,
  onApprove,
  onDisburse,
  onExtend,
  onDetail,
}: PinjamanTableProps) {
  /**
   * Jumlah pinjaman setiap kelompok status.
   */
  const pendingCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "pending",
  ).length;

  const activeCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "active",
  ).length;

  const completedCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "completed",
  ).length;

  /**
   * Filter tabel.
   */
  const filters: BaseTableFilter[] = [
    {
      value: "ALL",
      label: "Semua Status",
      count: data.length,
      all: true,
    },
    {
      value: "pending",
      label: "Pengajuan Masuk",
      count: pendingCount,
    },
    {
      value: "active",
      label: "Pinjaman Aktif",
      count: activeCount,
    },
    {
      value: "completed",
      label: "Selesai",
      count: completedCount,
    },
  ];

  /**
   * Kolom pinjaman.
   */
  const columns: BaseTableColumn<PinjamanTableRow>[] = [
    {
      key: "nomor_pengajuan",
      header: "No. Pengajuan",
      render: (loan) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#0B6B4F] whitespace-nowrap">
            {loan.nomor_pengajuan}
          </div>

          <div className="text-[11px] text-[#7A857F] mt-1">
            {formatDate(loan.tanggal_pengajuan)}
          </div>
        </div>
      ),
    },
    {
      key: "anggota",
      header: "Nama Anggota",
      render: (loan) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {loan.anggota?.nama_lengkap ?? `Anggota #${loan.id_anggota}`}
          </div>

          <div className="text-[11px] text-[#7A857F]">
            {loan.anggota?.nomor_anggota ?? "-"}
          </div>
        </div>
      ),
    },
    {
      key: "jenis",
      header: "Jenis Pinjaman",
      render: (loan) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {loan.jenis_pinjaman?.nama ?? "-"}
          </div>

          <div className="text-[11px] text-[#7A857F]">
            {loan.skema_pembayaran}
          </div>
        </div>
      ),
    },
    {
      key: "pokok",
      header: "Pokok Pinjaman",
      render: (loan) => (
        <span className="font-semibold text-[#17211C] whitespace-nowrap tabular-nums">
          Rp
          {formatCurrency(
            loan.jumlah_pokok_disetujui ??
              loan.jumlah_pokok_pengajuan,
          )}
        </span>
      ),
    },
    {
      key: "tenor",
      header: "Tenor",
      render: (loan) => (
        <span className="text-xs text-[#526158] whitespace-nowrap">
          {loan.tenor_bulan_disetujui ??
            loan.tenor_bulan_diajukan}{" "}
          Bulan
          <span className="block text-[10px] text-[#7A857F]">
            {loan.periode?.length ?? 0} Periode
          </span>
        </span>
      ),
    },
    {
      key: "sisa",
      header: "Sisa Pinjaman",
      render: (loan) => (
        <span className="font-bold text-[#17211C] tabular-nums whitespace-nowrap">
          Rp{formatCurrency(loan.sisa_pinjaman)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status Pinjaman",
      render: (loan) => (
        <Badge variant={getStatusVariant(loan.status)} size="sm">
          {getStatusLabel(loan.status)}
        </Badge>
      ),
    },
  ];

  return (
    <BaseTable<PinjamanTableRow>
      title="Daftar Pinjaman"
      data={data}
      columns={columns}
      rowKey={(loan) => loan.id_pinjaman}

      defaultFilterValue="pending"

      searchableText={(loan) =>
        [
          loan.nomor_pengajuan,
          loan.anggota?.nama_lengkap,
          loan.anggota?.nomor_anggota,
          loan.jenis_pinjaman?.nama,
          loan.tujuan,
          loan.skema_pembayaran,
          loan.status,
        ].join(" ")
      }
      searchPlaceholder="Cari peminjam / nomor pengajuan..."

      filters={filters}
      getFilterValue={(loan) =>
        getPinjamanGroup(loan.status)
      }

      actions={[
        {
          label: "Review",
          variant: "secondary",
          icon: <IconSearch size={12} />,
          hidden: (loan) =>
            !canReview ||
            !["diajukan", "submitted"].includes(
              normalizeStatus(loan.status),
            ),
          onClick: onReview,
        },
        {
          label: "Setujui",
          variant: "primary",
          icon: <IconCheck size={12} />,
          hidden: (loan) =>
            !canApprove ||
            !["diproses", "under_review"].includes(
              normalizeStatus(loan.status),
            ),
          onClick: onApprove,
        },
        {
          label: "Cairkan Dana",
          variant: "success",
          icon: <IconDollar size={12} />,
          hidden: (loan) =>
            !canDisburse ||
            !["disetujui", "approved"].includes(
              normalizeStatus(loan.status),
            ),
          onClick: onDisburse,
        },
        {
          label: "Perpanjang (+3 Bln)",
          variant: "warning",
          hidden: (loan) =>
            !canExtend ||
            !["aktif", "dicairkan", "diperpanjang", "active", "extended"].includes(
              normalizeStatus(loan.status),
            ),
          onClick: onExtend,
        },
        {
          label: "Detail ↗",
          variant: "secondary",
          onClick: onDetail,
        },
      ]}
      actionHeader="Tindakan Pengurus"
      loading={loading}
      loadingLabel="Memuat data pinjaman..."
      emptyTitle="Tidak Ada Data Pinjaman"
      emptyDescription="Tidak ada pinjaman pada kategori ini."
      emptyIcon={<IconPinjaman size={28} />}
      pageSizeOptions={[10, 25, 50]}
      defaultPageSize={10}
    />
  );
}