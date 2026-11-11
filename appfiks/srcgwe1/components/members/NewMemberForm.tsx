import React from "react";
import { Button } from "@/components/ui/Button";
import { IconCheck } from "@/components/ui/Icons";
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
      <div>
        <h4 className="font-bold text-[#17211C] text-sm">
          Formulir Pendaftaran Anggota Baru
        </h4>
        <p className="text-[#526158] text-xs mt-0.5">
          Masukkan identitas calon anggota dan buatkan akun untuk
          mengakses sistem koperasi.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <FormField
          label="Nomor Anggota"
          required
          value={form.nomor_anggota}
          onChange={(value) =>
            onFormChange("nomor_anggota", value)
          }
          placeholder="Contoh: AGT-001"
        />
      </div>

      <ProfileFields
        form={form}
        onChange={(key, value) => onFormChange(key, value)}
      />

      <AccountFields
        account={account}
        onChange={onAccountChange}
        nameFallback={form.nama_lengkap}
        emailLabel="Email Login"
      />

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
          disabled={loading}
        >
          <IconCheck size={14} />
          {loading ? "Menyimpan..." : "Simpan Anggota Baru"}
        </Button>
      </div>
    </form>
  );
}