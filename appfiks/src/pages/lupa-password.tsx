import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextInput } from "@/components/common/Field";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Format email tidak valid.");
      return;
    }

    setError(
      "Permintaan reset password belum dapat dikirim karena endpoint pemulihan password backend belum tersedia.",
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17211C]">Lupa Password</h1>
        <p className="text-xs text-[#526158] mt-1">Masukkan email akun Anda untuk meminta pemulihan password.</p>
      </div>
      <form onSubmit={submit} className="space-y-3 text-xs">
        <Field label="Email">
          <TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        </Field>
        <FormError message={error} />
        <Button type="submit" className="w-full">Kirim Permintaan</Button>
      </form>
      <p className="text-center text-xs">
        <Link to={ROUTES.auth.login} className="font-semibold text-[#09A46E] hover:underline">← Kembali ke login</Link>
      </p>
    </div>
  );
}
