import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";
import { useAppDispatch } from "@/store/hooks";
import {
  approveShuCalculation,
  cancelShuCalculation,
  fetchShuAllocations,
  fetchShuRecipientDetails,
  fetchShuRecipients,
  fetchShuSchemeComponents,
  reviewShuCalculation,
} from "@/store/slices/shuSlice";

export default function AdminShuPerhitunganDetailPage() {
  const { id } = useParams();
  const { shu, can } = useModules();
  const dispatch = useAppDispatch();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<"review" | "approve" | "cancel" | null>(null);
  const calc = shu.calculations.find((c) => c.id === id);

  useEffect(() => {
    if (!calc) return;
    if (shu.allocationsCalculationId !== calc.id) {
      void dispatch(fetchShuAllocations(calc.id));
    }
    if (shu.recipientsCalculationId !== calc.id) {
      void dispatch(fetchShuRecipients(calc.id));
    }
    if (shu.schemeComponentsSchemeId !== calc.schemeId) {
      void dispatch(fetchShuSchemeComponents(calc.schemeId));
    }
    if (shu.recipientsCalculationId !== calc.id) return;
    (Array.isArray(shu.recipients) ? shu.recipients : [])
      .filter((recipient) => recipient.calculationId === calc.id)
      .forEach((recipient) => {
        void dispatch(fetchShuRecipientDetails(recipient.id));
      });
  }, [
    calc,
    dispatch,
    shu.allocationsCalculationId,
    shu.recipients,
    shu.recipientsCalculationId,
    shu.schemeComponentsSchemeId,
  ]);

  if (!calc) return <EmptyState title="Perhitungan Tidak Ditemukan" action={<Link to={ROUTES.admin.shu.perhitungan.root} className="text-[#09A46E] font-semibold text-sm">← Daftar perhitungan</Link>} />;

  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];
  const safeSchemes = Array.isArray(shu.schemes) ? shu.schemes : [];
  const safeAllocations = Array.isArray(shu.allocations) ? shu.allocations : [];
  const safeRecipients = Array.isArray(shu.recipients) ? shu.recipients : [];
  const safeSchemeComponents = Array.isArray(shu.schemeComponents) ? shu.schemeComponents : [];
  const safeRecipientDetails = Array.isArray(shu.recipientDetails) ? shu.recipientDetails : [];

  const period = safePeriods.find((p) => String(p.id) === String(calc.shuPeriodId));
  const scheme = safeSchemes.find((s) => String(s.id) === String(calc.schemeId));
  const allocs = safeAllocations.filter((a) => String(a.calculationId) === String(calc.id));
  const recipients = safeRecipients.filter((r) => String(r.calculationId) === String(calc.id));
  const comp = (cid: string) => safeSchemeComponents.find((c) => String(c.id) === String(cid));
  const depth = (cid: string): number => { const c = comp(cid); return c?.parentComponentId ? 1 + depth(c.parentComponentId) : 0; };
  const anggota = recipients.filter((r) => r.recipientType === "MEMBER");
  const compShare = (rid: string, cid: string) => safeRecipientDetails.find((x) => String(x.recipientResultId) === String(rid) && String(x.schemeComponentId) === String(cid))?.shuAmount ?? 0;
  const anggotaLeaves = safeSchemeComponents.filter((c) => String(c.schemeId) === String(calc.schemeId) && c.recipientType === "MEMBER" && c.parentComponentId);
  const canCalc = can("shu.manage");
  const open = !["APPROVED", "CANCELLED"].includes(calc.status);

  return (
    <div className="space-y-6">
      <PageHeader title={`Perhitungan SHU ${period?.fiscalYear} — versi ${calc.version}`} description={`Skema ${scheme?.name ?? "-"} • dihitung oleh ${calc.calculatedBy}${calc.reviewedBy ? ` • ditinjau ${calc.reviewedBy}` : ""}${calc.approvedBy ? ` • disetujui ${calc.approvedBy}` : ""}`}
        actions={<><Link to={ROUTES.admin.shu.perhitungan.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar</Link><StatusBadge status={calc.status} size="md" />
          {canCalc && calc.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => setDialog("review")}>Tandai Ditinjau</Button>}
          {can("shu.approve") && calc.status === "REVIEWED" && <Button size="sm" onClick={() => setDialog("approve")}>Setujui & Jurnalkan</Button>}
          {canCalc && open && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}</>} />
      {notice}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="SHU Sebelum Pajak" value={rp(calc.operatingSurplusBeforeTax)} />
        <StatCard label="Pajak / Penyesuaian" value={rp(calc.taxesAndAdjustments)} />
        <StatCard label="Dasar Pembagian" value={rp(calc.distributionBasis)} variant="highlight" />
        <StatCard label="Total Teralokasi" value={rp(calc.totalAllocated)} subValue={calc.allocationDifference === 0 ? "tidak ada selisih" : `selisih ${rp(calc.allocationDifference)}`} />
      </div>
      {calc.notes && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">{calc.notes}</div>}

      <Card title="Alokasi per Komponen">
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Komponen</th><th className="text-right font-medium">%</th><th className="text-right font-medium">Basis</th><th className="text-right font-medium">Alokasi</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">{allocs.map((a) => { const c = comp(a.schemeComponentId); return (<tr key={a.id}><td className="py-2.5" style={{ paddingLeft: depth(a.schemeComponentId) * 20 }}><span className="font-mono text-[#09A46E] font-semibold mr-2">{c?.code}</span>{c?.name}</td><td className="text-right tabular-nums">{a.percentageSnapshot}%</td><td className="text-right tabular-nums text-[#526158]">{rp(a.basisAmount)}</td><td className="text-right tabular-nums font-bold">{rp(a.allocatedAmount)}</td></tr>); })}</tbody>
        </table></div>
      </Card>

      <Card title="Hak SHU Anggota" description="Bruto = jumlah komponen; potongan sesuai aturan aktif; hak bersih = bruto − potongan.">
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Anggota</th>{anggotaLeaves.map((c) => <th key={c.id} className="text-right font-medium">{c.name.replace("SHU Atas ", "")}</th>)}<th className="text-right font-medium">Bruto</th><th className="text-right font-medium">Potongan</th><th className="text-right font-medium">Bersih</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">{anggota.map((r) => (<tr key={r.id}><td className="py-2.5 font-semibold text-[#17211C]">{r.nameSnapshot}</td>{anggotaLeaves.map((c) => <td key={c.id} className="text-right tabular-nums">{rp(compShare(r.id, c.id))}</td>)}<td className="text-right tabular-nums font-semibold">{rp(r.grossShu)}</td><td className="text-right tabular-nums text-rose-700">{rp(r.totalDeductions)}</td><td className="text-right tabular-nums font-bold">{rp(r.netShu)}</td></tr>))}</tbody>
          <tfoot><tr className="font-bold border-t border-[#DCE3DE]"><td className="pt-3">Total</td>{anggotaLeaves.map((c) => <td key={c.id} className="pt-3 text-right tabular-nums">{rp(anggota.reduce((s, r) => s + compShare(r.id, c.id), 0))}</td>)}<td className="pt-3 text-right tabular-nums">{rp(anggota.reduce((s, r) => s + r.grossShu, 0))}</td><td className="pt-3 text-right tabular-nums">{rp(anggota.reduce((s, r) => s + r.totalDeductions, 0))}</td><td className="pt-3 text-right tabular-nums">{rp(anggota.reduce((s, r) => s + r.netShu, 0))}</td></tr></tfoot>
        </table></div>
      </Card>

      <Card title="Pengurus, Pengawas, Karyawan & Dana">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs">{recipients.filter((r) => r.recipientType !== "MEMBER").map((r) => (<div key={r.id} className="flex justify-between py-1.5 border-b border-[#F0F3EF]"><span>{r.nameSnapshot} <span className="text-[10px] text-[#7A857F]">({r.recipientType === "FUND" ? "dana" : r.recipientType.toLowerCase()})</span></span><span className="tabular-nums font-semibold">{rp(r.grossShu)}</span></div>))}</div>
      </Card>

      <ConfirmModal isOpen={dialog === "review"} onClose={() => setDialog(null)} title="Tandai Ditinjau" message="Peninjau memeriksa dasar pembagian, skema, basis anggota, dan potongan." confirmLabel="Tandai Ditinjau" onConfirm={async () => { try { await dispatch(reviewShuCalculation({ id: calc.id })).unwrap(); notify("Perhitungan ditinjau."); } catch (error) { return typeof error === "string" ? error : "Gagal meninjau perhitungan."; } }} />
      <ConfirmModal isOpen={dialog === "approve"} onClose={() => setDialog(null)} title="Setujui Perhitungan SHU" message="Menyetujui akan memposting jurnal penutup (pendapatan & beban → SHU berjalan → hutang hak SHU, hutang pajak, dana & cadangan) dan menetapkan hak penerima. Tidak dapat diulang." confirmLabel="Setujui & Jurnalkan" onConfirm={async () => { try { await dispatch(approveShuCalculation({ id: calc.id })).unwrap(); notify("Perhitungan disetujui dan jurnal penutup diposting."); } catch (error) { return typeof error === "string" ? error : "Gagal menyetujui perhitungan."; } }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} danger title="Batalkan Perhitungan" message="Draf perhitungan ini dibatalkan." confirmLabel="Batalkan" onConfirm={async () => { try { await dispatch(cancelShuCalculation(calc.id)).unwrap(); notify("Perhitungan dibatalkan."); } catch (error) { return typeof error === "string" ? error : "Gagal membatalkan perhitungan."; } }} />
    </div>
  );
}
