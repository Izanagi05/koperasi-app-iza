import React from "react";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/Icons"; 
import { Coins, Wallet } from "lucide-react";
import {
  AccountFields,
  FormField,
  ProfileFields,
  type AccountForm,
  type MemberForm,
} from "./MemberProfileFields"; 

export interface LegacyMemberFormValues extends MemberForm {
  nomor_anggota: string;
  tanggal_bergabung: string;
}

export interface SavingsInput {
  nominal: string;
  tanggal_pembayaran: string;
  metode_pembayaran: string;
  periode: string;
  target_simpanan: string;
  catatan: string;
}

export interface SavingsTypeOption {
  key: string;
  id: number;
  name: string;
}

export const EMPTY_SAVINGS_INPUT: SavingsInput = {
  nominal: "",
  tanggal_pembayaran: new Date().toISOString().slice(0, 10),
  metode_pembayaran: "",
  periode: "",
  target_simpanan: "",
  catatan: "",
};

interface LegacyMemberFormProps {
  form: LegacyMemberFormValues;
  account: AccountForm;
  createAccount: boolean;
  savingsInputs: Record<string, SavingsInput>;
  savingsTypes: SavingsTypeOption[];
  loading: boolean;
  loadingSavingsTypes: boolean;
  onFormChange: (
    key: keyof LegacyMemberFormValues,
    value: string,
  ) => void;
  onAccountChange: (
    key: keyof AccountForm,
    value: string,
  ) => void;
  onCreateAccountChange: (value: boolean) => void;
  onSavingsChange: (
    typeId: string,
    key: keyof SavingsInput,
    value: string,
  ) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export default function LegacyMemberForm({
  form,
  account,
  createAccount,
  savingsInputs,
  savingsTypes,
  loading,
  loadingSavingsTypes,
  onFormChange,
  onAccountChange,
  onCreateAccountChange,
  onSavingsChange,
  onSubmit,
  onCancel,
}: LegacyMemberFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <h4 className="font-bold text-[#17211C] text-sm">
          Pencatatan Anggota Lama
        </h4>
        <p className="text-[#526158] text-xs mt-0.5">
          Masukkan data anggota yang sudah bergabung sebelum sistem
          digunakan, termasuk saldo awal simpanannya.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <FormField
          label="Nomor Anggota Lama"
          required
          value={form.nomor_anggota}
          onChange={(value) =>
            onFormChange("nomor_anggota", value)
          }
          placeholder="Contoh: AGT-HIST-089"
        />

        <FormField
          label="Tanggal Bergabung / Diaktifkan"
          type="date"
          required
          value={form.tanggal_bergabung}
          onChange={(value) =>
            onFormChange("tanggal_bergabung", value)
          }
        />
      </div>

      <ProfileFields
        form={form}
        onChange={(key, value) => onFormChange(key, value)}
      />

      <div className="p-4 bg-[#F8FAF7] border border-[#DCE3DE] rounded-2xl space-y-3">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={createAccount}
            onChange={(event) =>
              onCreateAccountChange(event.target.checked)
            }
            className="w-4 h-4 mt-0.5 accent-[#075D20]"
          />

          <span>
            <span className="block font-bold text-xs text-[#17211C]">
              Buat akun pengguna untuk anggota ini
            </span>
            <span className="block text-[11px] text-[#526158] mt-1">
              Aktifkan apabila anggota lama akan menggunakan aplikasi
              koperasi.
            </span>
          </span>
        </label>

        {createAccount && (
          <AccountFields
            account={account}
            onChange={onAccountChange}
            nameFallback={form.nama_lengkap}
            emailLabel="Email Login"
          />
        )}
      </div>

      <div className="p-4 bg-[#F8FAF7] border border-[#DCE3DE] rounded-2xl space-y-3">
        <div>
          <h4 className="font-bold text-[#17211C] text-xs flex items-center gap-1.5">
            <Coins size={14} className="text-[#075D20]" />
            Pencatatan Simpanan Awal Anggota
          </h4>
          <p className="text-[11px] text-[#526158] mt-1">
            Jenis simpanan diambil dari data master sistem.
          </p>
        </div>

        {loadingSavingsTypes ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
            Memuat jenis simpanan...
          </div>
        ) : savingsTypes.length === 0 ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
            Data jenis simpanan belum tersedia.
          </div>
        ) : (
          <div className="space-y-3">
            {savingsTypes.map((type) => {
              const input =
                savingsInputs[type.key] ?? EMPTY_SAVINGS_INPUT;

              return (
                <div
                  key={type.key}
                  className="p-3 bg-white border border-[#DCE3DE] rounded-xl space-y-3"
                >
                  <h5 className="font-bold text-[#17211C] flex items-center gap-2">
                    <Wallet size={15} className="text-[#075D20]" />
                    {type.name}
                  </h5>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Nominal (Rp)
                      </label>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={input.nominal}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "nominal",
                            event.target.value,
                          )
                        }
                        placeholder="Masukkan nominal"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none font-mono text-xs bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Tanggal Pembayaran
                      </label>
                      <input
                        type="date"
                        value={input.tanggal_pembayaran}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "tanggal_pembayaran",
                            event.target.value,
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Metode Pembayaran
                      </label>
                      <select
                        value={input.metode_pembayaran}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "metode_pembayaran",
                            event.target.value,
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white"
                      >
                        <option value="">Pilih Metode</option>
                        <option value="TRANSFER">Transfer Bank</option>
                        <option value="TUNAI">Kas Tunai</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Periode
                      </label>
                      <input
                        type="month"
                        value={input.periode}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "periode",
                            event.target.value,
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Target Simpanan (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={input.target_simpanan}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "target_simpanan",
                            event.target.value,
                          )
                        }
                        placeholder="Opsional"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#17211C] mb-1">
                        Catatan
                      </label>
                      <input
                        type="text"
                        value={input.catatan}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "catatan",
                            event.target.value,
                          )
                        }
                        placeholder="Catatan pembayaran"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-[#F0F3EF]">
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={onCancel}
        >
          Batal
        </Button>

        <Button
          variant="primary"
          size="sm"
          type="submit"
          disabled={loading || loadingSavingsTypes || savingsTypes.length === 0}
        >
          <IconCheck size={14} />
          {loading ? "Menyimpan..." : "Simpan Data Anggota Lama"}
        </Button>
      </div>
    </form>
  );
}