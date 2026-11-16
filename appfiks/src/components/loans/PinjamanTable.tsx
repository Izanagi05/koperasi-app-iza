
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

export interface PinjamanPeriodRow {
  id_periode_pinjaman: number;
  id_pinjaman: number;
  nomor_periode: number;
  tanggal_mulai: string;
  tanggal_selesai: string;
  saldo_awal: string | number;
  biaya_administrasi: string | number;
  status_biaya: string;
  saldo_akhir: string | number | null;
  status: string;
  angsuran?: PinjamanInstallmentRow[];
}

export interface PinjamanInstallmentRow {
  id_angsuran: number | string;
  id_angsuran_pinjaman?: number | string;
  nomor_angsuran?: number;
  bulan_ke?: number;
  tanggal_jatuh_tempo?: string;
  jumlah_pokok?: string | number;
  jumlah_jasa?: string | number;
  jumlah_biaya_administrasi?: string | number;
  nominal_angsuran?: string | number;
  nominal?: string | number;
  total_tagihan?: string | number;
  jumlah_dibayar?: string | number;
  sisa_tagihan?: string | number;
  status: string;
  pembayaran?: any;
}

export interface PinjamanPaymentAllocation {
  id_detail_pembayaran?: number;
  jenis_komponen?: string;
  nominal?: string | number;
  catatan?: string | null;
}

export interface PinjamanPaymentRow {
  id_pembayaran_pinjaman: number | string;
  id_pinjaman?: number;
  id_angsuran?: number | null;
  nominal?: string | number;
  tanggal_pembayaran?: string;
  metode_pembayaran?: string;
  nomor_kwitansi?: string;
  status?: string;
  dicatat_oleh?: number;
  diverifikasi_oleh?: number | null;
  diverifikasi_pada?: string | null;
  detail_pembayaran?: PinjamanPaymentAllocation[];
}

export interface PinjamanAnggotaRow {
  id_anggota: number;
  nomor_anggota: string;
  nama_lengkap: string;
  status_keanggotaan: string;
}

export interface PinjamanTableRow {
  id_pinjaman: number | string;
  id_anggota: number;
  id_jenis_pinjaman: number;

  id_penyetuju_satu?: number | null;
  id_penyetuju_dua?: number | null;

  nomor_pengajuan: string;
  skema_pembayaran: "tetap" | "bebas" | string;

  jumlah_pokok_pengajuan: string | number;
  jumlah_pokok_disetujui: string | number | null;

  tenor_bulan_diajukan: number;
  tenor_bulan_disetujui: number | null;

  tujuan?: string | null;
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

  created_at?: string;
  updated_at?: string;

  anggota?: PinjamanAnggotaRow;

  jenis_pinjaman?: {
    id_jenis_pinjaman: number;
    nama: string;
    minimal_pinjaman?: string | number;
    maksimal_pinjaman?: string | number;
    biaya_administrasi?: string | number;
    periode_biaya_bulan?: number;
  };

  periode?: PinjamanPeriodRow[];
  pembayaran?: PinjamanPaymentRow[];

  is_kapitalisasi_sp?: boolean;
}

interface PinjamanTableProps {
  data: PinjamanTableRow[];
  loading?: boolean;
  onRefresh?: () => void | Promise<void>;

  canReview: boolean;
  canApprove: boolean;
  canReject: boolean;
  canCancel: boolean;
  canDisburse: boolean;
  canExtend: boolean;

  onReview: (pinjaman: PinjamanTableRow) => void;
  onApprove: (pinjaman: PinjamanTableRow) => void;
  onReject: (pinjaman: PinjamanTableRow) => void;
  onCancel: (pinjaman: PinjamanTableRow) => void;
  onDisburse: (pinjaman: PinjamanTableRow) => void;
  onExtend: (pinjaman: PinjamanTableRow) => void;
  onDetail: (pinjaman: PinjamanTableRow) => void;
}

function normalizeStatus(status: string) {
  return (status ?? "").trim().toLowerCase();
}

function getPinjamanGroup(status: string) {
  const value = normalizeStatus(status);

  if (["diajukan", "disetujui"].includes(value)) {
    return "pending";
  }

  if (["aktif", "macet"].includes(value)) {
    return "active";
  }

  if (["lunas", "ditolak", "dibatalkan"].includes(value)) {
    return "completed";
  }

  return "other";
}

function getStatusLabel(status: string) {
  switch (normalizeStatus(status)) {
    case "diajukan":
      return "Menunggu Persetujuan";

    case "disetujui":
      return "Disetujui, Menunggu Pencairan";

    case "ditolak":
      return "Ditolak";

    case "dibatalkan":
      return "Dibatalkan";

    case "aktif":
      return "Pinjaman Aktif";

    case "macet":
      return "Pinjaman Macet";

    case "lunas":
      return "Lunas";

    default:
      return status || "-";
  }
}

function getStatusVariant(
  status: string,
): "success" | "warning" | "neutral" | "info" {
  const value = normalizeStatus(status);

  if (["aktif", "lunas"].includes(value)) {
    return "success";
  }

  if (["macet", "diajukan"].includes(value)) {
    return "warning";
  }

  if (value === "disetujui") {
    return "info";
  }

  if (["ditolak", "dibatalkan"].includes(value)) {
    return "neutral";
  }

  return "info";
}

function formatCurrency(
  value: string | number | null | undefined,
) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatDate(value: string | null | undefined) {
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
function getApprovalProgress(loan: PinjamanTableRow) {
  const total =
    Number(Boolean(loan.id_penyetuju_satu)) +
    Number(Boolean(loan.id_penyetuju_dua));

  return `${total}/2 Disetujui`;
}

export function PinjamanTable({
  data,
  loading = false,
  onRefresh,
  canReview,
  canApprove,
  canReject,
  canCancel,
  canDisburse,
  canExtend,
  onReview,
  onApprove,
  onReject,
  onCancel,
  onDisburse,
  onExtend,
  onDetail,
}: PinjamanTableProps) {
  const pendingCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "pending",
  ).length;

  const activeCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "active",
  ).length;

  const completedCount = data.filter(
    (item) => getPinjamanGroup(item.status) === "completed",
  ).length;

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

  const columns: BaseTableColumn<PinjamanTableRow>[] = [
    {
      key: "nomor_pengajuan",
      header: "No. Pengajuan",
      render: (loan) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#09A46E] whitespace-nowrap">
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
            {loan.anggota?.nama_lengkap ??
              `Anggota #${loan.id_anggota}`}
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

          <div className="text-[11px] text-[#7A857F] capitalize">
            Skema {loan.skema_pembayaran}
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
      key: "persetujuan",
      header: "Persetujuan",
      render: (loan) => (
        <span
          className={`text-xs font-semibold whitespace-nowrap ${
            loan.id_penyetuju_dua
              ? "text-emerald-700"
              : loan.id_penyetuju_satu
                ? "text-amber-700"
                : "text-[#7A857F]"
          }`}
        >
          {getApprovalProgress(loan)}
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
        <Badge
          variant={getStatusVariant(loan.status)}
          size="sm"
        >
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
          label: "Persetujuan 1",
          variant: "secondary",
          icon: <IconSearch size={12} />,
          hidden: (loan) =>
            !canReview ||
            normalizeStatus(loan.status) !== "diajukan" ||
            Boolean(loan.id_penyetuju_satu),
          onClick: onReview,
        },
        {
          label: "Persetujuan 2",
          variant: "primary",
          icon: <IconCheck size={12} />,
          hidden: (loan) =>
            !canApprove ||
            normalizeStatus(loan.status) !== "diajukan" ||
            // !loan.id_penyetuju_satu ||
            Boolean(loan.id_penyetuju_dua),
          onClick: onApprove,
        },
        {
          label: "Tolak",
          variant: "secondary",
          hidden: (loan) =>
            !canReject ||
            normalizeStatus(loan.status) !== "diajukan",
          onClick: onReject,
        },
        {
          label: "Batalkan",
          variant: "secondary",
          hidden: (loan) =>
            !canCancel ||
            !["diajukan", "disetujui"].includes(
              normalizeStatus(loan.status),
            ),
          onClick: onCancel,
        },
        {
          label: "Cairkan Dana",
          variant: "success",
          icon: <IconDollar size={12} />,
          hidden: (loan) =>
            !canDisburse ||
            normalizeStatus(loan.status) !== "disetujui",
          onClick: onDisburse,
        },
        {
          label: "Perpanjang",
          variant: "warning",
          hidden: (loan) =>
            !canExtend ||
            !["aktif", "macet"].includes(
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
      onRefresh={onRefresh}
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
