import React from "react";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/Icons";
import { IdCard } from "lucide-react";
import {
  AccountFields,
  FormField,
  ProfileFields,
  type AccountForm,
  type MemberForm,
} from "./MemberProfileFields";

export interface NewMemberFormValues extends MemberForm {
  nomor_anggota: string;
}

interface NewMemberFormProps {
  form: NewMemberFormValues;
  account: AccountForm;
  onFormChange: (
    key: keyof NewMemberFormValues,
    value: string,
  ) => void;
  onAccountChange: (
    key: keyof AccountForm,
    value: string,
  ) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  loading: boolean;
}

export default function NewMemberForm({
  form,
  account,
  onFormChange,
  onAccountChange,
  onSubmit,
  onCancel,
  loading,
}: NewMemberFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Banner Penomoran Buku Anggota */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50/70 via-[#F8FAF7] to-white border border-emerald-200/80 rounded-2xl shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <IdCard size={17} />
            </div>
            <div>
              <h4 className="font-bold text-[#17211C] text-sm sm:text-base">
                Pendaftaran Anggota Baru
              </h4>
              <p className="text-[#526158] text-[11px] mt-0.5">
                Data identitas, kontak, dan kredensial portal dibuat terintegrasi.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full sm:w-64 bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
          <FormField
            label="Nomor Buku Anggota"
            required={false}
            value={form.nomor_anggota}
            onChange={(value) =>
              onFormChange("nomor_anggota", value)
            }
            placeholder="(Otomatis oleh sistem)"
            hint="Otomatis jika dikosongkan"
          />
        </div>
      </div>

      {/* Rangkaian Kartu Data Anggota */}
      <ProfileFields
        form={form}
        onChange={(key, value) => onFormChange(key, value)}
      />

      {/* Kartu Kredensial Login */}
      <AccountFields
        account={account}
        onChange={onAccountChange}
        nameFallback={form.nama_lengkap}
        emailLabel="Email Login"
      />

      {/* Sticky Action Footer */}
      <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs py-3.5 px-2 border-t border-[#DCE3DE] flex items-center justify-between gap-3 mt-6 z-10">
        <p className="text-[11px] text-[#7A857F] hidden sm:block">
          Pastikan 16 digit NIK dan nomor kontak sudah diverifikasi dengan benar.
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
            disabled={loading}
            loading={loading}
            loadingText="Menyimpan Data..."
            className="w-1/2 sm:w-auto font-bold shadow-xs flex items-center justify-center gap-1.5"
          >
            <IconCheck size={16} />
            Simpan Anggota Baru
          </Button>
        </div>
      </div>
    </form>
  );
}