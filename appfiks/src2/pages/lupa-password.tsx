import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { emailExists } from "@/services/authService";

const RESET_KEY = "ksp.reset.v1";

/**
 * Simulasi lupa password tanpa server email: kode 6 digit ditampilkan di layar.
 * Di produksi: kirim tautan/kode ke email lewat backend (authApi.forgotPassword).
 */
export default function LupaPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError("Format email tidak valid.");
    // Pesan sama baik email ada maupun tidak (tidak membocorkan keberadaan akun) - kode hanya dibuat bila ada.
    if (emailExists(email)) {
      const c = String(Math.floor(100000 + Math.random() * 900000));
      sessionStorage.setItem(RESET_KEY, JSON.stringify({ email: email.trim().toLowerCase(), code: c, expires: Date.now() + 15 * 60_000 }));
      setCode(c);
    } else setCode("------");
    setError("");
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-xl font-bold text-[#17211C]">Lupa Password</h1><p className="text-xs text-[#526158] mt-1">Masukkan email akun Anda untuk mendapatkan kode reset.</p></div>
      {code === null ? (
        <form onSubmit={submit} className="space-y-3 text-xs">
          <Field label="Email"><TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <FormError message={error} />
          <Button type="submit" className="w-full">Kirim Kode</Button>
        </form>
      ) : (
        <div className="space-y-3 text-xs">
          <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 leading-relaxed">Jika email terdaftar, kode reset dikirim. <b>Mode simulasi</b> (tanpa server email): kode Anda <span className="font-mono font-bold text-base">{code}</span>, berlaku 15 menit.</p>
          <Button className="w-full" onClick={() => navigate(ROUTES.auth.resetPassword, { state: { email } })}>Lanjut Atur Password Baru</Button>
        </div>
      )}
      <p className="text-center text-xs"><Link to={ROUTES.auth.login} className="font-semibold text-[#0B6B4F] hover:underline">← Kembali ke login</Link></p>
    </div>
  );
}
