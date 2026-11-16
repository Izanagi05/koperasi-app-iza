import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, MoneyInput, SelectInput, TextArea, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { useShuCalc } from "@/hooks/useShuCalc";
import CalcSelect from "@/components/shu/CalcSelect";
import { rp, todayStr } from "@/utils/format";
import type { ShuDeduction, ShuDeductionRule } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { saveShuDeductionRule } from "@/store/slices/shuSlice";

type Form = { id?: string; code: string; name: string; type: ShuDeductionRule["type"]; method: ShuDeductionRule["method"]; percentageValue: number; fixedAmount: number; basis: string; legalBasis: string; validFrom: string; isActive: boolean };
const blank = (): Form => ({ code: "", name: "", type: "TAX", method: "PERCENTAGE", percentageValue: 10, fixedAmount: 0, basis: "SHU bruto anggota", legalBasis: "", validFrom: todayStr(), isActive: true });

export default function AdminShuPotonganPage() {
  const { actor, shu, can } = useModules();
  const dispatch = useAppDispatch();
  const { calc, recipients, setId } = useShuCalc();
  const canEdit = can("shu.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");

  const safeRecipients = Array.isArray(recipients) ? recipients : [];
  const safeDeductions = Array.isArray(shu.deductions) ? shu.deductions : [];
  const safeDeductionRules = Array.isArray(shu.deductionRules) ? shu.deductionRules : [];
  const safeCalculations = Array.isArray(shu.calculations) ? shu.calculations : [];
  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];

  const recName = (rid: string) => safeRecipients.find((r) => String(r.id) === String(rid))?.nameSnapshot ?? rid;
  const deds = safeDeductions.filter((d) => safeRecipients.some((r) => String(r.id) === String(d.recipientResultId)));

  const ruleCols: Column<ShuDeductionRule>[] = [
    { key: "c", header: "Kode", render: (r) => <span className="font-mono font-semibold text-[#09A46E]">{r.code}</span> },
    { key: "n", header: "Aturan", render: (r) => <div><div className="font-semibold text-[#17211C]">{r.name}</div>{r.legalBasis && <div className="text-[10px] text-[#7A857F] max-w-sm">{r.legalBasis}</div>}</div> },
    { key: "m", header: "Nilai", render: (r) => (r.method === "PERCENTAGE" ? `${r.percentageValue}% dari ${r.basis}` : rp(r.fixedAmount ?? 0)) },
    { key: "v", header: "Berlaku", render: (r) => r.validFrom },
    { key: "s", header: "Status", render: (r) => <Badge variant={r.isActive ? "success" : "neutral"} size="sm">{r.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (r: ShuDeductionRule) => <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: r.id, code: r.code, name: r.name, type: r.type, method: r.method, percentageValue: r.percentageValue ?? 0, fixedAmount: r.fixedAmount ?? 0, basis: r.basis, legalBasis: r.legalBasis ?? "", validFrom: r.validFrom, isActive: r.isActive }); }}>Ubah</button> }] : []),
  ];
  const dedCols: Column<ShuDeduction>[] = [
    { key: "r", header: "Penerima", render: (d) => recName(d.recipientResultId) },
    { key: "b", header: "Dasar", align: "right", render: (d) => rp(d.basisAmount) },
    { key: "p", header: "%", align: "right", render: (d) => (d.percentageSnapshot ? `${d.percentageSnapshot}%` : "-") },
    { key: "a", header: "Potongan", align: "right", render: (d) => <span className="tabular-nums font-bold text-rose-700">{rp(d.deductionAmount)}</span> },
    { key: "s", header: "Status", render: (d) => <StatusBadge status={d.status} /> },
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      await dispatch(saveShuDeductionRule({ code: form.code, name: form.name, type: form.type, method: form.method, percentageValue: form.method === "PERCENTAGE" ? form.percentageValue : undefined, fixedAmount: form.method === "FIXED_AMOUNT" ? form.fixedAmount : undefined, basis: form.basis, legalBasis: form.legalBasis || undefined, validFrom: form.validFrom, isActive: form.isActive, appointedBy: actor.name, id: form.id })).unwrap();
      notify("Aturan potongan disimpan. Berlaku pada perhitungan SHU berikutnya.");
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan aturan potongan.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Potongan SHU" description="Aturan potongan atas SHU anggota (mis. pajak 10% sesuai catatan pada workbook). Perlakuan pajak final perlu dikonfirmasi koperasi; pajak ini terpisah dari pajak penghasilan koperasi pada PHU." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Aturan Baru</Button>} />
      {notice}
      <Card title="Aturan Potongan"><DataTable rows={safeDeductionRules} columns={ruleCols} rowKey={(r) => r.id} /></Card>
      <Card title="Potongan pada Perhitungan" actions={safeCalculations.length > 0 && <CalcSelect calculations={safeCalculations} periods={safePeriods} value={calc?.id} onChange={setId} />}>
        <DataTable rows={deds} columns={dedCols} rowKey={(d) => d.id} emptyTitle="Belum Ada Potongan" />
        <div className="text-xs font-bold text-right">Total potongan: {rp(deds.reduce((s, d) => s + d.deductionAmount, 0))}</div>
      </Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Aturan Potongan" : "Aturan Potongan Baru"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nama" className="col-span-2"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Jenis"><SelectInput value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Form["type"] })}><option value="TAX">Pajak</option><option value="OTHER">Lainnya</option></SelectInput></Field>
            <Field label="Metode"><SelectInput value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as Form["method"] })}><option value="PERCENTAGE">Persentase</option><option value="FIXED_AMOUNT">Nominal tetap</option></SelectInput></Field>
            {form.method === "PERCENTAGE" ? <Field label="Persentase"><TextInput type="number" step="0.01" value={form.percentageValue} onChange={(e) => setForm({ ...form, percentageValue: Number(e.target.value) })} /></Field> : <Field label="Nominal"><MoneyInput value={form.fixedAmount} onChange={(n) => setForm({ ...form, fixedAmount: n })} /></Field>}
          </div>
          <div className="grid grid-cols-2 gap-3"><Field label="Dasar Potongan"><TextInput value={form.basis} onChange={(e) => setForm({ ...form, basis: e.target.value })} /></Field><Field label="Berlaku Mulai"><TextInput type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} /></Field></div>
          <Field label="Dasar Hukum / Keputusan"><TextArea value={form.legalBasis} onChange={(e) => setForm({ ...form, legalBasis: e.target.value })} /></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
