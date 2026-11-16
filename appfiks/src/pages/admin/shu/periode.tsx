import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, todayStr } from "@/utils/format";
import type { ShuPeriod } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { closeShuPeriod, createShuPeriod } from "@/store/slices/shuSlice";

export default function AdminShuPeriodePage() {
  const { shu, akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("shu.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(false);
  const [apId, setApId] = useState("");
  const [error, setError] = useState("");
  const [close, setClose] = useState<ShuPeriod | null>(null);
  const [meet, setMeet] = useState({ number: "", date: todayStr() });
  const [meetError, setMeetError] = useState("");
  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];
  const safeAkuntansiPeriods = Array.isArray(akuntansi.periods) ? akuntansi.periods : [];
  const available = safeAkuntansiPeriods.filter((p) => !safePeriods.some((s) => String(s.accountingPeriodId) === String(p.id)));

  const columns: Column<ShuPeriod>[] = [
    { key: "y", header: "Tahun Buku", render: (p) => <span className="font-semibold text-[#17211C]">SHU {p.fiscalYear}</span> },
    { key: "r", header: "Rentang", render: (p) => `${fmtDate(p.startDate)} – ${fmtDate(p.endDate)}` },
    { key: "s", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "k", header: "Keputusan Rapat", render: (p) => (p.meetingDecisionNumber ? `${p.meetingDecisionNumber} (${fmtDate(p.decisionDate)})` : "-") },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (p: ShuPeriod) => p.status === "APPROVED" ? <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => { setMeetError(""); setClose(p); }}>Tutup Periode</button> : null }] : []),
  ];

  const create = async () => {
    setError("");
    try {
      const period = await dispatch(createShuPeriod(apId)).unwrap();
      notify(`Periode SHU ${period.fiscalYear} dibuka.`);
      setOpen(false);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal membuka periode SHU.");
    }
  };
  const doClose = async () => {
    if (!close) return;
    if (!meet.number.trim()) return setMeetError("Nomor keputusan rapat wajib diisi.");
    setMeetError("");
    try {
      await dispatch(closeShuPeriod({ id: close.id, meeting: meet })).unwrap();
      notify("Periode SHU ditutup.");
      setClose(null);
    } catch (error) {
      setMeetError(typeof error === "string" ? error : "Gagal menutup periode SHU.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Periode SHU" description="Satu periode SHU per tahun buku. Status berjalan otomatis: Terbuka → Dihitung → Menunggu Persetujuan → Disetujui → Ditutup." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setApId(available[0]?.id ?? ""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Buka Periode SHU</Button>} />
      {notice}
      <Card><DataTable rows={safePeriods.slice().sort((a, b) => b.fiscalYear - a.fiscalYear)} columns={columns} rowKey={(p) => p.id} /></Card>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Buka Periode SHU" maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Periode Akuntansi"><SelectInput value={apId} onChange={(e) => setApId(e.target.value)}><option value="">Pilih...</option>{available.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</SelectInput></Field>
          {available.length === 0 && <p className="text-amber-700">Semua periode akuntansi sudah memiliki periode SHU.</p>}
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Batal</Button><Button size="sm" onClick={create}>Buka</Button></div>
        </div>
      </Modal>
      <Modal isOpen={!!close} onClose={() => setClose(null)} title="Tutup Periode SHU" subtitle="Semua hak penerima harus sudah lunas dibayar." maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="No. Keputusan Rapat Anggota"><TextInput value={meet.number} onChange={(e) => setMeet({ ...meet, number: e.target.value })} placeholder="RAT/2027/01" /></Field>
          <Field label="Tanggal Keputusan"><TextInput type="date" value={meet.date} onChange={(e) => setMeet({ ...meet, date: e.target.value })} /></Field>
          <FormError message={meetError} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setClose(null)}>Batal</Button><Button size="sm" onClick={doClose}>Tutup Periode</Button></div>
        </div>
      </Modal>
    </div>
  );
}
