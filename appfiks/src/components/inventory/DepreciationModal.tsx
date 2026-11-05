import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  estimatePeriodDepreciation,
  type AccountingPeriodOption,
  type InventoryAsset,
  type InventoryDepreciation,
} from "@/services/ops/assetOps";
import { rp } from "@/utils/format";

interface Props {
  isOpen: boolean;
  assets: InventoryAsset[];
  depreciations: InventoryDepreciation[];
  periods: AccountingPeriodOption[];
  saving: boolean;
  onClose: () => void;
  onExecute: (accountingPeriodId: string) => Promise<void>;
}

export default function DepreciationModal({
  isOpen,
  assets,
  depreciations,
  periods,
  saving,
  onClose,
  onExecute,
}: Props) {
  const openPeriods = useMemo(
    () => periods.filter((period) => period.status === "open"),
    [periods],
  );

  const [selectedPeriodId, setSelectedPeriodId] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const currentYear = new Date().getFullYear();
    const currentPeriod = openPeriods.find(
      (period) =>
        period.startDate.slice(0, 4) === String(currentYear) ||
        period.endDate.slice(0, 4) === String(currentYear),
    );

    setSelectedPeriodId(
      currentPeriod?.id ?? openPeriods[0]?.id ?? "",
    );
  }, [isOpen, openPeriods]);

  if (!isOpen) return null;

  const selectedPeriod = openPeriods.find(
    (period) => period.id === selectedPeriodId,
  );

  const activeAssets = assets.filter(
    (asset) => asset.status === "aktif" || asset.status === "active",
  );

  const preview = selectedPeriod
    ? activeAssets.map((asset) => ({
        asset,
        expense: estimatePeriodDepreciation(
          asset,
          depreciations,
          selectedPeriod,
        ),
      }))
    : [];

  const totalExpense = preview.reduce(
    (sum, item) => sum + item.expense,
    0,
  );

  const handleExecute = async () => {
    if (!selectedPeriodId || saving) return;
    await onExecute(selectedPeriodId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#17211C]">
              Proses Penyusutan Aset
            </h2>
            <p className="text-xs text-gray-500">
              Preview beban penyusutan sebelum dihitung oleh backend.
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

        <div className="space-y-5 p-6">
          <label className="block max-w-md space-y-1 text-sm">
            <span className="font-medium">Periode Akuntansi</span>
            <select
              value={selectedPeriodId}
              onChange={(event) => setSelectedPeriodId(event.target.value)}
              className="w-full rounded-lg border bg-white px-3 py-2 outline-none focus:border-[#0B6B4F]"
            >
              <option value="">Pilih periode buku</option>
              {openPeriods.map((period) => (
                <option key={period.id} value={period.id}>
                  {period.name} ({period.startDate.slice(0, 4)})
                </option>
              ))}
            </select>
          </label>

          {!selectedPeriod && (
            <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              Tidak ada periode akuntansi berstatus OPEN. Periode harus
              tersedia terlebih dahulu agar penyusutan dapat dihitung.
            </div>
          )}

          {selectedPeriod && (
            <>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[550px] text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Aset</th>
                      <th className="px-4 py-3 text-right">
                        Nilai Perolehan
                      </th>
                      <th className="px-4 py-3 text-right">
                        Estimasi Beban Susut
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {preview.map(({ asset, expense }) => (
                      <tr key={asset.id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{asset.name}</div>
                          <div className="font-mono text-xs text-gray-500">
                            {asset.code}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {rp(asset.acquisitionCost)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {rp(expense)}
                        </td>
                      </tr>
                    ))}

                    {preview.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-8 text-center text-gray-500"
                        >
                          Tidak ada aset aktif.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg bg-[#F0F7F2] p-4">
                <p className="text-sm text-gray-600">
                  Total Estimasi Beban Penyusutan
                </p>
                <p className="mt-1 text-xl font-bold text-[#0B6B4F]">
                  {rp(totalExpense)}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {selectedPeriod.name}
                </p>
              </div>

              <p className="text-xs text-gray-500">
                Angka preview merupakan estimasi. Nilai penyusutan final
                dihitung kembali oleh backend saat proses dijalankan.
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleExecute}
            disabled={!selectedPeriodId || saving || activeAssets.length === 0}
          >
            {saving ? "Memproses..." : "Hitung & Simpan Draf"}
          </Button>
        </div>
      </div>
    </div>
  );
}