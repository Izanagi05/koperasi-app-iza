import React, { useState } from 'react'
import { Eye, EyeOff, ShieldCheck, ArrowRight, ArrowLeft, Check, Camera, UploadCloud, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { COOPERATIVE_INFO } from '../constants/rules'
import { Testimonial, TestimonialCard, GlassInputWrapper } from '../components/ui/sign-in'

type Page = 'home' | 'login' | 'register'

interface RegisterPageProps {
  onNavigate: (page: Page) => void
}

type Step = 1 | 2 | 3 | 4

const STEPS = [
  { num: 1, label: 'Akun Digital', desc: 'Email & Sandi' },
  { num: 2, label: 'Data KTP', desc: 'Identitas Pribadi' },
  { num: 3, label: 'Konfirmasi', desc: 'Tinjau Berkas' },
  { num: 4, label: 'Selesai', desc: 'Nomor Registrasi' },
]

const REGISTER_TESTIMONIALS: Testimonial[] = [
  {
    avatarSrc: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&crop=face',
    name: 'Dewi Lestari',
    handle: 'Calon Anggota Terverifikasi',
    text: 'Proses daftar online sangat cepat. Tinggal bawa KTP fisik ke kantor untuk serah terima buku anggota.',
  },
  {
    avatarSrc: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop&crop=face',
    name: 'Ahmad Fauzi, S.Kom.',
    handle: 'Sekretariat Koperasi',
    text: 'Verifikasi berkas calon anggota diproses maksimal 1 hari kerja secara transparan dan akurat.',
  },
]

interface AccountForm {
  username: string
  email: string
  password: string
  confirmPassword: string
}

interface BiodataForm {
  namaLengkap: string
  tempatLahir: string
  tanggalLahir: string
  jenisKelamin: 'Laki-laki' | 'Perempuan' | 'Lainnya'
  nik: string
  alamat: string
  noTelepon: string
  pekerjaan: string
  ktpImage?: string
}

export default function RegisterPage({ onNavigate }: RegisterPageProps) {
  const { registerNewMember, members } = useApp()
  const [step, setStep] = useState<Step>(1)
  const [account, setAccount] = useState<AccountForm>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [biodata, setBiodata] = useState<BiodataForm>({
    namaLengkap: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: 'Laki-laki',
    nik: '',
    alamat: '',
    noTelepon: '',
    pekerjaan: '',
    ktpImage: '',
  })
  const [agreed, setAgreed] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPw, setShowPw] = useState(false)
  const [showCpw, setShowCpw] = useState(false)
  const [registeredMemberNumber, setRegisteredMemberNumber] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Validate Step 1
  const validateStep1 = () => {
    const e: Record<string, string> = {}
    if (!account.username.trim()) e.username = 'Username wajib diisi.'
    else if (account.username.length < 4) e.username = 'Minimal 4 karakter.'
    else if (!/^[a-zA-Z0-9_]+$/.test(account.username)) e.username = 'Hanya huruf, angka, dan garis bawah (_).'

    if (!account.email.trim()) e.email = 'Email wajib diisi.'
    else if (!/\S+@\S+\.\S+/.test(account.email)) e.email = 'Format email tidak valid.'

    if (!account.password) e.password = 'Password wajib diisi.'
    else if (account.password.length < 8) e.password = 'Minimal 8 karakter.'

    if (!account.confirmPassword) e.confirmPassword = 'Ulangi password Anda.'
    else if (account.password !== account.confirmPassword) e.confirmPassword = 'Password tidak cocok.'

    setErrors(e)
    return Object.keys(e).length === 0
  }

  // Validate Step 2
  const validateStep2 = () => {
    const e: Record<string, string> = {}
    if (!biodata.namaLengkap.trim()) e.namaLengkap = 'Nama lengkap wajib diisi sesuai KTP.'
    if (!biodata.tempatLahir.trim()) e.tempatLahir = 'Tempat lahir wajib diisi.'
    if (!biodata.tanggalLahir) e.tanggalLahir = 'Tanggal lahir wajib diisi.'
    if (!biodata.jenisKelamin) e.jenisKelamin = 'Pilih jenis kelamin.'

    const cleanNik = biodata.nik.replace(/\D/g, '')
    if (!cleanNik) e.nik = 'NIK wajib diisi.'
    else if (cleanNik.length !== 16) e.nik = `NIK harus tepat 16 digit angka (saat ini ${cleanNik.length} digit).`

    if (!biodata.alamat.trim()) e.alamat = 'Alamat domisili lengkap wajib diisi.'
    if (!biodata.noTelepon.trim()) e.noTelepon = 'Nomor telepon/WhatsApp wajib diisi.'
    else if (biodata.noTelepon.replace(/\D/g, '').length < 10) e.noTelepon = 'Nomor telepon minimal 10 digit.'

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setErrors({})
    setStep((s) => Math.min(s + 1, 4) as Step)
  }

  const handlePrev = () => {
    setErrors({})
    setStep((s) => Math.max(s - 1, 1) as Step)
  }

  const handleSubmitRegistration = async () => {
    if (!agreed) {
      setErrors({ agreement: 'Anda harus menyetujui ketentuan AD/ART koperasi untuk mendaftar.' })
      return
    }

    setIsSubmitting(true)
    setErrors({})

    try {
      const res = await registerNewMember({
        userId: account.username.toLowerCase(),
        username: account.username.toLowerCase(),
        password: account.password,
        fullName: biodata.namaLengkap.trim(),
        nik: biodata.nik.replace(/\D/g, ''),
        email: account.email.trim(),
        phone: biodata.noTelepon.trim(),
        address: biodata.alamat.trim(),
        occupation: biodata.pekerjaan.trim() || 'Wiraswasta',
        birthDate: biodata.tanggalLahir,
        birthPlace: biodata.tempatLahir.trim(),
        gender: biodata.jenisKelamin,
        ktpImage: biodata.ktpImage || undefined,
      })

      const generatedNum = res?.memberNumber || `CALON-2026-${String(members.length + 1).padStart(3, '0')}`
      setRegisteredMemberNumber(generatedNum)
      setIsSubmitting(false)
      setStep(4)
    } catch (err: any) {
      setIsSubmitting(false)
      const msg = err.message || 'Terjadi kesalahan saat pendaftaran. Pastikan NIK, Email, dan No. Telepon belum pernah terdaftar.'
      setErrors({ submit: msg })
    }
  }

  return (
    <div className="h-[100dvh] flex flex-col md:flex-row font-sans w-[100dvw] overflow-y-auto bg-[#F7F8F5] text-[#17211C]">
      {/* ─── Left column: Multi-step registration form ─── */}
      <section className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 overflow-y-auto">
        <div className="w-full max-w-lg py-4">
          
          {/* Header Bar */}
          <div className="animate-element animate-delay-100 flex items-center justify-between mb-6">
            <button
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#526158] hover:text-[#075D20] transition-colors cursor-pointer group"
            >
              <div className="w-7 h-7 rounded-xl border border-[#DCE3DE] bg-white flex items-center justify-center group-hover:border-[#075D20] group-hover:bg-emerald-50/50 transition-colors shadow-2xs">
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#526158] group-hover:text-[#075D20]" />
              </div>
              <span>Kembali ke Beranda</span>
            </button>

            <button
              onClick={() => onNavigate('login')}
              className="text-xs font-bold text-[#075D20] hover:underline cursor-pointer"
            >
              Sudah punya akun? Masuk
            </button>
          </div>

          <div className="flex flex-col gap-6">
            {/* Title & Badge */}
            <div>
              <div className="animate-element animate-delay-100 flex items-center gap-2 mb-2.5">
                <img
                  src="/assets/logo.png"
                  alt="Logo Koperasi"
                  className="w-7 h-7 object-contain rounded-full bg-white p-0.5 border border-stone-200 shadow-2xs"
                />
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Koperasi Peduli Buruh Migran Indramayu</span>
                </div>
              </div>
              <h1 className="animate-element animate-delay-200 text-3xl sm:text-4xl font-extrabold leading-tight text-[#17211C] tracking-tight">
                {STEPS[step - 1].label}
              </h1>
              <p className="animate-element animate-delay-200 text-xs sm:text-sm text-[#526158] mt-1.5">
                Langkah {step} dari 3 — {STEPS[step - 1].desc}
              </p>
            </div>

            {/* Stepper Progress Bar */}
            <div className="animate-element animate-delay-300 grid grid-cols-4 gap-2">
              {STEPS.map((s) => (
                <div
                  key={s.num}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    step >= s.num ? 'bg-[#075D20]' : 'bg-[#DCE3DE]'
                  }`}
                />
              ))}
            </div>

            {/* ─── STEP 1: Buat Akun Digital ─── */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="animate-element animate-delay-400">
                  <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                    Username <span className="text-red-500">*</span>
                  </label>
                  <GlassInputWrapper>
                    <input
                      type="text"
                      value={account.username}
                      onChange={(e) => setAccount({ ...account, username: e.target.value.toLowerCase().trim() })}
                      placeholder="contoh: dewi_lestari"
                      className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                    />
                  </GlassInputWrapper>
                  {errors.username && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.username}</p>}
                </div>

                <div className="animate-element animate-delay-400">
                  <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                    Alamat Email Aktif <span className="text-red-500">*</span>
                  </label>
                  <GlassInputWrapper>
                    <input
                      type="email"
                      value={account.email}
                      onChange={(e) => setAccount({ ...account, email: e.target.value })}
                      placeholder="contoh: dewi@email.com"
                      className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                    />
                  </GlassInputWrapper>
                  {errors.email && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="animate-element animate-delay-500">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <GlassInputWrapper>
                      <div className="relative">
                        <input
                          type={showPw ? 'text' : 'password'}
                          value={account.password}
                          onChange={(e) => setAccount({ ...account, password: e.target.value })}
                          placeholder="Min. 8 karakter"
                          className="w-full bg-white text-xs sm:text-sm p-3.5 pr-11 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw(!showPw)}
                          className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-[#7A857F]"
                        >
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </GlassInputWrapper>
                    {errors.password && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.password}</p>}
                  </div>

                  <div className="animate-element animate-delay-500">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                      Konfirmasi Password <span className="text-red-500">*</span>
                    </label>
                    <GlassInputWrapper>
                      <div className="relative">
                        <input
                          type={showCpw ? 'text' : 'password'}
                          value={account.confirmPassword}
                          onChange={(e) => setAccount({ ...account, confirmPassword: e.target.value })}
                          placeholder="Ulangi password"
                          className="w-full bg-white text-xs sm:text-sm p-3.5 pr-11 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCpw(!showCpw)}
                          className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-[#7A857F]"
                        >
                          {showCpw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </GlassInputWrapper>
                    {errors.confirmPassword && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.confirmPassword}</p>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="animate-element animate-delay-600 w-full min-h-[44px] rounded-xl bg-[#075D20] hover:bg-[#054919] font-bold text-xs sm:text-sm text-white transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] flex items-center justify-center gap-2 mt-2"
                >
                  <span>Lanjut ke Data KTP</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ─── STEP 2: Biodata KTP ─── */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="animate-element animate-delay-300">
                  <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                    Nama Lengkap (sesuai KTP) <span className="text-red-500">*</span>
                  </label>
                  <GlassInputWrapper>
                    <input
                      type="text"
                      value={biodata.namaLengkap}
                      onChange={(e) => setBiodata({ ...biodata, namaLengkap: e.target.value })}
                      placeholder="contoh: Dewi Lestari"
                      className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                    />
                  </GlassInputWrapper>
                  {errors.namaLengkap && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.namaLengkap}</p>}
                </div>

                <div className="animate-element animate-delay-300">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-[#17211C]">
                      Nomor Induk Kependudukan (NIK 16 Digit) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-mono text-[#526158]">{biodata.nik.length}/16 digit</span>
                  </div>
                  <GlassInputWrapper>
                    <input
                      type="text"
                      maxLength={16}
                      value={biodata.nik}
                      onChange={(e) => setBiodata({ ...biodata, nik: e.target.value.replace(/\D/g, '') })}
                      placeholder="3174xxxxxxxxxxxx"
                      className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl font-mono focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                    />
                  </GlassInputWrapper>
                  {errors.nik && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.nik}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="animate-element animate-delay-400">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                      Tempat Lahir <span className="text-red-500">*</span>
                    </label>
                    <GlassInputWrapper>
                      <input
                        type="text"
                        value={biodata.tempatLahir}
                        onChange={(e) => setBiodata({ ...biodata, tempatLahir: e.target.value })}
                        placeholder="Kota kelahiran"
                        className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                      />
                    </GlassInputWrapper>
                    {errors.tempatLahir && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.tempatLahir}</p>}
                  </div>

                  <div className="animate-element animate-delay-400">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                      Tanggal Lahir <span className="text-red-500">*</span>
                    </label>
                    <GlassInputWrapper>
                      <input
                        type="date"
                        value={biodata.tanggalLahir}
                        onChange={(e) => setBiodata({ ...biodata, tanggalLahir: e.target.value })}
                        className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C]"
                      />
                    </GlassInputWrapper>
                    {errors.tanggalLahir && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.tanggalLahir}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="animate-element animate-delay-500">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">Jenis Kelamin</label>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                      {(['Laki-laki', 'Perempuan', 'Lainnya'] as const).map((genderOption) => (
                        <button
                          key={genderOption}
                          type="button"
                          onClick={() => setBiodata({ ...biodata, jenisKelamin: genderOption })}
                          className={`min-h-[38px] py-2 px-1.5 rounded-xl text-xs font-bold border text-center transition-all cursor-pointer active:scale-[0.98] ${
                            biodata.jenisKelamin === genderOption
                              ? 'bg-emerald-50 border-[#075D20] text-[#075D20] shadow-2xs ring-1 ring-[#075D20]/20'
                              : 'bg-white border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                          }`}
                        >
                          {genderOption}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="animate-element animate-delay-500">
                    <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                      No. WhatsApp / HP <span className="text-red-500">*</span>
                    </label>
                    <GlassInputWrapper>
                      <input
                        type="tel"
                        value={biodata.noTelepon}
                        onChange={(e) => setBiodata({ ...biodata, noTelepon: e.target.value })}
                        placeholder="08xxxxxxxxxx"
                        className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F]"
                      />
                    </GlassInputWrapper>
                    {errors.noTelepon && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.noTelepon}</p>}
                  </div>
                </div>

                <div className="animate-element animate-delay-500">
                  <label className="text-xs font-bold text-[#17211C] block mb-1.5">
                    Alamat Domisili KTP <span className="text-red-500">*</span>
                  </label>
                  <GlassInputWrapper>
                    <textarea
                      rows={2}
                      value={biodata.alamat}
                      onChange={(e) => setBiodata({ ...biodata, alamat: e.target.value })}
                      placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota"
                      className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F] resize-none"
                    />
                  </GlassInputWrapper>
                  {errors.alamat && <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.alamat}</p>}
                </div>

                {/* Upload Foto KTP */}
                <div className="animate-element animate-delay-500">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-[#17211C] flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#075D20]" />
                      <span>Upload Foto e-KTP</span>
                      <span className="text-[10px] font-normal text-[#526158]">(Opsional / Mempercepat Verifikasi)</span>
                    </label>
                    {biodata.ktpImage && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        ✓ Terunggah
                      </span>
                    )}
                  </div>

                  {!biodata.ktpImage ? (
                    <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#DCE3DE] hover:border-[#075D20] rounded-2xl cursor-pointer bg-white/70 hover:bg-emerald-50/20 transition-all text-center group">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            const reader = new FileReader()
                            reader.onload = (ev) => {
                              setBiodata((prev) => ({ ...prev, ktpImage: ev.target?.result as string }))
                            }
                            reader.readAsDataURL(file)
                          }
                        }}
                      />
                      <UploadCloud className="w-6 h-6 text-[#7A857F] group-hover:text-[#075D20] mb-1.5 transition-colors" />
                      <span className="text-xs font-semibold text-[#17211C]">Klik untuk unggah foto e-KTP</span>
                      <span className="text-[10px] text-[#7A857F] mt-0.5">Format JPG, PNG (Maks 5MB)</span>
                    </label>
                  ) : (
                    <div className="rounded-2xl border border-emerald-200 bg-white p-2.5 flex items-center gap-3 shadow-xs">
                      <img
                        src={biodata.ktpImage}
                        alt="Preview KTP"
                        className="w-16 h-12 object-cover rounded-xl border border-stone-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-[#17211C] truncate">Foto e-KTP Terlampir</div>
                        <div className="text-[10px] text-emerald-700">Dapat dilihat oleh Sekretaris & Ketua</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBiodata((prev) => ({ ...prev, ktpImage: '' }))}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Hapus foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex-1 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm text-[#526158] border border-[#DCE3DE] bg-white hover:bg-[#F7F8F5] active:scale-[0.98] cursor-pointer transition-all"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex-[2] min-h-[44px] rounded-xl font-bold text-xs sm:text-sm text-white bg-[#075D20] hover:bg-[#054919] cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Lanjut ke Konfirmasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ─── STEP 3: Konfirmasi & Pernyataan ─── */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="animate-element animate-delay-300 p-4 rounded-2xl bg-white border border-[#DCE3DE] shadow-xs divide-y divide-[#F0F3EF] text-xs">
                  <div className="pb-2.5 font-bold text-[#17211C] flex items-center justify-between">
                    <span>Ringkasan Data Calon Anggota</span>
                    <span className="text-[10px] font-mono text-[#075D20] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      e-KTP Valid
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#7A857F]">Nama Lengkap</span>
                    <span className="font-bold text-[#17211C]">{biodata.namaLengkap}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#7A857F]">NIK (16 Digit)</span>
                    <span className="font-mono font-bold text-[#17211C]">{biodata.nik}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#7A857F]">Jenis Kelamin</span>
                    <span className="font-bold text-[#17211C]">{biodata.jenisKelamin}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#7A857F]">Username / Email</span>
                    <span className="text-[#17211C]">{account.username} ({account.email})</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-[#7A857F]">No. WhatsApp</span>
                    <span className="font-mono text-[#17211C]">{biodata.noTelepon}</span>
                  </div>
                  {biodata.ktpImage && (
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-[#7A857F]">Lampiran Foto KTP</span>
                      <img
                        src={biodata.ktpImage}
                        alt="KTP Preview"
                        className="w-14 h-9 object-cover rounded border border-stone-200 shadow-2xs"
                      />
                    </div>
                  )}
                </div>

                <div className="animate-element animate-delay-400 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 text-xs space-y-1">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700" />
                    <span>Ketentuan Setoran Simpanan Pokok</span>
                  </div>
                  <p className="leading-relaxed text-amber-900/90 text-[11px]">
                    Setelah pendaftaran online dikirim, calon anggota dapat menyetorkan <strong>Simpanan Pokok Rp 1.000.000</strong> (atau minimal Rp 500.000 untuk langsung membuka fasilitas pinjaman) di kasir bendahara kantor koperasi saat verifikasi berkas.
                  </p>
                </div>

                <label className="animate-element animate-delay-500 flex items-start gap-2.5 p-3 rounded-2xl border border-[#DCE3DE] bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 rounded text-[#075D20] focus:ring-[#075D20] cursor-pointer"
                  />
                  <span className="text-xs text-[#17211C] leading-relaxed">
                    Saya menyatakan data yang diisi benar sesuai e-KTP dan bersedia mematuhi AD/ART Koperasi Konsumen Desa Peduli Buruh Migran Indramayu.
                  </span>
                </label>
                {errors.agreement && <p className="text-xs text-red-600 font-medium">{errors.agreement}</p>}
                {errors.submit && (
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 animate-in fade-in">
                    <span className="font-bold text-red-800">Gagal:</span>
                    <span className="leading-relaxed">{errors.submit}</span>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handlePrev}
                    className="flex-1 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm text-[#526158] border border-[#DCE3DE] bg-white hover:bg-[#F7F8F5] active:scale-[0.98] cursor-pointer transition-all disabled:opacity-50"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || !agreed}
                    onClick={handleSubmitRegistration}
                    className="flex-[2] min-h-[44px] rounded-xl font-bold text-xs sm:text-sm text-white bg-[#075D20] hover:bg-[#054919] cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <span>Mendaftarkan Data...</span>
                    ) : (
                      <>
                        <span>Kirim Pendaftaran</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ─── STEP 4: Sukses ─── */}
            {step === 4 && (
              <div className="animate-element animate-delay-100 text-center py-4 space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#075D20] flex items-center justify-center mx-auto shadow-md shadow-emerald-700/10">
                  <Check className="w-8 h-8 stroke-[2.5]" />
                </div>

                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
                    Pendaftaran Berhasil!
                  </h2>
                  <p className="text-xs sm:text-sm text-[#526158] mt-1">
                    Selamat, {biodata.namaLengkap}! Data calon anggota Anda telah terdaftar resmi di sistem koperasi.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#091510] text-white border border-[#0e1f18] text-center shadow-lg space-y-1 max-w-sm mx-auto">
                  <div className="text-[10px] text-stone-400 uppercase tracking-wider font-mono">
                    Nomor Registrasi Resmi
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-emerald-400">
                    {registeredMemberNumber || 'CALON-2026-NEW'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#DCE3DE] text-left text-xs space-y-2 max-w-sm mx-auto">
                  <div className="font-bold text-[#17211C]">Petunjuk Selanjutnya:</div>
                  <p className="text-[#526158] leading-relaxed">
                    1. Kunjungi kantor koperasi di <strong>{COOPERATIVE_INFO.ADDRESS}</strong> ({COOPERATIVE_INFO.VILLAGE_LOCATION}).<br />
                    2. Bawa e-KTP fisik asli untuk verifikasi berkas oleh Sekretaris & Ketua.<br />
                    3. Setor Simpanan Pokok (Rp 1.000.000 atau minimal Rp 500.000) untuk aktivasi hak pinjaman & Buku Anggota resmi.
                  </p>
                </div>

                <div className="flex gap-3 justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="min-h-[44px] px-6 rounded-xl font-bold text-xs sm:text-sm text-white bg-[#075D20] hover:bg-[#054919] cursor-pointer shadow-xs hover:shadow-md active:scale-[0.98] flex items-center gap-2 transition-all"
                  >
                    <span>Masuk ke Akun Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="min-h-[44px] px-5 rounded-xl font-semibold text-xs sm:text-sm text-[#526158] border border-[#DCE3DE] bg-white hover:bg-[#F7F8F5] active:scale-[0.98] cursor-pointer transition-all"
                  >
                    Ke Beranda
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* ─── Right column: hero image + testimonials (21st.dev style) ─── */}
      <section className="hidden lg:block flex-1 relative p-4 xl:p-6">
        <div
          className="animate-slide-right animate-delay-300 absolute inset-4 xl:inset-6 rounded-3xl bg-cover bg-center overflow-hidden shadow-2xl border border-stone-800"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&h=900&fit=crop&auto=format')`,
          }}
        >
          {/* Subtle dark gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#091510] via-[#091510]/60 to-black/40" />

          {/* Top Badge */}
          <div className="absolute top-8 left-8 right-8 flex items-center justify-between text-white/90">
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Ekonomi Gotong Royong Terpercaya</span>
            </div>
            <span className="font-mono text-xs text-white/70 bg-black/40 px-3 py-1 rounded-full backdrop-blur-md">
              Kemenkop RI
            </span>
          </div>

          {/* Testimonials at bottom */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 px-8 w-full justify-center">
            <TestimonialCard testimonial={REGISTER_TESTIMONIALS[0]} delay="animate-delay-1000" />
            <div className="hidden xl:flex">
              <TestimonialCard testimonial={REGISTER_TESTIMONIALS[1]} delay="animate-delay-1200" />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
