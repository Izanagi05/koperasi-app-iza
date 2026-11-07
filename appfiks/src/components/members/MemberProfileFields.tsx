import React from "react";

export interface MemberForm {
  nama_lengkap: string;
  nik: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  alamat: string;
  nomor_telepon: string;
  email: string;
  pekerjaan: string;
  nama_perusahaan: string;
  jabatan: string;
  alamat_pekerjaan: string;
}

export interface AccountForm {
  nama: string;
  email: string;
  password: string;
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
}

export function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
  maxLength,
}: FieldProps) {
  return (
    <div>
      <label className="block font-semibold text-[#17211C] mb-1">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </label>

      <input
        type={type}
        required={required}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs bg-white transition-all"
      />
    </div>
  );
}

interface ProfileFieldsProps {
  form: MemberForm;
  onChange: (key: keyof MemberForm, value: string) => void;
}

export function ProfileFields({
  form,
  onChange,
}: ProfileFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      <FormField
        label="Nama Lengkap"
        required
        value={form.nama_lengkap}
        onChange={(value) => onChange("nama_lengkap", value)}
        placeholder="Contoh: Ahmad Subardjo"
      />

      <FormField
        label="NIK"
        required
        maxLength={32}
        value={form.nik}
        onChange={(value) =>
          onChange("nik", value.replace(/\D/g, ""))
        }
        placeholder="Masukkan NIK"
      />

      <FormField
        label="Nomor HP / WhatsApp"
        required
        maxLength={30}
        value={form.nomor_telepon}
        onChange={(value) => onChange("nomor_telepon", value)}
        placeholder="0812xxxxxxxx"
      />

      <FormField
        label="Email Kontak"
        type="email"
        value={form.email}
        onChange={(value) => onChange("email", value)}
        placeholder="nama@email.com"
      />

      <FormField
        label="Tempat Lahir"
        required
        value={form.tempat_lahir}
        onChange={(value) => onChange("tempat_lahir", value)}
        placeholder="Tempat lahir"
      />

      <FormField
        label="Tanggal Lahir"
        type="date"
        required
        value={form.tanggal_lahir}
        onChange={(value) => onChange("tanggal_lahir", value)}
      />

      <div>
        <label className="block font-semibold text-[#17211C] mb-1">
          Jenis Kelamin
          <span className="text-rose-600"> *</span>
        </label>

        <select
          required
          value={form.jenis_kelamin}
          onChange={(event) =>
            onChange("jenis_kelamin", event.target.value)
          }
          className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none bg-white text-xs"
        >
          <option value="">Pilih Jenis Kelamin</option>
          <option value="Laki-laki">Laki-laki</option>
          <option value="Perempuan">Perempuan</option>
        </select>
      </div>

      <FormField
        label="Pekerjaan"
        value={form.pekerjaan}
        onChange={(value) => onChange("pekerjaan", value)}
        placeholder="Contoh: Petani"
      />

      <FormField
        label="Nama Perusahaan"
        value={form.nama_perusahaan}
        onChange={(value) => onChange("nama_perusahaan", value)}
        placeholder="Nama perusahaan"
      />

      <FormField
        label="Jabatan"
        value={form.jabatan}
        onChange={(value) => onChange("jabatan", value)}
        placeholder="Jabatan"
      />

      <div className="sm:col-span-2 md:col-span-3">
        <label className="block font-semibold text-[#17211C] mb-1">
          Alamat Domisili
          <span className="text-rose-600"> *</span>
        </label>

        <textarea
          required
          rows={2}
          value={form.alamat}
          onChange={(event) =>
            onChange("alamat", event.target.value)
          }
          placeholder="Alamat lengkap tempat tinggal"
          className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs resize-y"
        />
      </div>

      <div className="sm:col-span-2 md:col-span-3">
        <label className="block font-semibold text-[#17211C] mb-1">
          Alamat Pekerjaan
        </label>

        <textarea
          rows={2}
          value={form.alamat_pekerjaan}
          onChange={(event) =>
            onChange("alamat_pekerjaan", event.target.value)
          }
          placeholder="Alamat tempat bekerja"
          className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none text-xs resize-y"
        />
      </div>
    </div>
  );
}

interface AccountFieldsProps {
  account: AccountForm;
  onChange: (key: keyof AccountForm, value: string) => void;
  nameFallback?: string;
  emailLabel?: string;
  required?: boolean;
}

export function AccountFields({
  account,
  onChange,
  nameFallback = "",
  emailLabel = "Email Login",
  required = true,
}: AccountFieldsProps) {
  return (
    <div className="p-4 bg-[#F8FAF7] border border-[#DCE3DE] rounded-2xl space-y-3">
      <div>
        <h4 className="font-bold text-[#17211C] text-sm">
          Akun Pengguna
        </h4>
        <p className="text-[11px] text-[#526158] mt-1">
          Data ini digunakan anggota untuk masuk ke aplikasi koperasi.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <FormField
          label="Nama Pengguna"
          required={required}
          value={account.nama || nameFallback}
          onChange={(value) => onChange("nama", value)}
          placeholder="Nama pemilik akun"
        />

        <FormField
          label={emailLabel}
          type="email"
          required={required}
          value={account.email}
          onChange={(value) => onChange("email", value)}
          placeholder="email@login.com"
        />

        <FormField
          label="Password"
          type="password"
          required={required}
          value={account.password}
          onChange={(value) => onChange("password", value)}
          placeholder="Minimal 8 karakter"
        />
      </div>
    </div>
  );
}