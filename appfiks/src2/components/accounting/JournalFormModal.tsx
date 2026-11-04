import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, SelectInput, TextInput, inputCls } from "@/components/common/Field";
import { useModules } from "@/context/ModulesContext";
import { validateJournalLines } from "@/services/accountingEngine";
import { rp, todayStr } from "@/utils/format";
import type { GeneralJournal } from "@/types/cooperative-modules";

type Line = { accountingAccountId: string; debit: number; credit: number; description: string };
const emptyLine = (): Line => ({ accountingAccountId: "", debit: 0, credit: 0, description: "" });

const TYPES: Array<{ id: GeneralJournal["type"]; label: string }> = [
  { id: "TRANSACTION", label: "Transaksi" },
  { id: "ADJUSTMENT", label: "Penyesuaian" },
  { id: "CORRECTION", label: "Koreksi" },
];

export default function JournalFormModal({
  isOpen,
  onClose,
  journal,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** Bila diisi: mengubah draf yang ada. */
  journal?: GeneralJournal;
  onSaved?: (journal: GeneralJournal) => void;
}) {
  const { accounting, ops } = useModules();
  const [date, setDate] = useState(todayStr());
  const [type, setType] = useState<GeneralJournal["type"]>("TRANSACTION");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (journal) {
      setDate(journal.date);
      setType(journal.type);
      setDescription(journal.description);
      setLines(journal.lines.map((l) => ({ accountingAccountId: l.accountingAccountId, debit: l.debit, credit: l.credit, description: l.description ?? "" })));
    } else {
      setDate(todayStr());
      setType("TRANSACTION");
      setDescription("");
      setLines([emptyLine(), emptyLine()]);
    }
  }, [isOpen, journal]);

  const check = validateJournalLines(lines);
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const save = () => {
    const r = ops.accounting.saveJournalDraft({ id: journal?.id, date, type, description, lines });
    if (!r.ok) return setError(r.message);
    onSaved?.(r.data);
    onClose();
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
                      {accounting.accounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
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
                  <button type="button" onClick={() => setLines((ls) => [...ls, emptyLine()])} className="text-[#0B6B4F] font-semibold cursor-pointer hover:underline">+ Tambah baris</button>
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
          <Button variant="secondary" size="sm" onClick={onClose}>Batal</Button>
          <Button size="sm" onClick={save}>Simpan Draf</Button>
        </div>
      </div>
    </Modal>
  );
}
