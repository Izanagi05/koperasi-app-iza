import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { demoCredentials, resetPassword } from "@/services/authService";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? "");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const stored = JSON.parse(sessionStorage.getItem("ksp.reset.v1") ?? "null") as { email: string; code: string; expires: number } | null;
    if (!stored || stored.email !== email.trim().toLowerCase() || stored.code !== code.trim() || stored.expires < Date.now()) return setError("Kode salah atau sudah kedaluwarsa.");
    if (pw.length < 8) return setError("Password minimal 8 karakter.");
    if (pw !== confirm) return setError("Konfirmasi password tidak sama.");
    if (demoCredentials().some((c) => c.email.toLowerCase() === email.trim().toLowerCase())) return setError("Akun demo tidak dapat diubah passwordnya.");
    if (!resetPassword(email, pw)) return setError("Akun tidak ditemukan.");
    sessionStorage.removeItem("ksp.reset.v1");
    setDone(true);
    window.setTimeout(() => navigate(ROUTES.auth.login, { replace: true }), 1200);
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-bold text-[#17211C]">Atur Password Baru</h1><p className="text-xs text-[#526158] mt-1">Masukkan kode reset dan password baru.</p></div>
      {done ? <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">Password diperbarui. Mengalihkan ke halaman login...</p> : (
        <form onSubmit={submit} className="space-y-3 text-xs">
          <Field label="Email"><TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Kode Reset (6 digit)"><TextInput inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="Password Baru" hint="Minimal 8 karakter"><TextInput type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Konfirmasi Password"><TextInput type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Field>
          <FormError message={error} />
          <Button type="submit" className="w-full">Simpan Password</Button>
        </form>
      )}
      <p className="text-center text-xs"><Link to={ROUTES.auth.login} className="font-semibold text-[#0B6B4F] hover:underline">← Kembali ke login</Link></p>
    </div>
  );
}
