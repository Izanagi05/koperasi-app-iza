
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Field, FormError, TextArea, TextInput } from "@/components/common/Field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useLoading } from "@/context/LoadingContext";
import {
  autentikasiActions,
  registerAnggota,
} from "@/store/slices/autentikasiSlice";

const blank = {
  email: "",
  password: "",
  confirm: "",
  fullName: "",
  nik: "",
  phone: "",
  address: "",
};

const MAX_KTP_SIZE = 5 * 1024 * 1024;
const ALLOWED_KTP_TYPES = ["image/jpeg", "image/png"];

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const { withActionLoading } = useLoading();

  const { registerStatus, registeredAnggota } = useAppSelector(
    (state) => state.autentikasi
  );

  const [step, setStep] = useState<1 | 2>(1);
  const [f, setF] = useState(blank);
  const [fotoKtp, setFotoKtp] = useState<File | null>(null);
  const [error, setError] = useState("");

  const isLoading = registerStatus === "loading";

  useEffect(() => {
    dispatch(autentikasiActions.clearRegistration());
  }, [dispatch]);

  const set = (k: keyof typeof blank, v: string) => {
    setF((s) => ({ ...s, [k]: v }));
    setError("");
  };

  const next = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) {
      return setError("Format email tidak valid.");
    }

    if (f.password.length < 8) {
      return setError("Password minimal 8 karakter.");
    }

    if (f.password !== f.confirm) {
      return setError("Konfirmasi password tidak sama.");
    }

    setError("");
    setStep(2);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!f.fullName.trim()) {
      return setError("Nama lengkap wajib diisi.");
    }

    if (!/^\d{16}$/.test(f.nik)) {
      return setError("NIK harus terdiri dari 16 digit angka.");
    }

    if (!/^[0-9+\-\s]{8,30}$/.test(f.phone)) {
      return setError("Nomor telepon tidak valid.");
    }

    if (!f.address.trim()) {
      return setError("Alamat wajib diisi.");
    }

    if (!fotoKtp) {
      return setError("Foto KTP wajib diunggah.");
    }

    if (!ALLOWED_KTP_TYPES.includes(fotoKtp.type)) {
      return setError("Format foto KTP harus JPG, JPEG, atau PNG.");
    }

    if (fotoKtp.size > MAX_KTP_SIZE) {
      return setError("Ukuran foto KTP maksimal 5 MB.");
    }

    setError("");

    await withActionLoading(
      async () => {
        const result = await dispatch(
          registerAnggota({
            nama_lengkap: f.fullName.trim(),
            email: f.email.trim(),
            password: f.password,
            password_confirmation: f.confirm,
            nik: f.nik,
            nomor_telepon: f.phone.trim(),
            alamat: f.address.trim(),
            foto_ktp: fotoKtp,
          })
        );

        if (registerAnggota.rejected.match(result)) {
          setError(
            result.payload ?? "Pendaftaran gagal. Silakan coba kembali."
          );
        }
      },
      {
        title: "Memproses Pendaftaran",
        description: "Mengunggah data pendaftaran dan mengamankan berkas KTP Anda...",
        icon: "user",
        minDuration: 500,
      }
    );
  };

  if (registeredAnggota) {
    return (
      <div className="space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
            ✓
          </div>

          <h1 className="text-xl font-bold text-[#17211C]">
            Pendaftaran Berhasil
          </h1>

          <p className="text-xs text-[#526158]">
            Selamat, pendaftaran calon anggota Anda berhasil disimpan.
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE9E0] bg-[#F7FBF8] p-4 space-y-3">
          <p className="text-xs text-[#526158]">
            Nomor Registrasi Anda
          </p>

          <p className="text-xl font-bold tracking-wide text-[#09845D]">
            {registeredAnggota.nomor_registrasi}
          </p>

          <div className="border-t border-[#DDE9E0] pt-3 space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-[#526158]">Nama</span>
              <span className="font-semibold text-right text-[#17211C]">
                {registeredAnggota.nama_lengkap}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#526158]">Email</span>
              <span className="font-semibold text-right text-[#17211C]">
                {registeredAnggota.email}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#526158]">Status</span>
              <span className="font-semibold text-amber-700 capitalize">
                {registeredAnggota.status_keanggotaan}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-[#526158]">Rekening Simpanan Pokok</span>
              <span className="font-semibold text-right text-[#17211C]">
                {registeredAnggota.nomor_rekening_simpanan}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          Akun Anda saat ini berstatus <b>pending</b>. Simpan nomor
          registrasi ini untuk melanjutkan pembayaran Simpanan Pokok
          dan proses verifikasi oleh pengurus koperasi.
        </div>

        <Link to={ROUTES.auth.login} className="block">
          <Button className="w-full">
            Masuk ke Akun
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17211C]">
          Daftar Calon Anggota
        </h1>

        <p className="mt-1 text-xs text-[#526158]">
          Langkah {step} dari 2 —{" "}
          {step === 1 ? "Buat akun" : "Isi biodata"}
        </p>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[#F0F3EF]">
        <div
          className="h-full bg-[#09A46E] transition-all"
          style={{ width: step === 1 ? "50%" : "100%" }}
        />
      </div>

      <form
        onSubmit={submit}
        className="space-y-3 text-xs"
        encType="multipart/form-data"
      >
        {step === 1 ? (
          <>
            <Field label="Email">
              <TextInput
                type="email"
                value={f.email}
                onChange={(e) => set("email", e.target.value)}
                autoComplete="email"
                disabled={isLoading}
              />
            </Field>

            <Field label="Password" hint="Minimal 8 karakter">
              <TextInput
                type="password"
                value={f.password}
                onChange={(e) => set("password", e.target.value)}
                autoComplete="new-password"
                disabled={isLoading}
              />
            </Field>

            <Field label="Konfirmasi Password">
              <TextInput
                type="password"
                value={f.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                autoComplete="new-password"
                disabled={isLoading}
              />
            </Field>

            <FormError message={error} />

            <Button
              type="button"
              className="w-full"
              onClick={next}
              disabled={isLoading}
            >
              Lanjut
            </Button>
          </>
        ) : (
          <>
            <Field label="Nama Lengkap (sesuai KTP)">
              <TextInput
                value={f.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                disabled={isLoading}
              />
            </Field>

            <Field label="NIK" hint="16 digit angka">
              <TextInput
                inputMode="numeric"
                maxLength={16}
                value={f.nik}
                onChange={(e) =>
                  set("nik", e.target.value.replace(/\D/g, ""))
                }
                disabled={isLoading}
              />
            </Field>

            <Field label="Nomor Telepon">
              <TextInput
                value={f.phone}
                onChange={(e) => set("phone", e.target.value)}
                disabled={isLoading}
              />
            </Field>

            <Field label="Alamat">
              <TextArea
                value={f.address}
                onChange={(e) => set("address", e.target.value)}
                disabled={isLoading}
              />
            </Field>

            <Field
              label="Foto KTP"
              hint="Format JPG, JPEG, atau PNG. Maksimal 5 MB."
            >
              <input
                type="file"
                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                disabled={isLoading}
                onChange={(e) => {
                  setFotoKtp(e.target.files?.[0] ?? null);
                  setError("");
                }}
                className="block w-full rounded-lg border border-[#DDE5DF] bg-white p-2 text-xs text-[#526158] file:mr-3 file:rounded-md file:border-0 file:bg-[#E8F5EE] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#087B55] disabled:cursor-not-allowed disabled:opacity-60"
              />
              {fotoKtp && (
                <p className="mt-1 text-[11px] text-[#526158]">
                  {fotoKtp.name} (
                  {(fotoKtp.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </Field>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900">
              Setelah mendaftar, status keanggotaan Anda adalah{" "}
              <b>pending</b>. Anda perlu melanjutkan pembayaran Simpanan
              Pokok sebesar <b>Rp1.000.000</b> dan menunggu verifikasi
              pengurus agar keanggotaan menjadi aktif.
            </div>

            <FormError message={error} />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isLoading}
                onClick={() => {
                  setError("");
                  setStep(1);
                }}
              >
                Kembali
              </Button>

              <Button
                type="submit"
                className="flex-1"
                disabled={isLoading}
                loading={isLoading}
                loadingText="Memproses..."
              >
                Daftar
              </Button>
            </div>
          </>
        )}
      </form>

      <p className="text-center text-xs text-[#526158]">
        Sudah punya akun?{" "}
        <Link
          to={ROUTES.auth.login}
          className="font-semibold text-[#09A46E] hover:underline"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
