import { useEffect, useState } from "react";
import { useModules } from "@/context/ModulesContext";
import { useAppSelector } from "@/store/hooks";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { FormError } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import ModalAkunKasBank, {
  type FormulirAkunKasBank,
} from "@/components/keuangan/ModalAkunKasBank";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp } from "@/utils/format";
import type { CashBankAccount, KeuanganTransaksi } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { saveCashBankAccount } from "@/store/slices/keuanganSlice";

const blank = (): FormulirAkunKasBank => ({
  code: "",
  name: "",
  type: "CASH",
  openingBalance: 0,
  openingBalanceDate: new Date().toISOString().slice(0, 10),
  isActive: true,
});

export default function AdminKeuanganKasBankPage() {
  const { keuangan, can } = useModules();
  const isLoading = useAppSelector((state) => state.keuangan.loadingCashBankAccounts);
  const dispatch = useAppDispatch();
  const canEdit = can("accounting.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<FormulirAkunKasBank | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string>(keuangan.cashBankAccounts[0]?.id ?? "");

  useEffect(() => {
    if (!selected && keuangan.cashBankAccounts.length > 0) {
      setSelected(keuangan.cashBankAccounts[0].id);
    }
  }, [keuangan.cashBankAccounts, selected]);

  const balance = (account: CashBankAccount) =>
    cashBalance(
      keuangan.transactions,
      account.id,
      account.openingBalance,
      account.openingBalanceDate,
    );
  const total = keuangan.cashBankAccounts.reduce((s, a) => s + balance(a), 0);
  const recent = keuangan.transactions
    .filter((t) =>
      t.status === "POSTED" &&
      (t.cashBankAccountId === selected ||
        t.sourceCashBankAccountId === selected ||
        t.targetCashBankAccountId === selected),
    )
    .slice(0, 25);

  const columns: Column<CashBankAccount>[] = [
    { key: "n", header: "Akun", render: (a) => <div><div className="font-semibold text-[#17211C]">{a.name}</div><div className="text-[10px] text-[#7A857F]">{a.code}{a.accountNumber ? ` • ${a.accountNumber}` : ""}</div></div> },
    { key: "t", header: "Jenis", render: (a) => <Badge variant={a.type === "BANK" ? "info" : "neutral"} size="sm">{a.type === "BANK" ? "Bank" : "Kas Tunai"}</Badge> },
    { key: "o", header: "Saldo Awal", align: "right", render: (a) => <span className="tabular-nums">{rp(a.openingBalance ?? 0)}</span> },
    { key: "b", header: "Saldo", align: "right", render: (a) => <span className="tabular-nums font-bold">{rp(balance(a))}</span> },
    { key: "s", header: "Status", render: (a) => <Badge variant={a.isActive ? "success" : "neutral"} size="sm">{a.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    { key: "x", header: "", align: "right", render: (a) => (<div className="flex justify-end gap-3 font-semibold"><button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => setSelected(a.id)}>Mutasi</button>{canEdit && <button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ ...a }); }}>Ubah</button>}</div>) },
  ];

  const txCols: Column<KeuanganTransaksi>[] = [
    { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
    { key: "u", header: "Uraian", render: (t) => t.description },
    { key: "m", header: "Masuk", align: "right", render: (t) => (t.direction === "INCOME" || (t.direction === "TRANSFER" && t.targetCashBankAccountId === selected) ? <span className="tabular-nums text-emerald-700 font-semibold">{rp(t.amount)}</span> : "") },
    { key: "k", header: "Keluar", align: "right", render: (t) => (t.direction === "EXPENSE" || (t.direction === "TRANSFER" && t.sourceCashBankAccountId === selected) ? <span className="tabular-nums text-rose-700 font-semibold">{rp(t.amount)}</span> : "") },
  ];

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      const account = await dispatch(saveCashBankAccount(form)).unwrap();
      notify(`Akun ${account.name} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan akun kas/bank.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kas & Bank" description="Saldo awal ditambah pemasukan, dikurangi pengeluaran, serta mutasi yang sudah dibukukan." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm(blank()); }} className="flex items-center gap-1.5"><IconPlus size={16} />Tambah Akun</Button>} />
      {notice}
      <FormError message={keuangan.error ?? ""} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Kas & Bank" value={rp(total)} variant="highlight" />
        {keuangan.cashBankAccounts.slice(0, 2).map((a) => <StatCard key={a.id} label={a.name} value={rp(balance(a))} />)}
      </div>
      <Card title="Daftar Akun"><DataTable rows={keuangan.cashBankAccounts} columns={columns} rowKey={(a) => a.id} emptyTitle={isLoading ? "Memuat akun kas/bank..." : "Belum Ada Akun Kas/Bank"} /></Card>
      <Card title={`Mutasi Terakhir — ${keuangan.cashBankAccounts.find((a) => a.id === selected)?.name ?? ""}`}><DataTable rows={recent} columns={txCols} rowKey={(t) => t.id} pageSize={10} emptyTitle="Belum Ada Mutasi" /></Card>

      <ModalAkunKasBank
        value={form}
        error={error}
        onChange={setForm}
        onClose={() => setForm(null)}
        onSave={() => void save()}
      />
    </div>
  );
}
