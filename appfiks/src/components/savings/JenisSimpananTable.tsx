import { Badge } from "@/components/ui/Badge";

import {
  BaseTable,
  type BaseTableColumn,
  type BaseTableFilter,
} from "@/components/ui/BaseTable";

import type { JenisSimpanan } from "@/services/api/simpananApi";

interface JenisSimpananTableProps {
  data: JenisSimpanan[];
  loading?: boolean;
  canEdit: boolean;
  onEdit: (item: JenisSimpanan) => void;
  onDelete: (item: JenisSimpanan) => void;
  onRefresh?: () => void | Promise<void>;
}

function formatCurrency(
  value: string | number | null,
) {
  if (value === null || value === "") {
    return "-";
  }

  return Number(value).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });
}

export function JenisSimpananTable({
  data,
  loading = false,
  canEdit,
  onEdit,
  onDelete,
  onRefresh,
}: JenisSimpananTableProps) {
  const activeCount = data.filter(
    (item) => item.status_aktif,
  ).length;

  const inactiveCount = data.filter(
    (item) => !item.status_aktif,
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

  const columns: BaseTableColumn<JenisSimpanan>[] = [
    {
      key: "kode",
      header: "Kode",
      render: (item) => (
        <span className="font-mono font-semibold text-[#09A46E] whitespace-nowrap">
          {item.kode}
        </span>
      ),
    },
    {
      key: "nama",
      header: "Jenis Simpanan",
      render: (item) => (
        <div>
          <div className="font-semibold text-[#17211C] whitespace-nowrap">
            {item.nama}
          </div>

          {item.deskripsi && (
            <p className="text-[11px] text-[#7A857F] mt-1 max-w-xs">
              {item.deskripsi}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "nominal",
      header: "Nominal Standar",
      render: (item) => (
        <span className="text-xs font-semibold text-[#17211C] whitespace-nowrap tabular-nums">
          {item.nominal_standar !== null
            ? `Rp${formatCurrency(item.nominal_standar)}`
            : "Fleksibel"}
        </span>
      ),
    },
    {
      key: "minimal_setoran",
      header: "Min. Setoran",
      render: (item) => (
        <span className="text-xs font-medium text-[#17211C] whitespace-nowrap tabular-nums">
          {item.minimal_setoran !== null && item.minimal_setoran !== undefined
            ? `Rp${formatCurrency(item.minimal_setoran)}`
            : "Rp1.000"}
        </span>
      ),
    },
    {
      key: "wajib",
      header: "Ketentuan",
      render: (item) => (
        <div className="flex flex-col gap-1 items-start">
          <Badge
            variant={item.wajib_dibayar ? "info" : "neutral"}
            size="sm"
          >
            {item.wajib_dibayar ? "Wajib" : "Sukarela"}
          </Badge>
          <Badge
            variant={item.bisa_ditarik ? "success" : "neutral"}
            size="sm"
          >
            {item.bisa_ditarik ? "Boleh Ditarik" : "Terkunci"}
          </Badge>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => (
        <Badge
          variant={item.status_aktif ? "success" : "neutral"}
          size="sm"
        >
          {item.status_aktif ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
  ];

  return (
    <BaseTable<JenisSimpanan>
      title="Daftar Jenis Simpanan"
      description="Data master jenis simpanan dan ketentuan pembayaran anggota."
      data={data}
      columns={columns}
      rowKey={(item) => item.id_jenis_simpanan}
      searchableText={(item) =>
        [
          item.kode,
          item.nama,
          item.deskripsi,
          item.nominal_standar,
          item.wajib_dibayar ? "wajib wajib dibayar" : "sukarela",
          item.status_aktif ? "aktif" : "nonaktif",
        ].join(" ")
      }
      searchPlaceholder="Cari kode / nama jenis simpanan..."
      filters={filters}
      getFilterValue={(item) =>
        item.status_aktif ? "aktif" : "nonaktif"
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
      onRefresh={onRefresh}
      loading={loading}
      loadingLabel="Memuat data jenis simpanan..."
      emptyTitle="Tidak Ada Jenis Simpanan"
      emptyDescription="Belum ada data jenis simpanan yang tersedia."
      pageSizeOptions={[10, 25, 50]}
      defaultPageSize={10}
    />
  );
}