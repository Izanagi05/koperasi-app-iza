import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import {
  getAssetBookValue,
  type InventoryAsset,
  type InventoryDepreciation,
} from "@/services/ops/assetOps";

interface Props {
  assets: InventoryAsset[];
  depreciations: InventoryDepreciation[];
  loading: boolean;
  canEdit: boolean;
  onDetail: (asset: InventoryAsset) => void;
  onEdit: (asset: InventoryAsset) => void;
  onStatus: (asset: InventoryAsset) => void;
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    aktif: "Aktif",
    active: "Aktif",
    rusak: "Rusak",
    dijual: "Dijual",
    dihapuskan: "Dihapuskan",
  };

  return labels[status] ?? status;
}

function statusVariant(status: string) {
  if (status === "aktif" || status === "active") return "success";
  if (status === "rusak") return "danger";
  if (status === "dijual") return "warning";
  return "neutral";
}

export default function AssetTable({
  assets,
  depreciations,
  loading,
  canEdit,
  onDetail,
  onEdit,
  onStatus,
}: Props) {
  const [statusFilter, setStatusFilter] = useState("semua");

  const filteredAssets =
    statusFilter === "semua"
      ? assets
      : assets.filter((asset) => asset.status === statusFilter);

  const columns: Column<InventoryAsset>[] = [
    {
      key: "asset",
      header: "Kode & Nama Aset",
      render: (asset) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#0B6B4F]">
            {asset.code}
          </div>
          <div className="font-semibold text-[#17211C]">
            {asset.name}
          </div>
        </div>
      ),
    },
    {
      key: "purchase",
      header: "Tanggal Beli & Qty",
      render: (asset) => (
        <div>
          <div>{fmtDate(asset.purchaseDate)}</div>
          <div className="text-xs text-[#7A857F]">
            {asset.quantity} Unit
          </div>
        </div>
      ),
    },
    {
      key: "acquisition",
      header: "Nilai Perolehan",
      align: "right",
      render: (asset) => (
        <span className="tabular-nums">
          {rp(asset.acquisitionCost)}
        </span>
      ),
    },
    {
      key: "life",
      header: "Umur Manfaat",
      align: "center",
      render: (asset) => `${asset.usefulLifeYears} Tahun`,
    },
    {
      key: "book",
      header: "Nilai Buku",
      align: "right",
      render: (asset) => (
        <span className="font-semibold tabular-nums">
          {rp(getAssetBookValue(asset, depreciations))}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (asset) => (
        <Badge
          variant={statusVariant(asset.status) as "success" | "neutral"}
          size="sm"
        >
          {statusLabel(asset.status)}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (asset) => (
        <div className="flex justify-end gap-3 whitespace-nowrap">
          <button
            type="button"
            className="font-semibold text-[#0B6B4F] hover:underline"
            onClick={() => onDetail(asset)}
          >
            Detail
          </button>

          {canEdit && (
            <>
              <button
                type="button"
                className="font-semibold text-blue-600 hover:underline"
                onClick={() => onEdit(asset)}
              >
                Edit
              </button>

              <button
                type="button"
                className="font-semibold text-amber-600 hover:underline"
                onClick={() => onStatus(asset)}
              >
                Status
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-[#17211C]">Daftar Aset</h3>
          <p className="text-xs text-[#7A857F]">
            {filteredAssets.length} aset ditampilkan
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none"
        >
          <option value="semua">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="rusak">Rusak</option>
          <option value="dijual">Dijual</option>
          <option value="dihapuskan">Dihapuskan</option>
        </select>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-gray-500">
          Memuat data inventaris...
        </div>
      ) : (
        <DataTable
          rows={filteredAssets}
          columns={columns}
          rowKey={(asset) => asset.id}
          searchText={(asset) => `${asset.code} ${asset.name}`}
        />
      )}
    </div>
  );
}