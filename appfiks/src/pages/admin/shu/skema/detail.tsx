import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { validateScheme } from "@/services/shuEngine";
import type { ShuSchemeComponent } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { approveShuScheme, deleteShuSchemeComponent, fetchShuSchemeComponents, saveShuSchemeComponent } from "@/store/slices/shuSlice";

type Form = { id?: string; code: string; name: string; parentComponentId: string; percentage: number; percentageBasis: "TOTAL_SHU" | "PARENT_ALLOCATION"; distributionMethod: ShuSchemeComponent["distributionMethod"]; recipientType: ShuSchemeComponent["recipientType"]; displayOrder: number; isActive: boolean };

export default function AdminShuSkemaDetailPage() {
  const { id } = useParams();
  const { shu, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("shu.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"approve" | { del: ShuSchemeComponent } | null>(null);

  useEffect(() => {
    if (id && shu.schemeComponentsSchemeId !== id) {
      void dispatch(fetchShuSchemeComponents(id));
    }
  }, [dispatch, id, shu.schemeComponentsSchemeId]);

  const safeSchemes = Array.isArray(shu.schemes) ? shu.schemes : [];
  const safeComponents = Array.isArray(shu.schemeComponents) ? shu.schemeComponents : [];

  const scheme = safeSchemes.find((s) => String(s.id) === String(id));
  if (!scheme) return <EmptyState title="Skema Tidak Ditemukan" action={<Link to={ROUTES.admin.shu.skema.root} className="text-[#09A46E] font-semibold text-sm">← Daftar skema</Link>} />;

  const comps = safeComponents.filter((c) => String(c.schemeId) === String(scheme.id)).sort((a, b) => a.displayOrder - b.displayOrder);
  const v = validateScheme(comps);
  const editable = canEdit && scheme.status !== "APPROVED";
  const depth = (c: ShuSchemeComponent): number => (c.parentComponentId ? 1 + depth(comps.find((x) => x.id === c.parentComponentId) ?? { ...c, parentComponentId: undefined }) : 0);
  const blank = (parent = ""): Form => ({ code: "", name: "", parentComponentId: parent, percentage: 0, percentageBasis: parent ? "PARENT_ALLOCATION" : "TOTAL_SHU", distributionMethod: "FIXED", recipientType: parent ? "MANAGEMENT" : "FUND", displayOrder: comps.length + 1, isActive: true });

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const parent = comps.find((component) => component.id === form.parentComponentId);
      const component = await dispatch(saveShuSchemeComponent({
        schemeId: scheme.id,
        ...form,
        parentComponentId: form.parentComponentId || undefined,
        hierarchyLevel: parent ? parent.hierarchyLevel + 1 : 1,
        calculationBasisCode: form.distributionMethod === "FIXED"
          ? parent ? "PARENT" : "TOTAL_SHU"
          : form.distributionMethod,
      })).unwrap();
      notify(`Komponen ${component.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan komponen.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={scheme.name} description={`${scheme.code} • Tahun buku ${scheme.fiscalYear} • basis ${scheme.allocationBasis}`}
        actions={<><Link to={ROUTES.admin.shu.skema.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Skema</Link><StatusBadge status={scheme.status} size="md" />{editable && <Button variant="secondary" size="sm" onClick={() => { setError(""); setForm(blank()); }}>+ Komponen</Button>}{can("shu.approve") && scheme.status !== "APPROVED" && <Button size="sm" onClick={() => setDialog("approve")}>Tetapkan Skema</Button>}</>} />
      {notice}
      {scheme.description && <Card><p className="text-xs text-[#526158] leading-relaxed">{scheme.description}</p></Card>}
      <div className={`p-3 rounded-xl border text-xs font-semibold ${v.valid ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>{v.valid ? `Skema valid: level utama berjumlah ${v.topLevelTotal}% dan setiap sub-komponen berjumlah 100%.` : v.errors.join(" ")}</div>
      <Card title="Struktur Komponen">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Komponen</th><th className="text-right font-medium">%</th><th className="text-left font-medium pl-4">Dari</th><th className="text-left font-medium">Metode</th><th className="text-left font-medium">Penerima</th><th /></tr></thead>
            <tbody className="divide-y divide-[#F0F3EF]">
              {comps.map((c) => (
                <tr key={c.id} className={c.isActive ? "" : "opacity-50"}>
                  <td className="py-2.5" style={{ paddingLeft: depth(c) * 20 }}><span className="font-mono text-[#09A46E] font-semibold mr-2">{c.code}</span><span className="font-semibold text-[#17211C]">{c.name}</span></td>
                  <td className="text-right tabular-nums font-bold">{c.percentage}%</td>
                  <td className="pl-4">{c.percentageBasis === "TOTAL_SHU" ? "Total SHU" : "Alokasi induk"}</td>
                  <td>{({ FIXED: "Tetap", SAVINGS: "Simpanan", LOAN_SERVICE: "Jasa pinjaman", PURCHASES: "Pembelian", TRAINING: "Pelatihan" } as Record<string, string>)[c.distributionMethod] ?? c.distributionMethod}</td>
                  <td>{c.recipientType}</td>
                  <td className="text-right whitespace-nowrap">{editable && (<span className="flex justify-end gap-3 font-semibold"><button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => { setError(""); setForm(blank(c.id)); }}>+ Sub</button><button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: c.id, code: c.code, name: c.name, parentComponentId: c.parentComponentId ?? "", percentage: c.percentage, percentageBasis: c.percentageBasis, distributionMethod: c.distributionMethod, recipientType: c.recipientType, displayOrder: c.displayOrder, isActive: c.isActive }); }}>Ubah</button><button type="button" className="text-rose-700 hover:underline cursor-pointer" onClick={() => setDialog({ del: c })}>Hapus</button></span>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Komponen" : "Tambah Komponen"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Nama" className="col-span-2"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Induk"><SelectInput value={form.parentComponentId} onChange={(e) => setForm({ ...form, parentComponentId: e.target.value, percentageBasis: e.target.value ? "PARENT_ALLOCATION" : "TOTAL_SHU" })}><option value="">— level utama —</option>{comps.filter((c) => c.id !== form.id).map((c) => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}</SelectInput></Field>
            <Field label="Persentase"><TextInput type="number" step="0.01" min={0} max={100} value={form.percentage} onChange={(e) => setForm({ ...form, percentage: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Persen dari"><SelectInput value={form.percentageBasis} onChange={(e) => setForm({ ...form, percentageBasis: e.target.value as Form["percentageBasis"] })}><option value="TOTAL_SHU">Total SHU</option><option value="PARENT_ALLOCATION">Alokasi induk</option></SelectInput></Field>
            <Field label="Metode Bagi"><SelectInput value={form.distributionMethod} onChange={(e) => setForm({ ...form, distributionMethod: e.target.value as Form["distributionMethod"] })}><option value="FIXED">Tetap</option><option value="SAVINGS">Simpanan</option><option value="LOAN_SERVICE">Jasa pinjaman</option><option value="PURCHASES">Pembelian</option><option value="TRAINING">Pelatihan</option></SelectInput></Field>
            <Field label="Penerima"><SelectInput value={form.recipientType} onChange={(e) => setForm({ ...form, recipientType: e.target.value as Form["recipientType"] })}><option value="MEMBER">Anggota</option><option value="MANAGEMENT">Pengurus</option><option value="SUPERVISOR">Pengawas</option><option value="EMPLOYEE">Karyawan</option><option value="FUND">Dana</option><option value="GROUP">Kelompok (induk)</option></SelectInput></Field>
          </div>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
      <ConfirmModal isOpen={dialog === "approve"} onClose={() => setDialog(null)} title="Tetapkan Skema" message="Skema yang ditetapkan tidak dapat diubah dan menggantikan skema lain pada tahun buku yang sama." confirmLabel="Tetapkan" onConfirm={async () => { try { await dispatch(approveShuScheme(scheme.id)).unwrap(); notify("Skema ditetapkan."); } catch (error) { return typeof error === "string" ? error : "Gagal menetapkan skema."; } }} />
      <ConfirmModal isOpen={!!dialog && typeof dialog === "object"} onClose={() => setDialog(null)} danger title="Hapus Komponen" message={typeof dialog === "object" && dialog ? `Hapus ${dialog.del.name} beserta sub-komponennya?` : ""} confirmLabel="Hapus" onConfirm={async () => { if (typeof dialog !== "object" || !dialog) return; try { await dispatch(deleteShuSchemeComponent(dialog.del.id)).unwrap(); notify("Komponen dihapus."); } catch (error) { return typeof error === "string" ? error : "Gagal menghapus komponen."; } }} />
    </div>
  );
}
