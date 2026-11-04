import { useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp } from "@/utils/format";
import type { CashBankAccount, FinanceTransaction } from "@/types/cooperative-modules";

const blank = (): Omit<CashBankAccount, "id"> & { id?: string } => ({ name: "", type: "CASH", accountingAccountId: "1101", isActive: true });

export default function AdminKeuanganKasBankPage() {
  const { finance, accounting, ops, can } = useModules();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string>(finance.accounts[0]?.id ?? "");

  const total = finance.accounts.reduce((s, a) => s + cashBalance(finance.transactions, a.id), 0);
  const recent = finance.transactions.filter((t) => t.cashBankAccountId === selected && t.status === "POSTED").slice(0, 25);

  const columns: Column<CashBankAccount>[] = [
    { key: "n", header: "Akun", render: (a) => <div><div className="font-semibold text-[#17211C]">{a.name}</div>{a.accountNumber && <div className="text-[10px] text-[#7A857F]">{a.bankName} • {a.accountNumber}</div>}</div> },
    { key: "t", header: "Jenis", render: (a) => <Badge variant={a.type === "BANK" ? "info" : "neutral"} size="sm">{a.type === "BANK" ? "Bank" : "Kas Tunai"}</Badge> },
    { key: "c", header: "Akun Akuntansi", render: (a) => { const x = accounting.accounts.find((y) => y.id === a.accountingAccountId); return x ? `${x.code} ${x.name}` : "-"; } },
    { key: "b", header: "Saldo", align: "right", render: (a) => <span className="tabular-nums font-bold">{rp(cashBalance(finance.transactions, a.id))}</span> },
    { key: "s", header: "Status", render: (a) => <Badge variant={a.isActive ? "success" : "neutral"} size="sm">{a.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    { key: "x", header: "", align: "right", render: (a) => (<div className="flex justify-end gap-3 font-semibold"><button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => setSelected(a.id)}>Mutasi</button>{canEdit && <button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...a }); }}>Ubah</button>}</div>) },
  ];

  const txCols: Column<FinanceTransaction>[] = [
    { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
    { key: "u", header: "Uraian", render: (t) => t.description },
    { key: "m", header: "Masuk", align: "right", render: (t) => (t.direction === "INCOME" ? <span className="tabular-nums text-emerald-700 font-semibold">{rp(t.amount)}</span> : "") },
    { key: "k", header: "Keluar", align: "right", render: (t) => (t.direction === "EXPENSE" ? <span className="tabular-nums text-rose-700 font-semibold">{rp(t.amount)}</span> : "") },
  ];

  const save = () => {
    if (!form) return;
    const r = ops.finance.saveCashBankAccount(form);
    if (!r.ok) return setError(r.message);
    notify(`Akun ${r.data.name} disimpan.`);
    setForm(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kas & Bank" description="Saldo dihitung dari transaksi yang sudah diposting." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Akun</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Kas & Bank" value={rp(total)} variant="highlight" />
        {finance.accounts.slice(0, 2).map((a) => <StatCard key={a.id} label={a.name} value={rp(cashBalance(finance.transactions, a.id))} />)}
      </div>
      <Card title="Daftar Akun"><DataTable rows={finance.accounts} columns={columns} rowKey={(a) => a.id} /></Card>
      <Card title={`Mutasi Terakhir — ${finance.accounts.find((a) => a.id === selected)?.name ?? ""}`}><DataTable rows={recent} columns={txCols} rowKey={(t) => t.id} pageSize={10} emptyTitle="Belum Ada Mutasi" /></Card>

      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Akun Kas/Bank" : "Tambah Akun Kas/Bank"} maxWidth="md">
        {form && (
          <div className="space-y-3 text-xs">
            <Field label="Nama"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jenis"><SelectInput value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "CASH" | "BANK", accountingAccountId: e.target.value === "BANK" ? "1102" : "1101" })}><option value="CASH">Kas Tunai</option><option value="BANK">Bank</option></SelectInput></Field>
              <Field label="Akun Akuntansi"><SelectInput value={form.accountingAccountId} onChange={(e) => setForm({ ...form, accountingAccountId: e.target.value })}>{accounting.accounts.filter((a) => a.group === "Kas & Bank").map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</SelectInput></Field>
            </div>
            {form.type === "BANK" && (<>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nama Bank"><TextInput value={form.bankName ?? ""} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></Field>
                <Field label="No. Rekening"><TextInput value={form.accountNumber ?? ""} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} /></Field>
              </div>
              <Field label="Atas Nama"><TextInput value={form.accountOwner ?? ""} onChange={(e) => setForm({ ...form, accountOwner: e.target.value })} /></Field>
            </>)}
            <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
            <FormError message={error} />
            <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
