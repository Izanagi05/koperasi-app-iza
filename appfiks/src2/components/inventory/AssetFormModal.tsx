import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, TextInput } from "@/components/common/Field";
import { useModules } from "@/context/ModulesContext";
import { rp, todayStr } from "@/utils/format";
import type { FixedAsset } from "@/types/cooperative-modules";

type Form = { id?: string; code: string; name: string; purchaseDate: string; quantity: number; unitPrice: number; usefulLifeYears: number; residualValue: number; openingAccumulatedDepreciation: number; location: string; responsiblePerson: string };
const blank = (): Form => ({ code: "", name: "", purchaseDate: todayStr(), quantity: 1, unitPrice: 0, usefulLifeYears: 4, residualValue: 0, openingAccumulatedDepreciation: 0, location: "", responsiblePerson: "" });

export default function AssetFormModal({ isOpen, onClose, asset, onSaved }: { isOpen: boolean; onClose: () => void; asset?: FixedAsset; onSaved?: (a: FixedAsset) => void }) {
  const { ops } = useModules();
  const [f, setF] = useState<Form>(blank());
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setF(asset ? { id: asset.id, code: asset.code, name: asset.name, purchaseDate: asset.purchaseDate, quantity: asset.quantity, unitPrice: asset.unitPrice, usefulLifeYears: asset.usefulLifeMonths / 12, residualValue: asset.residualValue, openingAccumulatedDepreciation: asset.openingAccumulatedDepreciation, location: asset.location ?? "", responsiblePerson: asset.responsiblePerson ?? "" } : blank());
  }, [isOpen, asset]);

  const save = () => {
    const r = ops.asset.saveAsset({ ...(asset ?? {}), id: f.id, code: f.code, name: f.name, purchaseDate: f.purchaseDate, quantity: f.quantity, unitPrice: f.unitPrice, usefulLifeMonths: Math.round(f.usefulLifeYears * 12), residualValue: f.residualValue, openingAccumulatedDepreciation: f.openingAccumulatedDepreciation, location: f.location, responsiblePerson: f.responsiblePerson });
    if (!r.ok) return setError(r.message);
    onSaved?.(r.data);
    onClose();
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
        <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={onClose}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
      </div>
    </Modal>
  );
}
