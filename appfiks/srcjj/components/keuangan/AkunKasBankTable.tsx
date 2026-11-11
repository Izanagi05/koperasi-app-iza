import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";
import { Card } from "@/components/common/PageHeader";
import { cashBalance } from "@/services/ops/financeOps";
import { rp } from "@/utils/format";
import type { CashBankAccount, KeuanganTransaksi } from "@/types/cooperative-modules";

interface Props {
  accounts: CashBankAccount[];
  transactions: KeuanganTransaksi[];
  selectedAccountId?: string;
  canEdit?: boolean;
  onSelectAccount?: (id: string) => void;
  onEditAccount?: (account: CashBankAccount) => void;
  onAddAccount?: () => void;
}

export const AkunKasBankTable: React.FC<Props> = ({
  accounts,
  transactions,
  selectedAccountId,
  canEdit = false,
  onSelectAccount,
  onEditAccount,
  onAddAccount,
}) => {
  return (
    <Card
      title="Rekening Kas & Bank"
      description="Daftar akun penyimpanan kas tunai dan rekening bank operasional koperasi."
      actions={
        onAddAccount && canEdit && (
          <Button size="sm" onClick={onAddAccount} className="flex items-center gap-1.5 text-xs">
            <IconPlus size={14} />
            Tambah Akun
          </Button>
        )
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#17211C]">
          <thead>
            <tr className="border-b border-[#DCE3DE] text-[#526158] font-semibold bg-[#F8FAF7]">
              <th className="py-3 px-4">Nama Akun & Kode</th>
              <th className="py-3 px-4">Jenis</th>
              <th className="py-3 px-4 text-right">Saldo Awal</th>
              <th className="py-3 px-4 text-right">Saldo Saat Ini</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EEE9]">
            {accounts.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#7A857F]">
                  Belum ada akun kas atau bank yang terdaftar.
                </td>
              </tr>
            ) : (
              accounts.map((a) => {
                const currentBalance = cashBalance(
                  transactions,
                  a.id,
                  a.openingBalance,
                  a.openingBalanceDate,
                );
                const isSelected = selectedAccountId === a.id;

                return (
                  <tr
                    key={a.id}
                    className={`hover:bg-[#F2F6F3] transition-colors ${
                      isSelected ? "bg-[#EDF5EE] font-medium" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#17211C]">{a.name}</div>
                      <div className="text-[11px] text-[#7A857F] font-mono">
                        {a.code}
                        {a.accountNumber ? ` • ${a.accountNumber}` : ""}
                        {a.accountOwner ? ` (${a.accountOwner})` : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={a.type === "BANK" ? "info" : "neutral"} size="sm">
                        {a.type === "BANK" ? "Bank" : "Kas Tunai"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#526158]">
                      {rp(a.openingBalance ?? 0)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span className="font-bold text-emerald-800 text-sm">
                        {rp(currentBalance)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant={a.isActive ? "success" : "neutral"} size="sm">
                        {a.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {onSelectAccount && (
                        <button
                          type="button"
                          onClick={() => onSelectAccount(a.id)}
                          className="text-[#09A46E] hover:underline cursor-pointer font-semibold"
                        >
                          Lihat Mutasi
                        </button>
                      )}
                      {canEdit && onEditAccount && (
                        <button
                          type="button"
                          onClick={() => onEditAccount(a)}
                          className="text-[#526158] hover:text-[#17211C] hover:underline cursor-pointer font-medium ml-2"
                        >
                          Ubah
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
export default AkunKasBankTable;

