import React, { useState, useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  autentikasiActions,
  fetchMe,
} from "@/store/slices/autentikasiSlice";
import { authService } from "@/services/api/authService";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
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
} from "lucide-react";

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );
  const memberProfile = currentUser.anggota;

  const [activeTab, setActiveTab] = useState<"profile" | "password">(
    "profile",
  );

  // Profile Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isUrlMode, setIsUrlMode] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(currentUser.name || "");
      setEmail(currentUser.email || "");
      setPhone(
        currentUser.phone || memberProfile?.nomor_telepon || "",
      );
      setAddress(memberProfile?.alamat || "");
      setAvatarUrl(currentUser.avatarUrl || "");
      setProfileMessage(null);
      setPasswordMessage(null);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [isOpen, currentUser, memberProfile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileMessage({
        type: "error",
        text: "Format file harus berupa gambar (JPG, PNG, atau WEBP).",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setProfileMessage({
        type: "error",
        text: "Ukuran foto maksimal adalah 2MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        setProfileMessage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setProfileMessage({
        type: "error",
        text: "Nama lengkap wajib diisi.",
      });
      return;
    }

    setProfileSaving(true);
    setProfileMessage(null);

    try {
      const safeServerAvatar =
        avatarUrl && !avatarUrl.startsWith("data:") && avatarUrl.length <= 2048
          ? avatarUrl
          : undefined;

      const res = await authService.updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        ...(safeServerAvatar ? { avatar_url: safeServerAvatar } : {}),
      });

      // Sinkronkan state lokal secara optimis & muat ulang profil dari backend
      dispatch(
        autentikasiActions.setCurrentUser({
          role: currentUser.role,
          user: {
            ...currentUser,
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            avatarUrl: avatarUrl || currentUser.avatarUrl,
            anggota: memberProfile
              ? {
                  ...memberProfile,
                  nama_lengkap: name.trim(),
                  email: email.trim(),
                  nomor_telepon: phone.trim(),
                  alamat: address.trim(),
                }
              : memberProfile,
          },
        }),
      );
      void dispatch(fetchMe());

      setProfileMessage({
        type: "success",
        text: res.message || "Profil berhasil diperbarui.",
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memperbarui profil. Silakan coba beberapa saat lagi.";
      setProfileMessage({ type: "error", text: msg });
    } finally {
      setProfileSaving(false);
    }
  };

  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: "", color: "bg-stone-200" };
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (pass.length >= 10) score += 1;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass) || /[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, label: "Lemah", color: "bg-rose-500" };
    if (score <= 3) return { score: 2, label: "Cukup", color: "bg-amber-500" };
    return { score: 3, label: "Kuat", color: "bg-[#09A46E]" };
  };

  const strength = getPasswordStrength(newPassword);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (!currentPassword) {
      setPasswordMessage({
        type: "error",
        text: "Kata sandi saat ini wajib diisi.",
      });
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMessage({
        type: "error",
        text: "Kata sandi baru minimal harus 8 karakter.",
      });
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordMessage({
        type: "error",
        text: "Kata sandi baru harus berbeda dengan kata sandi saat ini.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "Konfirmasi kata sandi baru tidak cocok.",
      });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordMessage({
        type: "success",
        text: res.message || "Kata sandi berhasil diperbarui.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengganti kata sandi. Periksa kata sandi saat ini Anda.";
      setPasswordMessage({ type: "error", text: msg });
    } finally {
      setPasswordSaving(false);
    }
  };

  const getRoleLabel = () => {
    switch (currentUser.role) {
      case "ketua":
        return "Ketua Pengurus";
      case "bendahara":
        return "Bendahara Koperasi";
      case "sekretaris":
        return "Sekretaris Koperasi";
      case "pengawas":
        return "Badan Pengawas";
      case "calon_anggota":
        return "Calon Anggota";
      default:
        return memberProfile?.nomor_anggota
          ? `Anggota (${memberProfile.nomor_anggota})`
          : "Anggota Koperasi";
    }
  };

  const userInitial = currentUser.name
    ? currentUser.name.charAt(0).toUpperCase()
    : "U";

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
        <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-[#F8FAF7] via-[#E8F7F1]/60 to-[#F8FAF7] border border-[#DCE3DE] shadow-2xs">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-xs"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-[#09A46E] text-white font-extrabold text-lg flex items-center justify-center shadow-xs">
                  {userInitial}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#09A46E] border-2 border-white" />
            </div>

            <div className="min-w-0">
              <div className="font-bold text-[#17211C] text-sm sm:text-base leading-tight truncate">
                {currentUser.name || "Pengguna Koperasi"}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8F7F1] text-[#09A46E] border border-[#09A46E]/25">
                  <ShieldCheck size={12} className="text-[#09A46E]" />
                  {getRoleLabel()}
                </span>
                {memberProfile?.nomor_anggota && (
                  <span className="text-[11px] font-mono text-[#526158] font-medium">
                    NIA: {memberProfile.nomor_anggota}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="flex items-center gap-2 p-1 bg-[#F0F3EF] rounded-xl border border-[#DCE3DE] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-all ${
              activeTab === "profile"
                ? "bg-white text-[#09A46E] font-bold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            <User size={15} />
            <span>Profil & Kontak</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("password")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-all ${
              activeTab === "password"
                ? "bg-white text-[#09A46E] font-bold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            <KeyRound size={15} />
            <span>Keamanan & Kata Sandi</span>
          </button>
        </div>

        {/* ─── TAB 1: PROFIL & KONTAK ─── */}
        {activeTab === "profile" && (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            {profileMessage && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                  profileMessage.type === "success"
                    ? "bg-[#E8F7F1] border-[#09A46E]/30 text-[#064E3B]"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {profileMessage.type === "success" ? (
                  <CheckCircle2
                    size={16}
                    className="text-[#09A46E] shrink-0 mt-0.5"
                  />
                ) : (
                  <AlertCircle
                    size={16}
                    className="text-rose-600 shrink-0 mt-0.5"
                  />
                )}
                <span>{profileMessage.text}</span>
              </div>
            )}

            {/* Avatar Section */}
            <div className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7] space-y-3">
              <label className="block text-xs font-bold text-[#526158] uppercase tracking-wider">
                Foto Profil Pengguna
              </label>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-[#DCE3DE] shadow-xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[#09A46E] text-white font-extrabold text-xl flex items-center justify-center shadow-xs">
                      {name ? name.charAt(0).toUpperCase() : userInitial}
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
                      icon={<Camera size={14} />}
                    >
                      Pilih dari Komputer
                    </Button>

                    <button
                      type="button"
                      onClick={() => setIsUrlMode(!isUrlMode)}
                      className="text-xs text-[#09A46E] hover:underline font-semibold px-2 py-1 cursor-pointer"
                    >
                      {isUrlMode ? "Tutup URL" : "Gunakan URL Foto"}
                    </button>

                    {avatarUrl && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setAvatarUrl("")}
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
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none bg-white"
                    />
                  )}

                  <p className="text-[11px] text-[#7A857F]">
                    Format disarankan: JPG, PNG, atau WEBP. Ukuran maks 2MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-bold text-[#526158] mb-1">
                Nama Lengkap <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkap Anda"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium text-[#17211C] bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-[#526158] mb-1 flex items-center gap-1.5">
                  <Mail size={13} className="text-[#7A857F]" />
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium text-[#17211C] bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#526158] mb-1 flex items-center gap-1.5">
                  <Phone size={13} className="text-[#7A857F]" />
                  Nomor WhatsApp / Telepon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08123456789"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium text-[#17211C] bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#526158] mb-1 flex items-center gap-1.5">
                <MapPin size={13} className="text-[#7A857F]" />
                Alamat Domisili
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat lengkap tempat tinggal saat ini..."
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium text-[#17211C] bg-white"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#DCE3DE]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={profileSaving}
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Tutup
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={profileSaving}
                loadingText="Menyimpan..."
                className="w-full sm:w-auto"
              >
                Simpan Perubahan
              </Button>
            </div>
          </form>
        )}

        {/* ─── TAB 2: KEAMANAN & KATA SANDI ─── */}
        {activeTab === "password" && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-start gap-2.5 text-xs text-amber-900">
              <Lock size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Tips Keamanan:</strong> Gunakan minimal 8 karakter.
                Kombinasikan huruf besar, kecil, serta angka untuk perlindungan
                akun yang optimal.
              </div>
            </div>

            {passwordMessage && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                  passwordMessage.type === "success"
                    ? "bg-[#E8F7F1] border-[#09A46E]/30 text-[#064E3B]"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {passwordMessage.type === "success" ? (
                  <CheckCircle2
                    size={16}
                    className="text-[#09A46E] shrink-0 mt-0.5"
                  />
                ) : (
                  <AlertCircle
                    size={16}
                    className="text-rose-600 shrink-0 mt-0.5"
                  />
                )}
                <span>{passwordMessage.text}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#526158] mb-1">
                Kata Sandi Saat Ini <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi lama Anda"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A857F] hover:text-[#17211C] p-1 cursor-pointer"
                >
                  {showCurrentPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526158] mb-1">
                Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A857F] hover:text-[#17211C] p-1 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#7A857F]">Kekuatan Sandi:</span>
                    <span className="font-bold text-[#17211C]">
                      {strength.label}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#F0F3EF] rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 1 ? strength.color : "bg-transparent"
                      }`}
                      style={{ width: "33.3%" }}
                    />
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 2 ? strength.color : "bg-transparent"
                      }`}
                      style={{ width: "33.3%" }}
                    />
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.score >= 3 ? strength.color : "bg-transparent"
                      }`}
                      style={{ width: "33.3%" }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526158] mb-1">
                Ulangi Kata Sandi Baru <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full pl-3.5 pr-10 py-2 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:ring-1 focus:ring-[#09A46E]/20 focus:outline-none font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A857F] hover:text-[#17211C] p-1 cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>

              {confirmPassword && (
                <div className="mt-1 text-[11px] font-medium flex items-center gap-1">
                  {newPassword === confirmPassword ? (
                    <span className="text-[#09A46E] flex items-center gap-1">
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

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#DCE3DE]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={passwordSaving}
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Tutup
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={passwordSaving}
                loadingText="Memperbarui..."
                disabled={
                  confirmPassword !== "" && newPassword !== confirmPassword
                }
                className="w-full sm:w-auto"
              >
                Perbarui Kata Sandi
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

export default ProfileSettingsModal;
