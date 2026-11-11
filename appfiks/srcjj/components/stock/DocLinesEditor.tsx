import type { MerchandiseItem } from "@/types/cooperative-modules";
import { MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { rp } from "@/utils/format";
import type { DocLineDraft } from "@/services/ops/stockOps";

export const emptyLine = (): DocLineDraft => ({ itemId: "", quantity: 0, unitPrice: 0 });

export default function DocLinesEditor({
  items,
  lines,
  onChange,
  mode,
}: {
  items: MerchandiseItem[];
  lines: DocLineDraft[];
  onChange: (lines: DocLineDraft[]) => void;
  mode: "purchase" | "sale";
}) {
  const set = (i: number, patch: Partial<DocLineDraft>) => onChange(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const total = lines.reduce((s, l) => s + Math.round(l.quantity * l.unitPrice), 0);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="text-left pb-1.5 font-medium">Barang</th><th className="text-right pb-1.5 font-medium w-24">Jumlah</th><th className="text-right pb-1.5 font-medium w-32">{mode === "sale" ? "Harga Jual" : "Harga Beli"}</th><th className="text-right pb-1.5 font-medium w-32">Subtotal</th><th className="w-6" /></tr></thead>
          <tbody>
            {lines.map((l, i) => {
              const it = items.find((x) => x.id === l.itemId);
              return (
                <tr key={i} className="align-top">
                  <td className="pr-2 pb-2 min-w-44">
                    <SelectInput value={l.itemId} onChange={(e) => { const x = items.find((y) => y.id === e.target.value); set(i, { itemId: e.target.value, unitPrice: x ? (mode === "sale" ? x.sellingPrice : x.averageCost) : 0 }); }}>
                      <option value="">Pilih barang...</option>
                      {items.filter((x) => x.isActive).map((x) => <option key={x.id} value={x.id}>{x.code} {x.name}{mode === "sale" ? ` (stok ${x.currentStock})` : ""}</option>)}
                    </SelectInput>
                  </td>
                  <td className="pr-2 pb-2"><TextInput type="number" min={0} step="any" className="text-right" value={l.quantity || ""} onChange={(e) => set(i, { quantity: Number(e.target.value) })} />{it && <div className="text-[10px] text-[#7A857F] text-right mt-0.5">{it.unit}</div>}</td>
                  <td className="pr-2 pb-2"><MoneyInput value={l.unitPrice} onChange={(n) => set(i, { unitPrice: n })} /></td>
                  <td className="pr-2 pb-2 text-right tabular-nums font-semibold pt-2">{rp(Math.round(l.quantity * l.unitPrice))}</td>
                  <td className="pb-2 pt-1.5">{lines.length > 1 && <button type="button" className="text-rose-600 cursor-pointer" onClick={() => onChange(lines.filter((_, idx) => idx !== i))} aria-label="Hapus baris">✕</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" className="text-xs font-semibold text-[#09A46E] hover:underline cursor-pointer" onClick={() => onChange([...lines, emptyLine()])}>+ Tambah baris</button>
        <div className="text-sm font-bold text-[#17211C]">Total: {rp(total)}</div>
      </div>
    </div>
  );
}
