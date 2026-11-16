import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import Tabs from "@/components/common/Tabs";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { naturalBalance, totalsByAccount } from "@/services/accountingEngine";
import { rp } from "@/utils/format";
import type { AkuntansiAccount, AccountType } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { saveAkuntansiAccount, fetchAkuntansiAccounts } from "@/store/slices/akuntansiSlice";

const TYPE_LABEL: Record<AccountType, string> = { ASSET: "Aset", LIABILITY: "Kewajiban", EQUITY: "Ekuitas", REVENUE: "Pendapatan", EXPENSE: "Beban" };
const blank = (): Omit<AkuntansiAccount, "id"> & { id?: string } => ({
  code: "", name: "", type: "ASSET", group: "", normalBalance: "DEBIT", reportPosition: "BALANCE_SHEET", isActive: true,
});

export default function AdminAkuntansiAkunPage() {
  const { akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [filter, setFilter] = useState<"ALL" | AccountType>("ALL");
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const safeJournals = Array.isArray(akuntansi.journals) ? akuntansi.journals : [];
  const safeAccounts = Array.isArray(akuntansi.accounts) ? akuntansi.accounts : [];

  const totals = totalsByAccount(safeJournals);
  const rows = safeAccounts.filter((a) => filter === "ALL" || a.type === filter).sort((a, b) => a.code.localeCompare(b.code));

  const columns: Column<AkuntansiAccount>[] = [
    { key: "code", header: "Kode", render: (a) => <span className="font-mono font-semibold text-[#09A46E]">{a.code}</span> },
    { key: "name", header: "Nama Akun", render: (a) => <span className="font-semibold text-[#17211C]">{a.name}</span> },
    { key: "type", header: "Jenis", render: (a) => <Badge variant="neutral" size="sm">{TYPE_LABEL[a.type]}</Badge> },
    { key: "group", header: "Kelompok", render: (a) => a.group },
    { key: "normal", header: "Saldo Normal", render: (a) => (a.normalBalance === "DEBIT" ? "Debit" : "Kredit") },
    { key: "bal", header: "Saldo", align: "right", render: (a) => <span className="tabular-nums font-semibold">{rp(naturalBalance(a, totals.get(a.id)))}</span> },
    { key: "st", header: "Status", render: (a) => <Badge variant={a.isActive ? "success" : "neutral"} size="sm">{a.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canEdit ? [{ key: "act", header: "", align: "right" as const, render: (a: AkuntansiAccount) => (
      <button type="button" onClick={() => { setError(""); setForm({ ...a }); }} className="text-[#09A46E] font-semibold hover:underline cursor-pointer">Ubah</button>
    ) }] : []),
  ];

  const save = async () => {
    if (!form || isSaving) return;
    setIsSaving(true);
    setError("");
    try {
      const account = await dispatch(saveAkuntansiAccount(form)).unwrap();
      notify(`Akun ${account.code} ${account.name} disimpan.`);
      setForm(null);
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "Gagal menyimpan akun.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bagan Akun"
        description="Daftar akun buku besar. Akun yang sudah dipakai jurnal tidak boleh diubah jenis/saldo normalnya."
        actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Akun</Button>}
      />
      {notice}
      <Card actions={<Tabs value={filter} onChange={setFilter} tabs={[{ id: "ALL", label: "Semua" }, ...(Object.keys(TYPE_LABEL) as AccountType[]).map((t) => ({ id: t, label: TYPE_LABEL[t] }))]} />}>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(a) => a.id}
          searchText={(a) => `${a.code} ${a.name} ${a.group}`}
          searchPlaceholder="Cari kode / nama akun..."
          pageSize={20}
          onRefresh={async () => {
            await dispatch(fetchAkuntansiAccounts());
          }}
          loading={akuntansi.loadingAccounts}
        />
      </Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Akun" : "Tambah Akun"}>
        {form && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kode" hint="3-6 digit angka"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
              <Field label="Jenis">
                <SelectInput value={form.type} onChange={(e) => {
                  const type = e.target.value as AccountType;
                  setForm({ ...form, type, normalBalance: type === "ASSET" || type === "EXPENSE" ? "DEBIT" : "CREDIT", reportPosition: type === "REVENUE" || type === "EXPENSE" ? "PHU" : "BALANCE_SHEET" });
                }}>
                  {(Object.keys(TYPE_LABEL) as AccountType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                </SelectInput>
              </Field>
            </div>
            <Field label="Nama Akun"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Kelompok"><TextInput value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} placeholder="mis. Kas & Bank" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Saldo Normal">
                <SelectInput value={form.normalBalance} onChange={(e) => setForm({ ...form, normalBalance: e.target.value as "DEBIT" | "CREDIT" })}>
                  <option value="DEBIT">Debit</option><option value="CREDIT">Kredit</option>
                </SelectInput>
              </Field>
              <Field label="Muncul di Laporan">
                <SelectInput value={form.reportPosition} onChange={(e) => setForm({ ...form, reportPosition: e.target.value as AkuntansiAccount["reportPosition"] })}>
                  <option value="BALANCE_SHEET">Neraca</option><option value="PHU">PHU</option><option value="RELATED">Terkait</option>
                </SelectInput>
              </Field>
            </div>
            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Akun aktif
            </label>
            <FormError message={error} />
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => setForm(null)} disabled={isSaving}>Batal</Button>
              <Button size="sm" onClick={save} disabled={isSaving} loading={isSaving} loadingText="Menyimpan...">Simpan</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
