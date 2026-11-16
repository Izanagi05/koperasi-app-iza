import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import PageHeader, { Card } from "@/components/common/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import DataTable, { type Column } from "@/components/common/DataTable";
import { FormError } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import ModalAkunKasBank, {
  type FormulirAkunKasBank,
} from "@/components/keuangan/ModalAkunKasBank";
import AkunKasBankTable from "@/components/keuangan/AkunKasBankTable";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp } from "@/utils/format";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";
import {
  saveCashBankAccount,
  fetchCashBankAccounts,
  fetchCashTransaksi,
} from "@/store/slices/keuanganSlice";

const blank = (): FormulirAkunKasBank => ({
  code: "",
  name: "",
  type: "CASH",
  openingBalance: 0,
  openingBalanceDate: new Date().toISOString().slice(0, 10),
  isActive: true,
});

export default function AdminKeuanganKasBankPage() {
  const dispatch = useAppDispatch();
  const { cashBankAccounts, transactions, error } = useAppSelector(
    (state) => state.keuangan,
  );

  const [notice, notify] = useNotice();
  const [form, setForm] = useState<FormulirAkunKasBank | null>(null);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [selected, setSelected] = useState<string>(
    cashBankAccounts[0]?.id ?? "",
  );

  useEffect(() => {
    dispatch(fetchCashBankAccounts());
    dispatch(fetchCashTransaksi());
  }, [dispatch]);

  useEffect(() => {
    if (!selected && cashBankAccounts.length > 0) {
      setSelected(cashBankAccounts[0].id);
    }
  }, [cashBankAccounts, selected]);

  const balance = (accountId: string, opening: number = 0, date?: string) =>
    cashBalance(transactions, accountId, opening, date);

  const total = cashBankAccounts.reduce(
    (s, a) => s + balance(a.id, a.openingBalance, a.openingBalanceDate),
    0,
  );

  const recent = transactions
    .filter(
      (t) =>
        t.status === "POSTED" &&
        (t.cashBankAccountId === selected ||
          t.sourceCashBankAccountId === selected ||
          t.targetCashBankAccountId === selected),
    )
    .slice(0, 25);

  const selectedAccountName =
    cashBankAccounts.find((a) => a.id === selected)?.name ?? "";

  const txCols: Column<KeuanganTransaksi>[] = [
    { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
    { key: "u", header: "Uraian", render: (t) => t.description },
    {
      key: "m",
      header: "Masuk",
      align: "right",
      render: (t) =>
        t.direction === "INCOME" ||
        (t.direction === "TRANSFER" && t.targetCashBankAccountId === selected) ? (
          <span className="tabular-nums text-emerald-700 font-semibold">
            {rp(t.amount)}
          </span>
        ) : (
          ""
        ),
    },
    {
      key: "k",
      header: "Keluar",
      align: "right",
      render: (t) =>
        t.direction === "EXPENSE" ||
        (t.direction === "TRANSFER" && t.sourceCashBankAccountId === selected) ? (
          <span className="tabular-nums text-rose-700 font-semibold">
            {rp(t.amount)}
          </span>
        ) : (
          ""
        ),
    },
  ];

  const save = async () => {
    if (!form) return;
    setFormError("");
    setIsSaving(true);
    try {
      const account = await dispatch(saveCashBankAccount(form)).unwrap();
      notify(`Akun ${account.name} berhasil disimpan.`);
      setForm(null);
      dispatch(fetchCashBankAccounts());
    } catch (err: any) {
      setFormError(err.message || "Gagal menyimpan akun kas/bank.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kas & Bank"
        description="Saldo awal ditambah pemasukan, dikurangi pengeluaran, serta mutasi yang sudah dibukukan."
      />

      {notice}
      <FormError message={error ?? ""} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Kas & Bank"
          value={rp(total)}
          variant="highlight"
        />
        {cashBankAccounts.slice(0, 2).map((a) => (
          <StatCard
            key={a.id}
            label={a.name}
            value={rp(balance(a.id, a.openingBalance, a.openingBalanceDate))}
          />
        ))}
      </div>

      <AkunKasBankTable
        accounts={cashBankAccounts}
        transactions={transactions}
        selectedAccountId={selected}
        canEdit={true}
        onSelectAccount={(id) => setSelected(id)}
        onEditAccount={(acc) => {
          setFormError("");
          setForm({ ...acc });
        }}
        onAddAccount={() => {
          setFormError("");
          setForm(blank());
        }}
      />

      <Card title={`Mutasi Terakhir — ${selectedAccountName}`}>
        <DataTable
          rows={recent}
          columns={txCols}
          rowKey={(t) => t.id}
          pageSize={10}
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchCashBankAccounts()),
              dispatch(fetchCashTransaksi()),
            ]);
          }}
          emptyTitle="Belum Ada Mutasi pada Akun Ini"
        />
      </Card>

      <ModalAkunKasBank
        value={form}
        error={formError}
        saving={isSaving}
        onChange={setForm}
        onClose={() => setForm(null)}
        onSave={() => void save()}
      />
    </div>
  );
}
