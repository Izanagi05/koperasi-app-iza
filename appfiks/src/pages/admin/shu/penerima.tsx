import { useEffect, useState } from "react";
import { useShuCalc } from "@/hooks/useShuCalc";
import { Modal } from "@/components/ui/Modal";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Tabs from "@/components/common/Tabs";
import CalcSelect from "@/components/shu/CalcSelect";
import { paidAmount } from "@/services/ops/shuOps";
import { rp } from "@/utils/format";
import type { ShuRecipient } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import {
  fetchShuDeductions,
  fetchShuPayments,
  fetchShuRecipientDetails,
} from "@/store/slices/shuSlice";

export default function AdminShuPenerimaPage() {
  const { shu, calc, recipients, setId } = useShuCalc();
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<"MEMBER" | "STAFF" | "FUND">("MEMBER");
  const [detail, setDetail] = useState<ShuRecipient | null>(null);

  useEffect(() => {
    if (!detail) return;
    if (shu.recipientDetailsRecipientId !== detail.id) {
      void dispatch(fetchShuRecipientDetails(detail.id));
    }
    if (shu.deductionsRecipientId !== detail.id) {
      void dispatch(fetchShuDeductions(detail.id));
    }
    if (shu.paymentsRecipientId !== detail.id) {
      void dispatch(fetchShuPayments(detail.id));
    }
  }, [
    detail,
    dispatch,
    shu.deductionsRecipientId,
    shu.paymentsRecipientId,
    shu.recipientDetailsRecipientId,
  ]);

  const rows = recipients.filter((r) => (tab === "MEMBER" ? r.recipientType === "MEMBER" : tab === "FUND" ? r.recipientType === "FUND" : !["MEMBER", "FUND"].includes(r.recipientType)));
  const columns: Column<ShuRecipient>[] = [
    { key: "n", header: "Penerima", render: (r) => <span className="font-semibold text-[#17211C]">{r.nameSnapshot}</span> },
    { key: "t", header: "Jenis", render: (r) => r.recipientType },
    { key: "g", header: "Bruto", align: "right", render: (r) => <span className="tabular-nums">{rp(r.grossShu)}</span> },
    { key: "d", header: "Potongan", align: "right", render: (r) => (r.totalDeductions ? <span className="tabular-nums text-rose-700">{rp(r.totalDeductions)}</span> : "-") },
    { key: "n2", header: "Bersih", align: "right", render: (r) => <span className="tabular-nums font-bold">{rp(r.netShu)}</span> },
    ...(tab !== "FUND" ? [{ key: "p", header: "Dibayar", align: "right" as const, render: (r: ShuRecipient) => rp(paidAmount(shu.payments, r.id)) }, { key: "s", header: "Status", render: (r: ShuRecipient) => <StatusBadge status={r.paymentStatus} /> }] : []),
  ];

  const comps = detail ? shu.recipientDetails.filter((c) => c.recipientResultId === detail.id) : [];
  const dedu = detail ? shu.deductions.filter((d) => d.recipientResultId === detail.id) : [];
  const pays = detail ? shu.payments.filter((p) => p.recipientResultId === detail.id) : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Penerima SHU" description="Hak bruto, potongan, hak bersih, pembayaran, dan sisa hak adalah informasi yang berbeda." actions={shu.calculations.length > 0 && <CalcSelect calculations={shu.calculations} periods={shu.periods} value={calc?.id} onChange={setId} />} />
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "MEMBER", label: "Anggota" }, { id: "STAFF", label: "Pengurus/Pengawas/Karyawan" }, { id: "FUND", label: "Dana" }]} />}>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} searchText={(r) => r.nameSnapshot} onRowClick={setDetail} emptyTitle="Belum Ada Penerima" />
      </Card>
      <Modal isOpen={!!detail} onClose={() => setDetail(null)} title={detail?.nameSnapshot ?? ""} subtitle="Rincian hak SHU" maxWidth="md">
        {detail && (<div className="space-y-4 text-xs">
          {detail.recipientType === "MEMBER" && <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]"><div>Simpanan pokok: <b>{rp(detail.basicSavingsSnapshot)}</b></div><div>Simpanan wajib: <b>{rp(detail.mandatorySavingsSnapshot)}</b></div><div>Jasa pinjaman: <b>{rp(detail.loanServiceSnapshot)}</b></div><div>Pembelian: <b>{rp(detail.purchasesSnapshot)}</b></div><div>Sisa hutang pokok: <b>{rp(detail.remainingDebtSnapshot)}</b></div></div>}
          <div><div className="font-bold mb-1">Komponen</div>{comps.map((c) => { const k = shu.schemeComponents.find((x) => x.id === c.schemeComponentId); return (<div key={c.id} className="flex justify-between py-1 border-b border-[#F0F3EF]"><span>{k?.name}{c.collectiveBasisAmount > 1 && <span className="text-[#7A857F]"> ({rp(c.recipientBasisAmount)} / {rp(c.collectiveBasisAmount)})</span>}</span><span className="tabular-nums font-semibold">{rp(c.shuAmount)}</span></div>); })}</div>
          {dedu.length > 0 && <div><div className="font-bold mb-1">Potongan</div>{dedu.map((d) => (<div key={d.id} className="flex justify-between py-1 border-b border-[#F0F3EF]"><span>{d.notes} <StatusBadge status={d.status} /></span><span className="tabular-nums text-rose-700 font-semibold">−{rp(d.deductionAmount)}</span></div>))}</div>}
          <div className="flex justify-between font-bold text-sm border-t border-[#DCE3DE] pt-2"><span>Hak bersih</span><span>{rp(detail.netShu)}</span></div>
          {pays.length > 0 && <div><div className="font-bold mb-1">Pembayaran</div>{pays.map((p) => (<div key={p.id} className="flex justify-between py-1"><span>{p.paymentDate} • {p.method}</span><span className="tabular-nums font-semibold">{rp(p.amount)}</span></div>))}<div className="flex justify-between font-bold pt-1"><span>Sisa belum dibayar</span><span>{rp(detail.netShu - paidAmount(shu.payments, detail.id))}</span></div></div>}
        </div>)}
      </Modal>
    </div>
  );
}
