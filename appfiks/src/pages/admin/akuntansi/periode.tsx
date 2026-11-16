import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { AkuntansiPeriod } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { closeAkuntansiPeriod, createAkuntansiPeriod, reopenAkuntansiPeriod, updateAkuntansiPeriod } from "@/store/slices/akuntansiSlice";

type Action = { kind: "close" | "lock" | "reopen"; period: AkuntansiPeriod };

export default function AdminAkuntansiPeriodePage() {
  const { akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<{ id?: string; name: string; startDate: string; endDate: string } | null>(null);
  const [error, setError] = useState("");
  const [action, setAction] = useState<Action | null>(null);

  const safePeriods = Array.isArray(akuntansi.periods) ? akuntansi.periods : [];
  const safeJournals = Array.isArray(akuntansi.journals) ? akuntansi.journals : [];

  const rows = safePeriods.slice().sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));
  const count = (id: string) => safeJournals.filter((j) => String(j.accountingPeriodId) === String(id) && j.status === "POSTED").length;

  const columns: Column<AkuntansiPeriod>[] = [
    { key: "n", header: "Periode", render: (p) => <span className="font-semibold text-[#17211C]">{p.name}</span> },
    { key: "r", header: "Rentang", render: (p) => `${fmtDate(p.startDate)} – ${fmtDate(p.endDate)}` },
    { key: "j", header: "Jurnal Diposting", align: "right", render: (p) => count(p.id) },
    { key: "s", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "c", header: "Ditutup Oleh", render: (p) => (p.closedBy ? `${p.closedBy} (${fmtDate(p.closedAt)})` : "-") },
    ...(canEdit ? [{ key: "a", header: "Aksi", align: "right" as const, render: (p: AkuntansiPeriod) => (
      <div className="flex justify-end gap-3 font-semibold">
        {p.status === "OPEN" && <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: p.id, name: p.name, startDate: p.startDate, endDate: p.endDate }); }}>Ubah</button>}
        {p.status === "OPEN" && <button type="button" className="text-amber-700 hover:underline cursor-pointer" onClick={() => setAction({ kind: "close", period: p })}>Tutup</button>}
        {p.status === "CLOSED" && <button type="button" className="text-[#09A46E] hover:underline cursor-pointer" onClick={() => setAction({ kind: "reopen", period: p })}>Buka Kembali</button>}
        {p.status === "CLOSED" && <button type="button" className="text-rose-700 hover:underline cursor-pointer" onClick={() => setAction({ kind: "lock", period: p })}>Kunci</button>}
      </div>
    ) }] : []),
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const { id, ...data } = form;
      const period = id
        ? await dispatch(updateAkuntansiPeriod({ id, data })).unwrap()
        : await dispatch(createAkuntansiPeriod(data)).unwrap();
      notify(`Periode ${period.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan periode.");
    }
  };

  const confirm = async () => {
    if (!action) return;
    try {
      if (action.kind === "reopen") await dispatch(reopenAkuntansiPeriod(action.period.id)).unwrap();
      else await dispatch(closeAkuntansiPeriod({ id: action.period.id, lock: action.kind === "lock" })).unwrap();
      notify(`Periode ${action.period.name} diperbarui.`);
    } catch (error) {
      return typeof error === "string" ? error : "Gagal memperbarui periode.";
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Periode Akuntansi" description="Jurnal hanya dapat diposting pada periode berstatus Terbuka. Periode yang dikunci tidak dapat dibuka kembali."
        actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm({ name: "", startDate: "", endDate: "" }); }} className="flex items-center gap-1.5"><IconPlus size={16} />Periode Baru</Button>} />
      {notice}
      <Card><DataTable rows={rows} columns={columns} rowKey={(p) => p.id} /></Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Periode" : "Periode Baru"} maxWidth="sm">
        {form && (
          <div className="space-y-3 text-xs">
            <Field label="Nama Periode"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tahun Buku 2027" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mulai"><TextInput type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
              <Field label="Selesai"><TextInput type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
            </div>
            <FormError message={error} />
            <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={!!action}
        onClose={() => setAction(null)}
        danger={action?.kind === "lock"}
        title={action?.kind === "close" ? "Tutup Periode" : action?.kind === "lock" ? "Kunci Periode" : "Buka Kembali Periode"}
        message={action?.kind === "close"
          ? `Menutup ${action.period.name} menghentikan posting jurnal baru. Pastikan tidak ada jurnal draf dan neraca saldo seimbang.`
          : action?.kind === "lock" ? `Mengunci ${action?.period.name} bersifat permanen: tidak dapat dibuka kembali.` : `Membuka kembali ${action?.period.name} memungkinkan perubahan jurnal.`}
        onConfirm={confirm}
      />
    </div>
  );
}
