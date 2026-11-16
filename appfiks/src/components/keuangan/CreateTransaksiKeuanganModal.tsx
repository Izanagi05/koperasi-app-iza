import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { todayStr, rp } from "@/utils/format";
import { cashBalance } from "@/services/ops/financeOps";
import type { CashBankAccount, KeuanganTransaksi } from "@/types/cooperative-modules";
import type { KeuanganCategory } from "@/types/cooperative-extra";

export interface CreateTransaksiKeuanganForm {
  date: string;
  direction: "INCOME" | "EXPENSE" | "TRANSFER";
  categoryId: string;
  cashBankAccountId: string;
  sourceCashBankAccountId?: string;
  targetCashBankAccountId?: string;
  paymentMethod: string;
  amount: number;
  description: string;
}

interface Props {
  isOpen: boolean;
  fixedDirection?: "INCOME" | "EXPENSE";
  categories: KeuanganCategory[];
  cashBankAccounts: CashBankAccount[];
  transactions: KeuanganTransaksi[];
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTransaksiKeuanganForm) => Promise<void>;
}

export const CreateTransaksiKeuanganModal: React.FC<Props> = ({
  isOpen,
  fixedDirection,
  categories,
  cashBankAccounts,
  transactions,
  isSubmitting = false,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<CreateTransaksiKeuanganForm>({
    date: todayStr(),
    direction: fixedDirection ?? "INCOME",
    categoryId: "",
    cashBankAccountId: cashBankAccounts[0]?.id ?? "",
    paymentMethod: "tunai",
    amount: 0,
    description: "",
  });
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const activeAccounts = cashBankAccounts.filter((a) => a.isActive);
  const activeCategories = categories.filter(
    (c) => c.isActive && (form.direction === "TRANSFER" || c.direction === form.direction),
  );

  const selectedAccount = activeAccounts.find((a) => a.id === form.cashBankAccountId);
  const accountSaldo = selectedAccount
    ? cashBalance(
        transactions,
        selectedAccount.id,
        selectedAccount.openingBalance,
        selectedAccount.openingBalanceDate,
      )
    : 0;

  const handleAccountChange = (id: string) => {
    const acc = activeAccounts.find((a) => a.id === id);
    setForm((prev) => ({
      ...prev,
      cashBankAccountId: id,
      paymentMethod: acc?.type === "BANK" ? "transfer" : "tunai",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.date) {
      setError("Tanggal transaksi wajib diisi.");
      return;
    }
    if (form.direction !== "TRANSFER" && !form.categoryId) {
      setError("Pilih kategori transaksi yang sesuai.");
      return;
    }
    if (!form.cashBankAccountId) {
      setError("Pilih akun kas atau bank sumber / tujuan.");
      return;
    }
    if (form.amount <= 0) {
      setError("Nominal transaksi harus lebih dari Rp0.");
      return;
    }
    if (!form.description.trim()) {
      setError("Uraian / deskripsi transaksi wajib diisi.");
      return;
    }

    try {
      await onSubmit(form);
      setForm({
        date: todayStr(),
        direction: fixedDirection ?? "INCOME",
        categoryId: "",
        cashBankAccountId: cashBankAccounts[0]?.id ?? "",
        paymentMethod: "tunai",
        amount: 0,
        description: "",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Transaksi Kas & Bank"
      subtitle="Buku kas keuangan koperasi terintegrasi secara otomatis."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal Transaksi">
            <TextInput
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </Field>
          <Field label="Arah Arus Kas">
            <SelectInput
              disabled={!!fixedDirection}
              value={fixedDirection ?? form.direction}
              onChange={(e) =>
                setForm({
                  ...form,
                  direction: e.target.value as "INCOME" | "EXPENSE" | "TRANSFER",
                  categoryId: "",
                })
              }
            >
              <option value="INCOME">Pemasukan (Uang Masuk)</option>
              <option value="EXPENSE">Pengeluaran (Uang Keluar)</option>
            </SelectInput>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori Keuangan">
            <SelectInput
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">-- Pilih Kategori --</option>
              {activeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name} ({c.reportGroup})
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Akun Kas / Bank">
            <SelectInput
              value={form.cashBankAccountId}
              onChange={(e) => handleAccountChange(e.target.value)}
            >
              <option value="">-- Pilih Akun Kas/Bank --</option>
              {activeAccounts.map((a) => {
                const bal = cashBalance(transactions, a.id, a.openingBalance, a.openingBalanceDate);
                return (
                  <option key={a.id} value={a.id}>
                    {a.name} ({rp(bal)})
                  </option>
                );
              })}
            </SelectInput>
          </Field>
        </div>

        {selectedAccount && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 flex items-center justify-between text-emerald-950">
            <span>Saldo saat ini pada <strong>{selectedAccount.name}</strong>:</span>
            <span className="font-bold tabular-nums text-emerald-800">{rp(accountSaldo)}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Metode Pembayaran">
            <SelectInput
              value={form.paymentMethod}
              onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            >
              <option value="tunai">Tunai / Cash</option>
              <option value="transfer">Transfer Bank</option>
              <option value="qris">QRIS</option>
            </SelectInput>
          </Field>
          <Field label="Nominal (Rp)">
            <MoneyInput value={form.amount} onChange={(n) => setForm({ ...form, amount: n })} />
          </Field>
        </div>

        <Field label="Uraian / Keterangan Transaksi">
          <TextInput
            placeholder="Contoh: Pembelian ATK printer, setoran simpanan sukarela, dll."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>

        <FormError message={error} />

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E8EEE9]">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            loading={isSubmitting}
            loadingText="Menyimpan..."
          >
            Simpan Transaksi
          </Button>
        </div>
      </form>
    </Modal>
  );
};
export default CreateTransaksiKeuanganModal;

