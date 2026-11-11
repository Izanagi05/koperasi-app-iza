import React, { useState, useEffect, useRef } from 'react'
import { useApp } from '../../context/AppContext'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import {
  User,
  KeyRound,
  ShieldCheck,
  Camera,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Trash2,
  Lock,
} from 'lucide-react'

interface ProfileSettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { currentUser, members, updateUserProfile, changeUserPassword } = useApp()

  const memberProfile = members.find(
    (m) =>
      (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
      (currentUser.memberId && String(m.id) === String(currentUser.memberId)) ||
      (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
  )

  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile')

  // Profile Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isUrlMode, setIsUrlMode] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Populate data when modal opens
  useEffect(() => {
    if (isOpen) {
      setName(currentUser.name || '')
      setEmail(currentUser.email || '')
      setPhone(currentUser.phone || memberProfile?.phone || '')
      setAddress(memberProfile?.address || '')
      setAvatarUrl(currentUser.avatarUrl || '')
      setProfileMessage(null)
      setPasswordMessage(null)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    }
  }, [isOpen, currentUser, memberProfile])

  // Handle image upload from computer
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setProfileMessage({ type: 'error', text: 'Format file harus berupa gambar (JPG, PNG, atau WEBP).' })
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setProfileMessage({ type: 'error', text: 'Ukuran foto maksimal adalah 2MB.' })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result)
        setProfileMessage(null)
      }
    }
    reader.readAsDataURL(file)
  }

  // Handle Profile Submit
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setProfileMessage({ type: 'error', text: 'Nama lengkap wajib diisi.' })
      return
    }

    setProfileSaving(true)
    setProfileMessage(null)

    try {
      const res = await updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        avatarUrl: avatarUrl || undefined,
      })
      setProfileMessage({ type: 'success', text: res.message || 'Profil berhasil diperbarui.' })
    } catch (err: any) {
      setProfileMessage({
        type: 'error',
        text: err.message || 'Gagal memperbarui profil. Silakan coba beberapa saat lagi.',
      })
    } finally {
      setProfileSaving(false)
    }
  }

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-stone-200' }
    let score = 0
    if (pass.length >= 6) score += 1
    if (pass.length >= 8) score += 1
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score += 1

    if (score <= 1) return { score: 1, label: 'Lemah', color: 'bg-rose-500' }
    if (score <= 3) return { score: 2, label: 'Cukup', color: 'bg-amber-500' }
    return { score: 3, label: 'Kuat', color: 'bg-emerald-600' }
  }

  const strength = getPasswordStrength(newPassword)

  // Handle Password Submit
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)

    if (!currentPassword) {
      setPasswordMessage({ type: 'error', text: 'Kata sandi saat ini wajib diisi.' })
      return
    }

    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'Kata sandi baru minimal harus 6 karakter.' })
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' })
      return
    }

    setPasswordSaving(true)
    try {
      const res = await changeUserPassword(currentPassword, newPassword)
      setPasswordMessage({ type: 'success', text: res.message || 'Kata sandi berhasil diperbarui.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordMessage({
        type: 'error',
        text: err.message || 'Gagal mengganti kata sandi. Periksa kata sandi saat ini Anda.',
      })
    } finally {
      setPasswordSaving(false)
    }
  }

  // Format readable role
  const getRoleLabel = () => {
    switch (currentUser.role) {
      case 'ketua':
        return 'Ketua Pengurus'
      case 'bendahara':
        return 'Bendahara Koperasi'
      case 'sekretaris':
        return 'Sekretaris Koperasi'
      case 'pengawas':
        return 'Badan Pengawas'
      case 'calon_anggota':
        return 'Calon Anggota'
      default:
        return memberProfile?.memberNumber
          ? `Anggota (${memberProfile.memberNumber})`
          : 'Anggota Koperasi'
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pengaturan Akun & Profil"
      subtitle="Kelola identitas, nomor kontak, serta kata sandi keamanan Anda"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* User Summary Pill */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-stone-50 via-emerald-50/40 to-stone-50 border border-stone-200/90 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-xs"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white font-extrabold text-lg flex items-center justify-center shadow-xs">
                  {currentUser.name.charAt(0)}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white" />
            </div>

            <div>
              <div className="font-bold text-stone-900 text-sm sm:text-base leading-tight">
                {currentUser.name}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100/80 text-emerald-800 border border-emerald-300/50">
                  <ShieldCheck size={12} className="text-emerald-700" />
                  {getRoleLabel()}
                </span>
                {memberProfile?.memberNumber && (
                  <span className="text-[11px] font-mono text-stone-500 font-medium">
                    NIA: {memberProfile.memberNumber}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="flex items-center gap-2 p-1 bg-stone-100 rounded-xl border border-stone-200/80 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-all ${
              activeTab === 'profile'
                ? 'bg-white text-emerald-900 font-bold shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <User size={15} />
            <span>Profil & Kontak</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('password')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-all ${
              activeTab === 'password'
                ? 'bg-white text-emerald-900 font-bold shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <KeyRound size={15} />
            <span>Keamanan & Kata Sandi</span>
          </button>
        </div>

        {/* ─── TAB 1: PROFIL & KONTAK ─── */}
        {activeTab === 'profile' && (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {profileMessage && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs animate-in fade-in duration-200 ${
                  profileMessage.type === 'success'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50/80 border-rose-200 text-rose-800'
                }`}
              >
                {profileMessage.type === 'success' ? (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{profileMessage.text}</span>
              </div>
            )}

            {/* Avatar Section */}
            <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Foto Profil Pengguna
              </label>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative group shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-stone-300 shadow-xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-emerald-800 text-white font-extrabold text-xl flex items-center justify-center shadow-xs">
                      {name ? name.charAt(0) : 'U'}
                    </div>
                  )}
                </div>

                <div className="space-y-2 flex-1 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                    />

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs border-stone-300 text-stone-700 hover:bg-stone-100 font-semibold"
                      icon={<Camera size={14} />}
                    >
                      Pilih dari Komputer
                    </Button>

                    <button
                      type="button"
                      onClick={() => setIsUrlMode(!isUrlMode)}
                      className="text-xs text-emerald-800 hover:underline font-semibold px-2 py-1 cursor-pointer"
                    >
                      {isUrlMode ? 'Tutup URL' : 'Gunakan URL Foto'}
                    </button>

                    {avatarUrl && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setAvatarUrl('')}
                        className="text-xs text-rose-700 hover:bg-rose-50 hover:border-rose-200 font-semibold"
                        icon={<Trash2 size={13} />}
                      >
                        Hapus Foto
                      </Button>
                    )}
                  </div>

                  {isUrlMode && (
                    <input
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://contoh.com/foto-profil.jpg"
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none bg-white"
                    />
                  )}

                  <p className="text-[11px] text-stone-500">
                    Format disarankan: JPG, PNG, atau WEBP. Ukuran maks 2MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nama Lengkap <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkap Anda"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium text-stone-900 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Alamat Email */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1.5">
                  <Mail size={13} className="text-stone-400" />
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium text-stone-900 bg-white"
                />
              </div>

              {/* Nomor Telepon / WA */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1.5">
                  <Phone size={13} className="text-stone-400" />
                  Nomor WhatsApp / Telepon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08123456789"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium text-stone-900 bg-white"
                />
              </div>
            </div>

            {/* Alamat Domisili */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1.5">
                <MapPin size={13} className="text-stone-400" />
                Alamat Domisili
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Contoh: Desa Juntinyuat, RT 02 / RW 04, Kec. Juntinyuat, Kab. Indramayu"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium text-stone-900 bg-white"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-stone-200/80">
              <Button type="button" variant="secondary" size="sm" onClick={onClose} className="w-full sm:w-auto">
                Tutup
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={profileSaving}
                className="w-full sm:w-auto bg-emerald-800 hover:bg-emerald-900 font-semibold shadow-xs"
              >
                {profileSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        )}

        {/* ─── TAB 2: KEAMANAN & KATA SANDI ─── */}
        {activeTab === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-start gap-2.5 text-xs text-amber-900">
              <Lock size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Tips Keamanan:</strong> Gunakan minimal 6 karakter. Untuk perlindungan optimal, kombinasikan huruf besar, kecil, serta angka.
              </div>
            </div>

            {passwordMessage && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs animate-in fade-in duration-200 ${
                  passwordMessage.type === 'success'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50/80 border-rose-200 text-rose-800'
                }`}
              >
                {passwordMessage.type === 'success' ? (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{passwordMessage.text}</span>
              </div>
            )}

            {/* Password Saat Ini */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Kata Sandi Saat Ini <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi lama Anda"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                >
                  {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Password Baru */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-500">Kekuatan Sandi:</span>
                    <span className="font-bold text-stone-800">{strength.label}</span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 1 ? strength.color : 'bg-transparent'
                      }`}
                      style={{ width: '33.3%' }}
                    />
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 2 ? strength.color : 'bg-transparent'
                      }`}
                      style={{ width: '33.3%' }}
                    />
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 3 ? strength.color : 'bg-transparent'
                      }`}
                      style={{ width: '33.3%' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Konfirmasi Password Baru */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Ulangi Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {confirmPassword && (
                <div className="mt-1 text-[11px] font-medium flex items-center gap-1">
                  {newPassword === confirmPassword ? (
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 size={13} /> Kata sandi cocok
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center gap-1">
                      <AlertCircle size={13} /> Kata sandi belum cocok
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-stone-200/80">
              <Button type="button" variant="secondary" size="sm" onClick={onClose} className="w-full sm:w-auto">
                Tutup
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={passwordSaving || (confirmPassword !== '' && newPassword !== confirmPassword)}
                className="w-full sm:w-auto bg-emerald-800 hover:bg-emerald-900 font-semibold shadow-xs"
              >
                {passwordSaving ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
