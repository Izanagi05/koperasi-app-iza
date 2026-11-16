import { Badge } from "@/components/ui/Badge";

import {
  BaseTable,
  type BaseTableColumn,
  type BaseTableFilter,
} from "@/components/ui/BaseTable";

import type { JenisPinjaman } from "@/services/api/pinjamanApi";

interface JenisPinjamanTableProps {
  data: JenisPinjaman[];
  loading?: boolean;
  canEdit: boolean;
  onEdit: (item: JenisPinjaman) => void;
  onDelete: (item: JenisPinjaman) => void;
}

function normalizeStatus(status: string) {
  return (status ?? "").trim().toLowerCase();
}

function formatCurrency(value: string | number) {
  return Number(value || 0).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });
}

function getStatusVariant(
  status: string,
): "success" | "neutral" {
  return normalizeStatus(status) === "aktif"
    ? "success"
    : "neutral";
}

function getStatusLabel(status: string) {
  const value = normalizeStatus(status);

  if (value === "aktif") return "Aktif";
  if (value === "nonaktif") return "Nonaktif";

  return status || "-";
}

export function JenisPinjamanTable({
  data,
  loading = false,
  canEdit,
  onEdit,
  onDelete,
}: JenisPinjamanTableProps) {
  const activeCount = data.filter(
    (item) => normalizeStatus(item.status) === "aktif",
  ).length;

  const inactiveCount = data.filter(
    (item) => normalizeStatus(item.status) === "nonaktif",
  ).length;

  const filters: BaseTableFilter[] = [
    {
      value: "ALL",
      label: "Semua",
      count: data.length,
      all: true,
    },
    {
      value: "aktif",
      label: "Aktif",
      count: activeCount,
    },
    {
      value: "nonaktif",
      label: "Nonaktif",
      count: inactiveCount,
    },
  ];

  const columns: BaseTableColumn<JenisPinjaman>[] = [
    {
      key: "nama",
      header: "Nama Jenis Pinjaman",
      render: (item) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {item.nama}
          </div>

          <div className="text-[11px] text-[#7A857F]">
            ID: {item.id_jenis_pinjaman}
          </div>
        </div>
      ),
    },
    {
      key: "minimal",
      header: "Minimal Pinjaman",
      render: (item) => (
        <span className="text-xs font-medium text-[#526158] whitespace-nowrap tabular-nums">
          Rp{formatCurrency(item.minimal_pinjaman)}
        </span>
      ),
    },
    {
      key: "maksimal",
      header: "Maksimal Pinjaman",
      render: (item) => (
        <span className="text-xs font-semibold text-[#17211C] whitespace-nowrap tabular-nums">
          Rp{formatCurrency(item.maksimal_pinjaman)}
        </span>
      ),
    },
    {
      key: "administrasi",
      header: "Biaya Administrasi",
      render: (item) => (
        <div>
          <div className="text-xs font-semibold text-[#17211C] whitespace-nowrap tabular-nums">
            Rp{formatCurrency(item.biaya_administrasi)}
          </div>

          <div className="text-[11px] text-[#7A857F]">
            Per {item.periode_biaya_bulan} bulan
          </div>
        </div>
      ),
    },
    {
      key: "tenor",
      header: "Tenor & Jasa",
      render: (item) => (
        <div>
          <div className="text-xs font-semibold text-[#17211C] whitespace-nowrap tabular-nums">
            {item.minimal_tenor ?? 1}–{item.maksimal_tenor ?? 12} Bulan
          </div>
          <div className="text-[11px] text-[#09A46E] font-medium">
            Jasa: {Number(item.persentase_jasa ?? 0).toFixed(2)}% / bln
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => (
        <Badge
          variant={getStatusVariant(item.status)}
          size="sm"
        >
          {getStatusLabel(item.status)}
        </Badge>
      ),
    },
  ];

  return (
    <BaseTable<JenisPinjaman>
      title="Daftar Jenis Pinjaman"
      description="Data master jenis pinjaman dan ketentuan pembiayaannya."
      data={data}
      columns={columns}
      rowKey={(item) => item.id_jenis_pinjaman}
      searchableText={(item) =>
        [
          item.id_jenis_pinjaman,
          item.nama,
          item.minimal_pinjaman,
          item.maksimal_pinjaman,
          item.biaya_administrasi,
          item.status,
        ].join(" ")
      }
      searchPlaceholder="Cari nama jenis pinjaman..."
      filters={filters}
      getFilterValue={(item) =>
        normalizeStatus(item.status)
      }
      defaultFilterValue="ALL"
      actions={
        canEdit
          ? [
              {
                label: "Ubah",
                variant: "secondary",
                onClick: onEdit,
              },
              {
                label: "Hapus",
                variant: "danger",
                onClick: onDelete,
              },
            ]
          : undefined
      }
      actionHeader="Tindakan"
      loading={loading}
      loadingLabel="Memuat data jenis pinjaman..."
      emptyTitle="Tidak Ada Jenis Pinjaman"
      emptyDescription="Belum ada data jenis pinjaman yang tersedia."
      pageSizeOptions={[10, 25, 50]}
      defaultPageSize={10}
    />
  );
}