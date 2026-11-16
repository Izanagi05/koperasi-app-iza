
import React from "react";
import { User, Phone, Briefcase, Key } from "lucide-react";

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
  icon?: React.ReactNode;
  hint?: string;
}

export function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
  maxLength,
  icon,
  hint,
}: FieldProps) {
  return (
    <div>
      <label className="block text-[11px] font-bold text-[#17211C] mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1">
          {label}
          {required && <span className="text-rose-600 font-bold">*</span>}
        </span>
        {hint && <span className="text-[10px] text-[#7A857F] font-normal">{hint}</span>}
      </label>

      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-2.5 text-[#7A857F] pointer-events-none">
            {icon}
          </span>
        )}
        <input
          type={type}
          required={required}
          maxLength={maxLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={`w-full ${
            icon ? "pl-9" : "px-3"
          } py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] placeholder:text-[#9CA3AF] transition-all focus:border-[#09A46E] focus:ring-2 focus:ring-[#09A46E]/15 focus:outline-none`}
        />
      </div>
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
    <div className="space-y-4">
      {/* Kartu 1: Identitas Pribadi */}
      <div className="p-4 sm:p-5 bg-white border border-[#DCE3DE] rounded-2xl shadow-2xs space-y-3.5">
        <div className="flex items-center gap-2.5 border-b border-[#F0F3EF] pb-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#075D20] flex items-center justify-center shrink-0 border border-emerald-100">
            <User size={16} />
          </div>
          <div>
            <h4 className="font-bold text-[#17211C] text-xs sm:text-sm">
              Data Identitas Kependudukan
            </h4>
            <p className="text-[11px] text-[#7A857F] mt-0.5">
              Informasi biodata diri anggota sesuai dokumen e-KTP resmi
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <FormField
              label="Nama Lengkap (Sesuai KTP)"
              required
              value={form.nama_lengkap}
              onChange={(value) => onChange("nama_lengkap", value)}
              placeholder="Contoh: Ahmad Subardjo"
            />
          </div>

          <div>
            <FormField
              label="NIK (Nomor Induk Kependudukan)"
              required
              maxLength={16}
              value={form.nik}
              onChange={(value) =>
                onChange("nik", value.replace(/\D/g, ""))
              }
              placeholder="16 digit NIK"
              hint={form.nik.length ? `${form.nik.length}/16 digit` : undefined}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#17211C] mb-1">
              Jenis Kelamin
              <span className="text-rose-600 font-bold"> *</span>
            </label>
            <select
              required
              value={form.jenis_kelamin}
              onChange={(event) =>
                onChange("jenis_kelamin", event.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] transition-all focus:border-[#09A46E] focus:ring-2 focus:ring-[#09A46E]/15 focus:outline-none"
            >
              <option value="">Pilih Jenis Kelamin</option>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div>
            <FormField
              label="Tempat Lahir"
              required
              value={form.tempat_lahir}
              onChange={(value) => onChange("tempat_lahir", value)}
              placeholder="Kota / Kabupaten lahir"
            />
          </div>

          <div>
            <FormField
              label="Tanggal Lahir"
              type="date"
              required
              value={form.tanggal_lahir}
              onChange={(value) => onChange("tanggal_lahir", value)}
            />
          </div>
        </div>
      </div>

      {/* Kartu 2: Kontak & Domisili */}
      <div className="p-4 sm:p-5 bg-white border border-[#DCE3DE] rounded-2xl shadow-2xs space-y-3.5">
        <div className="flex items-center gap-2.5 border-b border-[#F0F3EF] pb-3">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
            <Phone size={16} />
          </div>
          <div>
            <h4 className="font-bold text-[#17211C] text-xs sm:text-sm">
              Kontak & Alamat Domisili
            </h4>
            <p className="text-[11px] text-[#7A857F] mt-0.5">
              Nomor komunikasi dan alamat tempat tinggal anggota saat ini
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            label="Nomor HP / WhatsApp"
            required
            maxLength={20}
            value={form.nomor_telepon}
            onChange={(value) => onChange("nomor_telepon", value.replace(/[^\d+]/g, ""))}
            placeholder="Contoh: 081234567890"
          />

          <FormField
            label="Email Kontak"
            type="email"
            value={form.email}
            onChange={(value) => onChange("email", value)}
            placeholder="nama@email.com (opsional)"
          />

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-[#17211C] mb-1">
              Alamat Lengkap Domisili
              <span className="text-rose-600 font-bold"> *</span>
            </label>
            <textarea
              required
              rows={2}
              value={form.alamat}
              onChange={(event) =>
                onChange("alamat", event.target.value)
              }
              placeholder="Jalan, No. Rumah, RT/RW, Kelurahan, Kecamatan, Kota/Kabupaten"
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] placeholder:text-[#9CA3AF] transition-all focus:border-[#09A46E] focus:ring-2 focus:ring-[#09A46E]/15 focus:outline-none resize-y"
            />
          </div>
        </div>
      </div>

      {/* Kartu 3: Profesi & Pekerjaan */}
      <div className="p-4 sm:p-5 bg-white border border-[#DCE3DE] rounded-2xl shadow-2xs space-y-3.5">
        <div className="flex items-center gap-2.5 border-b border-[#F0F3EF] pb-3">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0 border border-amber-100">
            <Briefcase size={16} />
          </div>
          <div>
            <h4 className="font-bold text-[#17211C] text-xs sm:text-sm">
              Profesi & Pekerjaan
            </h4>
            <p className="text-[11px] text-[#7A857F] mt-0.5">
              Informasi mata pencaharian atau instansi tempat anggota bekerja
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <FormField
            label="Pekerjaan / Bidang Usaha"
            value={form.pekerjaan}
            onChange={(value) => onChange("pekerjaan", value)}
            placeholder="Contoh: Pegawai Swasta, Petani, Pedagang"
          />

          <FormField
            label="Nama Perusahaan / Instansi"
            value={form.nama_perusahaan}
            onChange={(value) => onChange("nama_perusahaan", value)}
            placeholder="Contoh: PT Sumber Makmur"
          />

          <div>
            <FormField
              label="Jabatan / Posisi"
              value={form.jabatan}
              onChange={(value) => onChange("jabatan", value)}
              placeholder="Contoh: Staf Operasional, Pemilik"
            />
          </div>

          <div className="sm:col-span-2 md:col-span-3">
            <label className="block text-[11px] font-bold text-[#17211C] mb-1">
              Alamat Tempat Bekerja
            </label>
            <textarea
              rows={2}
              value={form.alamat_pekerjaan}
              onChange={(event) =>
                onChange("alamat_pekerjaan", event.target.value)
              }
              placeholder="Alamat kantor / tempat usaha (opsional)"
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] bg-white text-xs text-[#17211C] placeholder:text-[#9CA3AF] transition-all focus:border-[#09A46E] focus:ring-2 focus:ring-[#09A46E]/15 focus:outline-none resize-y"
            />
          </div>
        </div>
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
    <div className="p-4 sm:p-5 bg-gradient-to-br from-[#F8FAF7] to-[#EDF6EE] border border-emerald-200/80 rounded-2xl shadow-2xs space-y-3.5">
      <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-3">
        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <Key size={16} />
        </div>
        <div>
          <h4 className="font-bold text-[#17211C] text-xs sm:text-sm flex items-center gap-2">
            Akun Login Pengguna
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
              Kredensial Portal
            </span>
          </h4>
          <p className="text-[11px] text-[#526158] mt-0.5">
            Akun ini akan langsung aktif untuk login anggota ke portal koperasi digital
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        <FormField
          label="Nama Tampilan Akun"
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
          label="Kata Sandi (Password)"
          type="password"
          required={required}
          value={account.password}
          onChange={(value) => onChange("password", value)}
          placeholder="Minimal 8 karakter"
          hint="Min. 8 karakter"
        />
      </div>
    </div>
  );
}