import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import Tabs from "@/components/common/Tabs";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { PinjamanApprovalStep, PinjamanRule } from "@/types/cooperative-modules";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { savePinjamanRule } from "@/store/slices/pinjamanSlice";
import { savePinjamanApprovalStep } from "@/store/slices/referensiSlice";

type RuleForm = { id?: string; loanProductId: string; minimumAmount: number; maximumAmount: number; administrationFee: number; minimumTenorMonths: number; maximumTenorMonths: number; maximumRefinancing: number; effectiveFrom: string; isActive: boolean };
type StepForm = { id?: string; loanProductId: string; order: number; approverRoleId: string; stageName: string; approvalRequired: boolean; effectiveFrom: string; isActive: boolean };

export default function AdminPinjamanAturanPage() {
  const { actor, referensi, can } = useModules();
  const dispatch = useAppDispatch();
  const { products, rules } = useAppSelector((state) => state.pinjaman);
  const canEdit = can("settings.manage");
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"rule" | "step">("rule");
  const [rule, setRule] = useState<RuleForm | null>(null);
  const [step, setStep] = useState<StepForm | null>(null);
  const [error, setError] = useState("");
  const prod = (id: string) => products.find((p) => p.id === id)?.name ?? id;

  const ruleCols: Column<PinjamanRule>[] = [
    { key: "p", header: "Produk", render: (r) => <span className="font-semibold text-[#17211C]">{prod(r.loanProductId)}</span> },
    { key: "a", header: "Plafon", render: (r) => `${rp(r.minimumAmount ?? 0)} – ${rp(r.maximumAmount ?? 0)}` },
    { key: "t", header: "Tenor", render: (r) => `${r.minimumTenorMonths}–${r.maximumTenorMonths} bln` },
    { key: "f", header: "Biaya Admin / Periode", align: "right", render: (r) => rp(r.administrationFee ?? 0) },
    { key: "l", header: "Denda", render: (r) => (r.lateFeeConfiguration ? "Ada" : "Tidak ada") },
    { key: "v", header: "Berlaku", render: (r) => fmtDate(r.effectiveFrom) },
    { key: "s", header: "Status", render: (r) => <Badge variant={r.isActive ? "success" : "neutral"} size="sm">{r.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (r: PinjamanRule) => <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setRule({ id: r.id, loanProductId: r.loanProductId, minimumAmount: r.minimumAmount ?? 0, maximumAmount: r.maximumAmount ?? 0, administrationFee: r.administrationFee ?? 0, minimumTenorMonths: r.minimumTenorMonths ?? 1, maximumTenorMonths: r.maximumTenorMonths ?? 12, maximumRefinancing: r.maximumRefinancing ?? 0, effectiveFrom: r.effectiveFrom, isActive: r.isActive }); }}>Ubah</button> }] : []),
  ];
  const stepCols: Column<PinjamanApprovalStep>[] = [
    { key: "o", header: "Urutan", render: (s) => s.order },
    { key: "n", header: "Tahap", render: (s) => <span className="font-semibold text-[#17211C]">{s.stageName}</span> },
    { key: "p", header: "Produk", render: (s) => prod(s.loanProductId) },
    { key: "r", header: "Peran Penanggung Jawab", render: (s) => s.approverRoleId },
    { key: "w", header: "Wajib", render: (s) => (s.approvalRequired ? "Ya" : "Tidak") },
    { key: "s", header: "Status", render: (s) => <Badge variant={s.isActive ? "success" : "neutral"} size="sm">{s.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (s: PinjamanApprovalStep) => <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setError(""); setStep({ id: s.id, loanProductId: s.loanProductId ?? "", order: s.order, approverRoleId: s.approverRoleId ?? "", stageName: s.stageName, approvalRequired: s.approvalRequired, effectiveFrom: s.effectiveFrom, isActive: s.isActive }); }}>Ubah</button> }] : []),
  ];

  const saveRule = async () => {
    if (!rule) return;
    setError("");
    try {
      await dispatch(savePinjamanRule({
        ...rule,
        lateFeeConfiguration: 0,
        serviceMethod: "FIXED",
        paymentModel: "SCHEDULED_INSTALLMENT",
        changedBy: actor.name,
      })).unwrap();
      notify("Aturan pinjaman disimpan.");
      setRule(null);
    } catch (saveError) {
      setError(typeof saveError === "string" ? saveError : "Gagal menyimpan aturan pinjaman.");
    }
  };
  const saveStep = async () => {
    if (!step) return;
    setError("");
    try {
      await dispatch(savePinjamanApprovalStep(step)).unwrap();
      notify("Tahap persetujuan disimpan.");
      setStep(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan tahap persetujuan.");
    }
  };
  const newRule = (): RuleForm => ({ loanProductId: products[0]?.id ?? "", minimumAmount: 500000, maximumAmount: 10000000, administrationFee: 30000, minimumTenorMonths: 3, maximumTenorMonths: 24, maximumRefinancing: 99, effectiveFrom: todayStr(), isActive: true });
  const newStep = (): StepForm => ({ loanProductId: products[0]?.id ?? "", order: referensi.approvalSteps.length + 1, approverRoleId: "", stageName: "", approvalRequired: true, effectiveFrom: todayStr(), isActive: true });

  return (
    <div className="space-y-6">
      <PageHeader title="Aturan Pinjaman" description="Plafon, tenor, biaya admin, dan alur persetujuan. PRD: tidak ada denda keterlambatan (aturan Rp30.000/bulan setelah 3 bulan masih perlu dikonfirmasi). Perhitungan berjalan memakai konstanta config/constants/rules.ts sampai backend terhubung."
        actions={canEdit && <Button size="sm" onClick={() => { setError(""); if (tab === "rule") setRule(newRule()); else setStep(newStep()); }} className="flex items-center gap-1.5"><IconPlus size={16} />{tab === "rule" ? "Aturan Baru" : "Tahap Baru"}</Button>} />
      {notice}
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "rule", label: "Aturan Produk" }, { id: "step", label: "Tahap Persetujuan" }]} />}>
        {tab === "rule" ? <DataTable rows={rules} columns={ruleCols} rowKey={(r) => r.id} /> : <DataTable rows={referensi.approvalSteps.slice().sort((a, b) => a.order - b.order)} columns={stepCols} rowKey={(s) => s.id} />}
      </Card>

      <Modal isOpen={!!rule} onClose={() => setRule(null)} title={rule?.id ? "Ubah Aturan" : "Aturan Baru"} maxWidth="md">
        {rule && (<div className="space-y-3 text-xs">
          <Field label="Produk"><SelectInput value={rule.loanProductId} onChange={(e) => setRule({ ...rule, loanProductId: e.target.value })}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</SelectInput></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Plafon Minimum"><MoneyInput value={rule.minimumAmount} onChange={(n) => setRule({ ...rule, minimumAmount: n })} /></Field><Field label="Plafon Maksimum"><MoneyInput value={rule.maximumAmount} onChange={(n) => setRule({ ...rule, maximumAmount: n })} /></Field></div>
          <div className="grid grid-cols-3 gap-3"><Field label="Tenor Min (bln)"><TextInput type="number" value={rule.minimumTenorMonths} onChange={(e) => setRule({ ...rule, minimumTenorMonths: Number(e.target.value) })} /></Field><Field label="Tenor Maks (bln)"><TextInput type="number" value={rule.maximumTenorMonths} onChange={(e) => setRule({ ...rule, maximumTenorMonths: Number(e.target.value) })} /></Field><Field label="Maks Perpanjangan"><TextInput type="number" value={rule.maximumRefinancing} onChange={(e) => setRule({ ...rule, maximumRefinancing: Number(e.target.value) })} /></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Biaya Admin / Periode"><MoneyInput value={rule.administrationFee} onChange={(n) => setRule({ ...rule, administrationFee: n })} /></Field><Field label="Berlaku Mulai"><TextInput type="date" value={rule.effectiveFrom} onChange={(e) => setRule({ ...rule, effectiveFrom: e.target.value })} /></Field></div>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={rule.isActive} onChange={(e) => setRule({ ...rule, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setRule(null)}>Batal</Button><Button size="sm" onClick={saveRule}>Simpan</Button></div>
        </div>)}
      </Modal>
      <Modal isOpen={!!step} onClose={() => setStep(null)} title={step?.id ? "Ubah Tahap" : "Tahap Baru"} maxWidth="sm">
        {step && (<div className="space-y-3 text-xs">
          <Field label="Produk"><SelectInput value={step.loanProductId} onChange={(e) => setStep({ ...step, loanProductId: e.target.value })}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</SelectInput></Field>
          <div className="grid grid-cols-3 gap-3"><Field label="Urutan"><TextInput type="number" value={step.order} onChange={(e) => setStep({ ...step, order: Number(e.target.value) })} /></Field><Field label="Nama Tahap" className="col-span-2"><TextInput value={step.stageName} onChange={(e) => setStep({ ...step, stageName: e.target.value })} /></Field></div>
          <Field label="Peran"><SelectInput value={step.approverRoleId} onChange={(e) => setStep({ ...step, approverRoleId: e.target.value })}><option value="">— belum ditentukan —</option><option value="ketua">Ketua</option><option value="sekretaris">Sekretaris</option><option value="bendahara">Bendahara</option><option value="pengawas">Pengawas</option></SelectInput></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={step.approvalRequired} onChange={(e) => setStep({ ...step, approvalRequired: e.target.checked })} /> Persetujuan wajib</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setStep(null)}>Batal</Button><Button size="sm" onClick={saveStep}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
