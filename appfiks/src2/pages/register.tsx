import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { HOME_BY_ROLE } from "@/config/access";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextArea, TextInput } from "@/components/common/Field";
import { registerAccount } from "@/services/authService";

const blank = { username: "", email: "", password: "", confirm: "", fullName: "", nik: "", birthPlace: "", birthDate: "", phone: "", address: "", occupation: "" };

/**
 * Pendaftaran calon anggota (online): langkah 1 akun, langkah 2 biodata.
 * Membuat akun berperan calon_anggota + data calon (status Menunggu Verifikasi).
 * Mendaftar TIDAK otomatis menjadikan anggota aktif: berkas fisik & simpanan pokok diproses offline.
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const { loginAs } = useAuth();
  const { members, registerNewMember } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [f, setF] = useState(blank);
  const [error, setError] = useState("");
  const set = (k: keyof typeof blank, v: string) => setF((s) => ({ ...s, [k]: v }));

  const next = () => {
    if (!/^[A-Za-z0-9_.]{4,20}$/.test(f.username)) return setError("Username 4-20 karakter (huruf, angka, _ atau .).");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setError("Format email tidak valid.");
    if (f.password.length < 8) return setError("Password minimal 8 karakter.");
    if (f.password !== f.confirm) return setError("Konfirmasi password tidak sama.");
    setError(""); setStep(2);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.fullName.trim()) return setError("Nama lengkap wajib diisi.");
    if (!/^\d{16}$/.test(f.nik)) return setError("NIK harus 16 digit angka.");
    if (members.some((m) => m.nik === f.nik)) return setError("NIK sudah terdaftar.");
    if (!f.birthPlace.trim() || !f.birthDate) return setError("Tempat dan tanggal lahir wajib diisi.");
    if (!/^[0-9+\-\s]{8,16}$/.test(f.phone)) return setError("Nomor telepon tidak valid.");
    if (!f.address.trim() || !f.occupation.trim()) return setError("Alamat dan pekerjaan wajib diisi.");

    const memberId = `MEM-${String(members.length + 1).padStart(3, "0")}`;
    const acc = registerAccount({ username: f.username, email: f.email, password: f.password, fullName: f.fullName, phone: f.phone, memberId });
    if (!acc.ok) { setError(acc.message); setStep(1); return; }

    registerNewMember({ userId: acc.user.id, fullName: f.fullName.trim(), nik: f.nik, email: f.email.trim(), phone: f.phone.trim(), address: f.address.trim(), occupation: f.occupation.trim(), birthDate: f.birthDate, birthPlace: f.birthPlace.trim() });
    const session = loginAs(acc.user);
    navigate(HOME_BY_ROLE[session.role], { replace: true });
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-bold text-[#17211C]">Daftar Calon Anggota</h1><p className="text-xs text-[#526158] mt-1">Langkah {step} dari 2 — {step === 1 ? "Buat akun" : "Isi biodata"}</p></div>
      <div className="h-1.5 rounded-full bg-[#F0F3EF] overflow-hidden"><div className="h-full bg-[#0B6B4F] transition-all" style={{ width: step === 1 ? "50%" : "100%" }} /></div>

      <form onSubmit={submit} className="space-y-3 text-xs">
        {step === 1 ? (<>
          <Field label="Username"><TextInput value={f.username} onChange={(e) => set("username", e.target.value)} autoComplete="username" /></Field>
          <Field label="Email"><TextInput type="email" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
          <Field label="Password" hint="Minimal 8 karakter"><TextInput type="password" value={f.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Konfirmasi Password"><TextInput type="password" value={f.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" /></Field>
          <FormError message={error} />
          <Button type="button" className="w-full" onClick={next}>Lanjut</Button>
        </>) : (<>
          <Field label="Nama Lengkap (sesuai KTP)"><TextInput value={f.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
          <Field label="NIK" hint="16 digit"><TextInput inputMode="numeric" maxLength={16} value={f.nik} onChange={(e) => set("nik", e.target.value.replace(/\D/g, ""))} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Tempat Lahir"><TextInput value={f.birthPlace} onChange={(e) => set("birthPlace", e.target.value)} /></Field><Field label="Tanggal Lahir"><TextInput type="date" value={f.birthDate} onChange={(e) => set("birthDate", e.target.value)} /></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Telepon"><TextInput value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field><Field label="Pekerjaan"><TextInput value={f.occupation} onChange={(e) => set("occupation", e.target.value)} /></Field></div>
          <Field label="Alamat"><TextArea value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <p className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">Setelah mendaftar, Anda berstatus <b>calon anggota</b>. Datang ke kantor untuk verifikasi berkas dan membayar Simpanan Pokok Rp1.000.000 agar aktif.</p>
          <FormError message={error} />
          <div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => { setError(""); setStep(1); }}>Kembali</Button><Button type="submit" className="flex-1">Daftar</Button></div>
        </>)}
      </form>
      <p className="text-center text-xs text-[#526158]">Sudah punya akun? <Link to={ROUTES.auth.login} className="font-semibold text-[#0B6B4F] hover:underline">Masuk</Link></p>
    </div>
  );
}
