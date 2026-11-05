import { Badge } from "@/components/ui/Badge";
import {
  getAnnualDepreciationEstimate,
  getAssetDepreciationRows,
  type InventoryAsset,
  type InventoryDepreciation,
} from "@/services/ops/assetOps";
import { fmtDate, rp } from "@/utils/format";

interface Props {
  asset: InventoryAsset | null;
  depreciations: InventoryDepreciation[];
  canManage: boolean;
  loadingAction: boolean;
  onClose: () => void;
  onPost: (id: string) => void;
  onCancel: (id: string) => void;
}

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    draft: "Draft",
    posted: "Diposting",
    cancelled: "Dibatalkan",
    dibatalkan: "Dibatalkan",
  };

  return labels[status] ?? status ?? "-";
}

export default function AssetDetailModal({
  asset,
  depreciations,
  canManage,
  loadingAction,
  onClose,
  onPost,
  onCancel,
}: Props) {
  if (!asset) return null;

  const history = getAssetDepreciationRows(asset, depreciations);
  const currentYear = new Date().getFullYear();
  const annualEstimate = getAnnualDepreciationEstimate(
    asset,
    depreciations,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b px-6 py-4">
          <div>
            <div className="font-mono text-xs font-semibold text-[#0B6B4F]">
              {asset.code}
            </div>
            <h2 className="text-lg font-bold text-[#17211C]">
              {asset.name}
            </h2>
            <p className="text-xs text-gray-500">
              Detail aset dan histori penyusutan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Nilai Perolehan</p>
              <p className="mt-1 font-bold">{rp(asset.acquisitionCost)}</p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Umur Manfaat</p>
              <p className="mt-1 font-bold">
                {asset.usefulLifeYears} Tahun
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">
                Estimasi Susut per Tahun
              </p>
              <p className="mt-1 font-bold">
                {rp(annualEstimate)}
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <p className="text-xs text-gray-500">Status</p>
              <div className="mt-2">
                <Badge
                  variant={
                    asset.status === "aktif" || asset.status === "active"
                      ? "success"
                      : "neutral"
                  }
                  size="sm"
                >
                  {asset.status}
                </Badge>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold text-[#17211C]">
              Informasi Aset
            </h3>

            <div className="grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Tanggal Perolehan</p>
                <p className="mt-1 font-medium">
                  {fmtDate(asset.purchaseDate)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Jumlah Unit</p>
                <p className="mt-1 font-medium">{asset.quantity} Unit</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Harga Satuan</p>
                <p className="mt-1 font-medium">{rp(asset.unitPrice)}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Akumulasi Penyusutan Awal
                </p>
                <p className="mt-1 font-medium">
                  {rp(asset.openingAccumulatedDepreciation)}
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[#17211C]">
                  Histori Penyusutan
                </h3>
                <p className="text-xs text-gray-500">
                  Riwayat berdasarkan tahun buku.
                </p>
              </div>
              <span className="text-xs text-gray-500">
                {history.length} data
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[650px] text-sm">
                <thead className="bg-gray-50 text-left text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Tahun Buku</th>
                    <th className="px-4 py-3 text-right">
                      Beban Penyusutan
                    </th>
                    <th className="px-4 py-3 text-right">
                      Akumulasi Akhir
                    </th>
                    <th className="px-4 py-3 text-right">
                      Nilai Buku Akhir
                    </th>
                    <th className="px-4 py-3">Status</th>
                    {canManage && <th className="px-4 py-3">Aksi</th>}
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {history.map((item) => {
                    const isCurrentYear = item.year === currentYear;
                    const isDraft = item.status === "draft";

                    return (
                      <tr
                        key={item.id || `${item.year}-${item.expense}`}
                        className={
                          isCurrentYear ? "bg-green-50" : "bg-white"
                        }
                      >
                        <td className="px-4 py-3 font-semibold">
                          {item.year}
                          {isCurrentYear && (
                            <span className="ml-2 text-xs text-green-700">
                              Tahun ini
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(item.expense)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(item.accumulatedEnd)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {item.bookEnd === null ? "-" : rp(item.bookEnd)}
                        </td>
                        <td className="px-4 py-3">
                          {item.status ? formatStatus(item.status) : "-"}
                        </td>

                        {canManage && (
                          <td className="px-4 py-3">
                            {isDraft && item.id && (
                              <div className="flex gap-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={loadingAction}
                                  onClick={() => onPost(item.id)}
                                  className="font-semibold text-[#0B6B4F] hover:underline disabled:opacity-50"
                                >
                                  Posting
                                </button>
                                <button
                                  type="button"
                                  disabled={loadingAction}
                                  onClick={() => onCancel(item.id)}
                                  className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                                >
                                  Batalkan
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {history.length === 0 && (
                    <tr>
                      <td
                        colSpan={canManage ? 6 : 5}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        Belum ada histori penyusutan untuk aset ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}