import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextInput } from "@/components/common/Field";

export default function ResetPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(
    (location.state as { email?: string } | null)?.email ?? "",
  );
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Format email tidak valid.");
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Kode reset harus terdiri dari 6 digit.");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setError(
      "Password belum diubah karena endpoint reset password backend belum tersedia. Tidak ada perubahan password lokal yang dilakukan.",
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17211C]">Atur Password Baru</h1>
        <p className="text-xs text-[#526158] mt-1">Masukkan kode reset dan password baru.</p>
      </div>
      <form onSubmit={submit} className="space-y-3 text-xs">
        <Field label="Email"><TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></Field>
        <Field label="Kode Reset (6 digit)"><TextInput inputMode="numeric" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} /></Field>
        <Field label="Password Baru" hint="Minimal 8 karakter"><TextInput type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /></Field>
        <Field label="Konfirmasi Password"><TextInput type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" /></Field>
        <FormError message={error} />
        <Button type="submit" className="w-full">Simpan Password</Button>
      </form>
      <p className="text-center text-xs">
        <Link to={ROUTES.auth.login} className="font-semibold text-[#09A46E] hover:underline">← Kembali ke login</Link>
      </p>
    </div>
  );
}
