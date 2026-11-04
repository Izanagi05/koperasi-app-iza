import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, TextInput } from "@/components/common/Field";
import { rp, todayStr } from "@/utils/format";
import type { FixedAsset } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { createAsset, updateAsset } from "@/store/slices/asetSlice";

type Form = { id?: string; code: string; name: string; purchaseDate: string; quantity: number; unitPrice: number; usefulLifeYears: number; residualValue: number; openingAccumulatedDepreciation: number; location: string; responsiblePerson: string };
const blank = (): Form => ({ code: "", name: "", purchaseDate: todayStr(), quantity: 1, unitPrice: 0, usefulLifeYears: 4, residualValue: 0, openingAccumulatedDepreciation: 0, location: "", responsiblePerson: "" });
const fromAsset = (asset: FixedAsset): Form => ({ id: asset.id, code: asset.code, name: asset.name, purchaseDate: asset.purchaseDate, quantity: asset.quantity, unitPrice: asset.unitPrice, usefulLifeYears: asset.usefulLifeMonths / 12, residualValue: asset.residualValue, openingAccumulatedDepreciation: asset.openingAccumulatedDepreciation, location: asset.location ?? "", responsiblePerson: asset.responsiblePerson ?? "" });

type AssetFormModalProps = { isOpen: boolean; onClose: () => void; asset?: FixedAsset; onSaved?: (a: FixedAsset) => void };

export default function AssetFormModal(props: AssetFormModalProps) {
  return <AssetFormModalContent key={`${props.isOpen}:${props.asset?.id ?? "new"}`} {...props} />;
}

function AssetFormModalContent({ isOpen, onClose, asset, onSaved }: AssetFormModalProps) {
  const dispatch = useAppDispatch();
  const [f, setF] = useState<Form>(() => asset ? fromAsset(asset) : blank());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const acquisitionCost = Math.round(f.quantity * f.unitPrice);
    const usefulLifeMonths = Math.round(f.usefulLifeYears * 12);
    if (!f.code.trim() || !f.name.trim()) return setError("Kode dan nama wajib diisi.");
    if (!(f.quantity > 0) || !(f.unitPrice > 0)) return setError("Jumlah dan harga satuan harus lebih dari 0.");
    if (!(usefulLifeMonths > 0)) return setError("Masa manfaat harus lebih dari 0 bulan.");
    if (f.residualValue >= acquisitionCost) return setError("Nilai residu harus lebih kecil dari harga perolehan.");
    if (f.openingAccumulatedDepreciation > acquisitionCost - f.residualValue) {
      return setError("Akumulasi penyusutan awal melebihi nilai yang dapat disusutkan.");
    }

    const data: Omit<FixedAsset, "id"> = {
      code: f.code.trim().toUpperCase(),
      name: f.name.trim(),
      purchaseDate: f.purchaseDate,
      quantity: f.quantity,
      unitPrice: f.unitPrice,
      acquisitionCost,
      residualValue: f.residualValue,
      usefulLifeMonths,
      depreciationMethod: asset?.depreciationMethod ?? "STRAIGHT_LINE",
      assetAccountId: asset?.assetAccountId ?? "1401",
      accumulatedDepreciationAccountId: asset?.accumulatedDepreciationAccountId ?? "1402",
      depreciationExpenseAccountId: asset?.depreciationExpenseAccountId ?? "6108",
      depreciationStartDate: asset?.depreciationStartDate ?? f.purchaseDate,
      status: asset?.status ?? "ACTIVE",
      openingAccumulatedDepreciation: f.openingAccumulatedDepreciation,
      location: f.location.trim() || undefined,
      responsiblePerson: f.responsiblePerson.trim() || undefined,
    };

    setSaving(true);
    setError("");
    try {
      const saved = asset
        ? await dispatch(updateAsset({ id: asset.id, data })).unwrap()
        : await dispatch(createAsset(data)).unwrap();
      onSaved?.(saved);
      onClose();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : caught instanceof Error ? caught.message : "Gagal menyimpan inventaris.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={asset ? "Ubah Inventaris" : "Tambah Inventaris"} subtitle="Penyusutan garis lurus. Pembelian kas dicatat terpisah di Keuangan." maxWidth="md">
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3"><Field label="Kode"><TextInput value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="INV-002" /></Field><Field label="Tanggal Perolehan"><TextInput type="date" value={f.purchaseDate} onChange={(e) => setF({ ...f, purchaseDate: e.target.value })} /></Field></div>
        <Field label="Nama Barang"><TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid grid-cols-3 gap-3"><Field label="Jumlah"><TextInput type="number" min={1} value={f.quantity} onChange={(e) => setF({ ...f, quantity: Number(e.target.value) })} /></Field><Field label="Harga Satuan"><MoneyInput value={f.unitPrice} onChange={(n) => setF({ ...f, unitPrice: n })} /></Field><Field label="Umur (tahun)"><TextInput type="number" min={1} step="0.5" value={f.usefulLifeYears} onChange={(e) => setF({ ...f, usefulLifeYears: Number(e.target.value) })} /></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Nilai Residu"><MoneyInput value={f.residualValue} onChange={(n) => setF({ ...f, residualValue: n })} /></Field><Field label="Akumulasi Penyusutan Awal" hint="Total s.d. akhir tahun lalu"><MoneyInput value={f.openingAccumulatedDepreciation} onChange={(n) => setF({ ...f, openingAccumulatedDepreciation: n })} /></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Lokasi"><TextInput value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field><Field label="Penanggung Jawab"><TextInput value={f.responsiblePerson} onChange={(e) => setF({ ...f, responsiblePerson: e.target.value })} /></Field></div>
        <div className="p-2.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] font-semibold">Harga perolehan: {rp(Math.round(f.quantity * f.unitPrice))} • Penyusutan/tahun ≈ {rp(Math.round(((f.quantity * f.unitPrice - f.residualValue) / Math.max(f.usefulLifeYears, 0.01))))}</div>
        <FormError message={error} />
        <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={onClose}>Batal</Button><Button size="sm" onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button></div>
      </div>
    </Modal>
  );
}
