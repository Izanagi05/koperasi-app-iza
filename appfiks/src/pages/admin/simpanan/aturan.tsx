import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { SimpananRule } from "@/types/cooperative-modules";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { saveSimpananRule } from "@/store/slices/simpananSlice";

type Form = { id?: string; savingsTypeId: string; defaultAmount: number; targetAmount: number; paymentPeriod: SimpananRule["paymentPeriod"]; effectiveFrom: string; effectiveUntil: string; isActive: boolean };
const blank = (): Form => ({ savingsTypeId: "", defaultAmount: 0, targetAmount: 0, paymentPeriod: "MONTHLY", effectiveFrom: todayStr(), effectiveUntil: "", isActive: true });

export default function AdminSimpananAturanPage() {
  const { referensi, actor, can } = useModules();
  const dispatch = useAppDispatch();
  const rules = useAppSelector((state) => state.simpanan.rules);
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const typeName = (id: string) => referensi.savingsTypes.find((t) => t.id === id)?.name ?? id;

  const columns: Column<SimpananRule>[] = [
    { key: "t", header: "Jenis", render: (r) => <span className="font-semibold text-[#17211C]">{typeName(r.savingsTypeId)}</span> },
    { key: "a", header: "Nominal Standar", align: "right", render: (r) => <span className="tabular-nums font-bold">{rp(r.defaultAmount ?? 0)}</span> },
    { key: "g", header: "Target", align: "right", render: (r) => (r.targetAmount ? rp(r.targetAmount) : "-") },
    { key: "p", header: "Periode Bayar", render: (r) => ({ ONCE: "Sekali", MONTHLY: "Bulanan", OTHER: "Fleksibel" } as Record<string, string>)[r.paymentPeriod] ?? r.paymentPeriod },
    { key: "v", header: "Berlaku", render: (r) => `${fmtDate(r.effectiveFrom)}${r.effectiveUntil ? ` – ${fmtDate(r.effectiveUntil)}` : " →"}` },
    { key: "s", header: "Status", render: (r) => <Badge variant={r.isActive ? "success" : "neutral"} size="sm">{r.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    { key: "c", header: "Diubah Oleh", render: (r) => r.changedBy },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (r: SimpananRule) => <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: r.id, savingsTypeId: r.savingsTypeId, defaultAmount: r.defaultAmount ?? 0, targetAmount: r.targetAmount ?? 0, paymentPeriod: r.paymentPeriod, effectiveFrom: r.effectiveFrom, effectiveUntil: r.effectiveUntil ?? "", isActive: r.isActive }); }}>Ubah</button> }] : []),
  ];
  const save = async () => {
    if (!form) return;
    setError("");
    try {
      await dispatch(saveSimpananRule({
        ...form,
        targetAmount: form.targetAmount || undefined,
        effectiveUntil: form.effectiveUntil || undefined,
        changedBy: actor.name,
      })).unwrap();
      notify("Aturan simpanan disimpan.");
      setForm(null);
    } catch (saveError) {
      setError(typeof saveError === "string" ? saveError : "Gagal menyimpan aturan simpanan.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Aturan Simpanan" description="Perubahan aturan berlaku untuk transaksi baru; transaksi lama tidak diubah. Nominal yang dipakai aplikasi saat ini masih bersumber dari config/constants/rules.ts sampai backend terhubung." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Aturan Baru</Button>} />
      {notice}
      <Card><DataTable rows={rules.slice().sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))} columns={columns} rowKey={(r) => r.id} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Aturan" : "Aturan Baru"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3"><Field label="Jenis Simpanan"><SelectInput value={form.savingsTypeId} onChange={(e) => setForm({ ...form, savingsTypeId: e.target.value })}><option value="">Pilih...</option>{referensi.savingsTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</SelectInput></Field><Field label="Periode Bayar"><SelectInput value={form.paymentPeriod} onChange={(e) => setForm({ ...form, paymentPeriod: e.target.value as Form["paymentPeriod"] })}><option value="ONCE">Sekali</option><option value="MONTHLY">Bulanan</option><option value="OTHER">Fleksibel</option></SelectInput></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Nominal Standar"><MoneyInput value={form.defaultAmount} onChange={(n) => setForm({ ...form, defaultAmount: n })} /></Field><Field label="Target Total (opsional)"><MoneyInput value={form.targetAmount} onChange={(n) => setForm({ ...form, targetAmount: n })} /></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Berlaku Mulai"><TextInput type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} /></Field><Field label="Berlaku Sampai"><TextInput type="date" value={form.effectiveUntil} onChange={(e) => setForm({ ...form, effectiveUntil: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
