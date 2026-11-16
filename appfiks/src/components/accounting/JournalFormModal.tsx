import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, SelectInput, TextInput, inputCls } from "@/components/common/Field";
import { useModules } from "@/context/ModulesContext";
import { validateJournalLines } from "@/services/accountingEngine";
import { rp, todayStr } from "@/utils/format";
import type { GeneralJournal } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import {
  createGeneralJournal,
  updateGeneralJournal,
} from "@/store/slices/akuntansiSlice";

type Line = { accountingAccountId: string; debit: number; credit: number; description: string };
const emptyLine = (): Line => ({ accountingAccountId: "", debit: 0, credit: 0, description: "" });

const TYPES: Array<{ id: GeneralJournal["type"]; label: string }> = [
  { id: "TRANSACTION", label: "Transaksi" },
  { id: "ADJUSTMENT", label: "Penyesuaian" },
  { id: "CORRECTION", label: "Koreksi" },
];

type JournalFormModalProps = {
  isOpen: boolean;
  onClose: () => void;
  journal?: GeneralJournal;
  onSaved?: (journal: GeneralJournal) => void;
};

export default function JournalFormModal(props: JournalFormModalProps) {
  return <JournalFormModalContent key={`${props.isOpen}:${props.journal?.id ?? "new"}`} {...props} />;
}

function JournalFormModalContent({
  isOpen,
  onClose,
  journal,
  onSaved,
}: JournalFormModalProps) {
  const { akuntansi, actor } = useModules();
  const dispatch = useAppDispatch();
  const [date, setDate] = useState(journal?.date ?? todayStr());
  const [type, setType] = useState<GeneralJournal["type"]>(journal?.type ?? "TRANSACTION");
  const [description, setDescription] = useState(journal?.description ?? "");
  const [lines, setLines] = useState<Line[]>(() => journal
    ? journal.lines.map((line) => ({
        accountingAccountId: line.accountingAccountId,
        debit: line.debit,
        credit: line.credit,
        description: line.description ?? "",
      }))
    : [emptyLine(), emptyLine()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const check = validateJournalLines(lines);
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const save = async () => {
    if (!check.balanced) {
      setError(check.messages[0] ?? "Jurnal belum seimbang.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const journalLines = lines.map((line) => ({
        ...line,
        description: line.description || undefined,
      }));
      const savedJournal = journal
        ? await dispatch(updateGeneralJournal({
            id: journal.id,
            data: { date, type, description, lines: journalLines },
          })).unwrap()
        : await (() => {
            const period = akuntansi.periods.find(
              (item) => item.status === "OPEN" && date >= item.startDate && date <= item.endDate,
            );
            if (!period) throw new Error("Tidak ada periode akuntansi OPEN untuk tanggal jurnal.");
            return dispatch(createGeneralJournal({
              accountingPeriodId: period.id,
              date,
              type,
              description,
              createdBy: actor.name,
              lines: journalLines,
            })).unwrap();
          })();
      onSaved?.(savedJournal);
      onClose();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : caught instanceof Error ? caught.message : "Gagal menyimpan jurnal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl" title={journal ? `Ubah Draf ${journal.number}` : "Jurnal Umum Baru"} subtitle="Disimpan sebagai DRAF; posting dilakukan terpisah setelah diperiksa.">
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Tanggal"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Jenis">
            <SelectInput value={type} onChange={(e) => setType(e.target.value as GeneralJournal["type"])}>
              {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </SelectInput>
          </Field>
          <Field label="Uraian"><TextInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Uraian jurnal" /></Field>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[#7A857F] uppercase tracking-wider text-[10px]">
                <th className="text-left pb-2 pr-2 font-medium">Akun</th>
                <th className="text-left pb-2 pr-2 font-medium">Keterangan</th>
                <th className="text-right pb-2 pr-2 font-medium w-36">Debit</th>
                <th className="text-right pb-2 pr-2 font-medium w-36">Kredit</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i} className="align-top">
                  <td className="pr-2 pb-2 min-w-48">
                    <select value={l.accountingAccountId} onChange={(e) => setLine(i, { accountingAccountId: e.target.value })} className={inputCls}>
                      <option value="">Pilih akun...</option>
                      {akuntansi.accounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                    </select>
                  </td>
                  <td className="pr-2 pb-2"><TextInput value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} /></td>
                  <td className="pr-2 pb-2"><MoneyInput value={l.debit} onChange={(n) => setLine(i, { debit: n, credit: n ? 0 : l.credit })} /></td>
                  <td className="pr-2 pb-2"><MoneyInput value={l.credit} onChange={(n) => setLine(i, { credit: n, debit: n ? 0 : l.debit })} /></td>
                  <td className="pb-2">
                    {lines.length > 2 && (
                      <button type="button" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))} className="text-rose-600 cursor-pointer px-1" aria-label="Hapus baris">✕</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold text-[#17211C]">
                <td colSpan={2} className="pt-2">
                  <button type="button" onClick={() => setLines((ls) => [...ls, emptyLine()])} className="text-[#09A46E] font-semibold cursor-pointer hover:underline">+ Tambah baris</button>
                </td>
                <td className="pt-2 text-right pr-2 tabular-nums">{rp(check.totalDebit)}</td>
                <td className="pt-2 text-right pr-2 tabular-nums">{rp(check.totalCredit)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        <div className={`p-2.5 rounded-xl border text-[11px] font-semibold ${check.balanced ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
          {check.balanced ? "Jurnal seimbang." : check.messages[0]}
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>Batal</Button>
          <Button size="sm" onClick={save} disabled={saving} loading={saving} loadingText="Menyimpan...">Simpan Draf</Button>
        </div>
      </div>
    </Modal>
  );
}
