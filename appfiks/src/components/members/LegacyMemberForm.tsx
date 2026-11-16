import React from "react";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/Icons"; 
import { Coins, Wallet, History } from "lucide-react";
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
  metode_pembayaran: "TUNAI",
  periode: "",
  target_simpanan: "",
  catatan: "Saldo awal migrasi",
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
      {/* Banner Penomoran Historis & Tanggal Masuk */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50/70 via-[#F8FAF7] to-white border border-amber-200/80 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <History size={17} />
            </div>
            <div>
              <h4 className="font-bold text-[#17211C] text-sm sm:text-base">
                Pencatatan & Migrasi Anggota Lama
              </h4>
              <p className="text-[#526158] text-[11px] mt-0.5">
                Data anggota historis yang terdaftar sebelum sistem digital beserta saldo awalnya.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
          <div className="bg-white p-3 rounded-xl border border-amber-200 shadow-2xs min-w-[180px]">
            <FormField
              label="Nomor Anggota Lama"
              required={false}
              value={form.nomor_anggota}
              onChange={(value) =>
                onFormChange("nomor_anggota", value)
              }
              placeholder="(Otomatis oleh sistem)"
              hint="Otomatis jika dikosongkan"
            />
          </div>

          <div className="bg-white p-3 rounded-xl border border-amber-200 shadow-2xs min-w-[180px]">
            <FormField
              label="Tanggal Bergabung"
              type="date"
              required
              value={form.tanggal_bergabung}
              onChange={(value) =>
                onFormChange("tanggal_bergabung", value)
              }
              hint="Tanggal masuk riil"
            />
          </div>
        </div>
      </div>

      {/* Rangkaian Kartu Data Anggota */}
      <ProfileFields
        form={form}
        onChange={(key, value) => onFormChange(key, value)}
      />

      {/* Opsi Buat Akun Login Pengguna */}
      <div className="p-4 sm:p-5 bg-[#F8FAF7] border border-[#DCE3DE] rounded-2xl space-y-3.5 shadow-2xs">
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            checked={createAccount}
            onChange={(event) =>
              onCreateAccountChange(event.target.checked)
            }
            className="w-4 h-4 mt-1 accent-[#075D20] rounded"
          />

          <div>
            <span className="block font-bold text-xs sm:text-sm text-[#17211C] group-hover:text-[#075D20] transition-colors">
              Buat akun pengguna portal untuk anggota ini
            </span>
            <span className="block text-[11px] text-[#526158] mt-0.5">
              Aktifkan opsi ini apabila anggota lama akan diberikan akses login mandiri ke portal koperasi digital.
            </span>
          </div>
        </label>

        {createAccount && (
          <div className="pt-2">
            <AccountFields
              account={account}
              onChange={onAccountChange}
              nameFallback={form.nama_lengkap}
              emailLabel="Email Login"
            />
          </div>
        )}
      </div>

      {/* Pencatatan Saldo Awal Simpanan */}
      <div className="p-4 sm:p-5 bg-white border border-emerald-200/90 rounded-2xl space-y-4 shadow-2xs">
        <div className="flex items-center gap-2.5 border-b border-[#F0F3EF] pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#075D20] flex items-center justify-center shrink-0 border border-emerald-100">
            <Coins size={16} />
          </div>
          <div>
            <h4 className="font-bold text-[#17211C] text-xs sm:text-sm flex items-center gap-2">
              Pencatatan Saldo Awal Simpanan
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                Wajib Isi Min. 1 Jenis
              </span>
            </h4>
            <p className="text-[11px] text-[#526158] mt-0.5">
              Masukkan nominal saldo simpanan historis anggota. Kosongkan jika jenis simpanan belum memiliki saldo.
            </p>
          </div>
        </div>

        {loadingSavingsTypes ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 text-center font-medium">
            Memuat data jenis simpanan...
          </div>
        ) : savingsTypes.length === 0 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 text-center font-medium">
            Data jenis simpanan belum tersedia di sistem.
          </div>
        ) : (
          <div className="space-y-3">
            {savingsTypes.map((type) => {
              const input =
                savingsInputs[type.key] ?? EMPTY_SAVINGS_INPUT;
              const hasAmount = Number(input.nominal) > 0;

              return (
                <div
                  key={type.key}
                  className={`p-4 rounded-xl border transition-all ${
                    hasAmount
                      ? "bg-emerald-50/40 border-emerald-300 shadow-2xs"
                      : "bg-[#F8FAF7] border-[#DCE3DE] hover:border-stone-300"
                  } space-y-3`}
                >
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-xs sm:text-sm text-[#17211C] flex items-center gap-2">
                      <Wallet size={15} className="text-[#075D20]" />
                      {type.name}
                    </h5>
                    {hasAmount && (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        Terisi
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#17211C] mb-1">
                        Nominal Saldo (Rp)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs font-bold text-[#7A857F]">
                          Rp
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="500"
                          value={input.nominal}
                          onChange={(event) =>
                            onSavingsChange(
                              type.key,
                              "nominal",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs font-mono font-bold text-[#17211C] focus:border-[#09A46E] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#17211C] mb-1">
                        Tanggal Penyetoran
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
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] focus:border-[#09A46E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#17211C] mb-1">
                        Metode Pembayaran
                      </label>
                      <select
                        value={input.metode_pembayaran || "TUNAI"}
                        onChange={(event) =>
                          onSavingsChange(
                            type.key,
                            "metode_pembayaran",
                            event.target.value,
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] focus:border-[#09A46E] focus:outline-none"
                      >
                        <option value="TUNAI">Kas Tunai</option>
                        <option value="TRANSFER">Transfer Bank</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#17211C] mb-1">
                        Catatan / Referensi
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
                        placeholder="Contoh: Saldo buku lama"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] focus:border-[#09A46E] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Action Footer */}
      <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs py-3.5 px-2 border-t border-[#DCE3DE] flex items-center justify-between gap-3 mt-6 z-10">
        <p className="text-[11px] text-[#7A857F] hidden sm:block">
          Pastikan data anggota dan saldo awal simpanan telah sesuai dengan pembukuan lama.
        </p>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="w-1/2 sm:w-auto font-medium"
          >
            Batal
          </Button>

          <Button
            variant="primary"
            size="md"
            type="submit"
            disabled={loading || loadingSavingsTypes || savingsTypes.length === 0}
            loading={loading}
            loadingText="Menyimpan Data..."
            className="w-1/2 sm:w-auto font-bold shadow-xs flex items-center justify-center gap-1.5"
          >
            <IconCheck size={16} />
            Simpan Data Anggota Lama
          </Button>
        </div>
      </div>
    </form>
  );
}