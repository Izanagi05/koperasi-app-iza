import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  type InventoryAsset,
} from "@/services/ops/assetOps";
import { rp } from "@/utils/format";

export interface AssetFormValues {
  code: string;
  name: string;
  purchaseDate: string;
  quantity: number;
  unitPrice: number;
  usefulLifeYears: number;
  openingAccumulatedDepreciation: number;
  status: string;
}

interface Props {
  isOpen: boolean;
  asset: InventoryAsset | null;
  nextCode: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: AssetFormValues) => Promise<void>;
}

const emptyValues = (code: string): AssetFormValues => ({
  code,
  name: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  quantity: 1,
  unitPrice: 0,
  usefulLifeYears: 4,
  openingAccumulatedDepreciation: 0,
  status: "aktif",
});

export default function AssetFormModal({
  isOpen,
  asset,
  nextCode,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const [form, setForm] = useState<AssetFormValues>(emptyValues(nextCode));

  useEffect(() => {
    if (!isOpen) return;

    if (asset) {
      setForm({
        code: asset.code,
        name: asset.name,
        purchaseDate: asset.purchaseDate.slice(0, 10),
        quantity: asset.quantity,
        unitPrice: asset.unitPrice,
        usefulLifeYears: asset.usefulLifeYears,
        openingAccumulatedDepreciation:
          asset.openingAccumulatedDepreciation,
        status: asset.status,
      });
    } else {
      setForm(emptyValues(nextCode));
    }
  }, [isOpen, asset, nextCode]);

  if (!isOpen) return null;

  const acquisitionCost = form.quantity * form.unitPrice;

  const setField = <K extends keyof AssetFormValues>(
    key: K,
    value: AssetFormValues[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#17211C]">
              {asset ? "Edit Aset" : "Tambah Aset Baru"}
            </h2>
            <p className="text-xs text-gray-500">
              Lengkapi informasi inventaris kantor.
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

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Kode Aset</span>
              <input
                required
                value={form.code}
                onChange={(event) => setField("code", event.target.value)}
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Nama Aset</span>
              <input
                required
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                placeholder="Contoh: Motor Operasional"
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Tanggal Perolehan</span>
              <input
                required
                type="date"
                value={form.purchaseDate}
                onChange={(event) =>
                  setField("purchaseDate", event.target.value)
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Status</span>
              <select
                value={form.status}
                onChange={(event) => setField("status", event.target.value)}
                className="w-full rounded-lg border bg-white px-3 py-2 outline-none focus:border-[#0B6B4F]"
              >
                <option value="aktif">Aktif</option>
                <option value="rusak">Rusak</option>
                <option value="dijual">Dijual</option>
                <option value="dihapuskan">Dihapuskan</option>
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Jumlah Unit</span>
              <input
                required
                min="1"
                type="number"
                value={form.quantity}
                onChange={(event) =>
                  setField("quantity", Number(event.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Harga Satuan</span>
              <input
                required
                min="1"
                type="number"
                value={form.unitPrice}
                onChange={(event) =>
                  setField("unitPrice", Number(event.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">Umur Manfaat (Tahun)</span>
              <input
                required
                min="1"
                type="number"
                value={form.usefulLifeYears}
                onChange={(event) =>
                  setField("usefulLifeYears", Number(event.target.value))
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium">
                Akumulasi Penyusutan Awal
              </span>
              <input
                min="0"
                type="number"
                value={form.openingAccumulatedDepreciation}
                onChange={(event) =>
                  setField(
                    "openingAccumulatedDepreciation",
                    Number(event.target.value),
                  )
                }
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-[#0B6B4F]"
              />
            </label>
          </div>

          <div className="rounded-lg bg-[#F4F8F5] p-4">
            <div className="text-xs text-gray-500">
              Nilai Perolehan Otomatis
            </div>
            <div className="mt-1 text-xl font-bold text-[#0B6B4F]">
              {rp(acquisitionCost)}
            </div>
            <div className="mt-1 text-xs text-gray-500">
              {form.quantity} unit × {rp(form.unitPrice)}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Aset"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}