import React, { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react'
import { useAppDispatch } from '@/store/hooks'
import { useLoading } from '@/context/LoadingContext'
import { loginWithCredentials } from '../store/slices/autentikasiSlice'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAuthorizedReturnPath, HOME_BY_ROLE } from '@/config/access'
import { ROUTES } from '@/config/routes'

import {
  TestimonialCard,
  GlassInputWrapper,
} from '../components/ui/sign-in'
import type { Testimonial } from '../components/ui/sign-in'

const LOGIN_TESTIMONIALS: Testimonial[] = [
  {
    avatarSrc:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop&crop=face',
    name: 'Ibu Siti Rahmawati',
    handle: 'Anggota Sejak 2021',
    text: 'Sistem keuangan sangat transparan. Pinjaman usaha warung saya bebas dari praktik rente dan denda harian.',
  },
  {
    avatarSrc:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&crop=face',
    name: 'Budi Santoso',
    handle: 'Anggota Aktif #001',
    text: 'Buku kas dan pembagian SHU dapat dipantau langsung dari dashboard anggota secara berkala.',
  },
]

export default function LoginPage(): React.JSX.Element {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { withActionLoading } = useLoading()

  const [showPassword, setShowPassword] = useState<boolean>(false)

  const [form, setForm] = useState<{
    identifier: string
    password: string
  }>({
    identifier: 'ketua@koperasi.test',
    password: 'Password123!',
  })

  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)

  // ==========================================
  // LOGIN MELALUI REDUX THUNK
  // ==========================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault()

    if (loading) return

    setError('')

    const identifier = form.identifier.trim()
    const password = form.password

    // Validasi input sebelum request API.
    if (!identifier || !password) {
      setError(
        'Mohon lengkapi username/email dan password Anda.'
      )
      return
    }

    setLoading(true)

    try {
      await withActionLoading(
        async () => {
          const result = await dispatch(
            loginWithCredentials({
              identifier,
              password,
            })
          ).unwrap()

          // Role dan identitas berasal dari /auth/me. Return target hanya dipakai
          // bila merupakan route internal yang benar-benar diizinkan untuk role ini.
          const stateFrom = (location.state as { from?: unknown } | null)?.from
          const queryReturnTo = new URLSearchParams(location.search).get('returnTo')
          const requestedPath =
            queryReturnTo ?? (typeof stateFrom === 'string' ? stateFrom : null)
          const destination =
            getAuthorizedReturnPath(requestedPath, result.role) ??
            HOME_BY_ROLE[result.role]
          navigate(destination, { replace: true })
        },
        {
          title: 'Memverifikasi Kredensial',
          description: 'Memeriksa hak akses dan mengautentikasi sesi akun Anda...',
          icon: 'check',
          minDuration: 500,
        }
      )
    } catch (err: unknown) {
      const message =
        typeof err === 'string'
          ? err
          : err instanceof Error
            ? err.message
            : 'Login gagal. Silakan periksa kembali kredensial Anda.'

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="h-[100dvh] flex flex-col md:flex-row font-sans w-[100dvw] overflow-y-auto bg-[#F7F8F5] text-[#17211C]">
      {/* LEFT COLUMN: LOGIN FORM */}

      <section className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 overflow-y-auto">
        <div className="w-full max-w-md py-4">
          {/* Back button */}

          <div className="animate-element animate-delay-100 flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => navigate(ROUTES.home)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#526158] hover:text-[#09A46E] transition-colors cursor-pointer group"
            >
              <div className="w-7 h-7 rounded-xl border border-[#DCE3DE] bg-white flex items-center justify-center group-hover:border-[#09A46E] group-hover:bg-emerald-50/50 transition-colors shadow-2xs">
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#526158] group-hover:text-[#09A46E]" />
              </div>

              <span>Kembali ke Beranda</span>
            </button>

            <span className="text-[11px] font-semibold text-[#7A857F] uppercase tracking-wider font-mono">
              Portal Resmi
            </span>
          </div>

          <div className="flex flex-col gap-5">
            {/* Title and description */}

            <div>
              <div className="animate-element animate-delay-100 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold mb-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />

                <span>Koperasi Berkah Bersama</span>
              </div>

              <h1 className="animate-element animate-delay-200 text-3xl sm:text-4xl font-extrabold leading-tight text-[#17211C] tracking-tight">
                Masuk ke Portal
              </h1>

              <p className="animate-element animate-delay-200 text-xs sm:text-sm text-[#526158] mt-1.5 leading-relaxed">
                Akses terpadu untuk anggota dan pengurus
                koperasi simpan pinjam gotong royong.
              </p>
            </div>

            {/* Divider */}

            <div className="animate-element animate-delay-300 relative flex items-center justify-center my-1">
              <span className="w-full border-t border-[#DCE3DE]" />

              <span className="px-3 text-xs text-[#7A857F] bg-[#F7F8F5] absolute font-medium whitespace-nowrap">
                Masuk dengan akun Anda
              </span>
            </div>

            {/* Login form */}

            <form
              className="space-y-4"
              onSubmit={handleSubmit}
              noValidate
            >
              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium"
                >
                  {error}
                </div>
              )}

              {/* Username or email */}

              <div className="animate-element animate-delay-400">
                <label
                  htmlFor="login-identifier"
                  className="text-xs font-bold text-[#17211C] block mb-1.5"
                >
                  Username atau Email
                </label>

                <GlassInputWrapper>
                  <input
                    id="login-identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username" 
                    value={form.identifier}
                    onChange={(
                      event: React.ChangeEvent<HTMLInputElement>
                    ) => {
                      setForm((previous) => ({
                        ...previous,
                        identifier: event.target.value,
                      }))

                      if (error) {
                        setError('')
                      }
                    }}
                    placeholder="Masukkan username atau email"
                    disabled={loading}
                    required
                    autoFocus
                    className="w-full bg-white text-xs sm:text-sm p-3.5 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F] disabled:opacity-60"
                  />
                </GlassInputWrapper>
              </div>

              {/* Password */}

              <div className="animate-element animate-delay-500">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-bold text-[#17211C]"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      window.alert(
                        'Untuk bantuan reset password, silakan hubungi pengurus atau administrator koperasi.'
                      )
                    }}
                    className="text-[11px] font-semibold text-[#09A46E] hover:underline cursor-pointer"
                  >
                    Lupa password?
                  </button>
                </div>

                <GlassInputWrapper>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(
                        event: React.ChangeEvent<HTMLInputElement>
                      ) => {
                        setForm((previous) => ({
                          ...previous,
                          password: event.target.value,
                        }))

                        if (error) {
                          setError('')
                        }
                      }}
                      placeholder="Masukkan password Anda"
                      disabled={loading}
                      required
                      className="w-full bg-white text-xs sm:text-sm p-3.5 pr-11 rounded-2xl focus:outline-none text-[#17211C] placeholder:text-[#7A857F] disabled:opacity-60"
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? 'Sembunyikan password'
                          : 'Tampilkan password'
                      }
                      aria-pressed={showPassword}
                      onClick={() => {
                        setShowPassword((previous) => !previous)
                      }}
                      className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-[#7A857F] hover:text-[#17211C] p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </GlassInputWrapper>
              </div>

              {/* Submit button */}

              <button
                id="btn-login-submit"
                type="submit"
                disabled={loading}
                className="animate-element animate-delay-600 w-full min-h-[46px] rounded-2xl bg-[#09A46E] hover:bg-[#078559] py-3.5 font-bold text-xs sm:text-sm text-white transition-all cursor-pointer shadow-md shadow-[#09A46E]/20 active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-1"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />

                    <span>Memproses Masuk...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Akun Portal</span>

                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Registration */}

            <p className="animate-element animate-delay-700 text-center text-xs text-[#526158]">
              Belum terdaftar sebagai anggota?{' '}

              <button
                type="button"
                onClick={() => navigate(ROUTES.auth.register)}
                className="text-[#09A46E] font-bold hover:underline cursor-pointer"
              >
                Daftar Calon Anggota Baru &rarr;
              </button>
            </p>
          </div>
        </div>
      </section>

      {/* RIGHT COLUMN: HERO IMAGE AND TESTIMONIALS */}

      <section className="hidden lg:block flex-1 relative p-4 xl:p-6">
        <div
          className="animate-slide-right animate-delay-300 absolute inset-4 xl:inset-6 rounded-3xl bg-cover bg-center overflow-hidden shadow-2xl border border-stone-800"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1600880292089-90a7e086ee0c?w=1200&h=900&fit=crop&auto=format')",
          }}
        >
          {/* Dark gradient overlay */}

          <div className="absolute inset-0 bg-gradient-to-t from-[#091510] via-[#091510]/60 to-black/40" />

          {/* Top floating badge */}

          <div className="absolute top-8 left-8 right-8 flex items-center justify-between text-white/90">
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />

              <span>Sistem Koperasi Berbadan Hukum RI</span>
            </div>

            <span className="font-mono text-xs text-white/70 bg-black/40 px-3 py-1 rounded-full backdrop-blur-md">
              UU No. 25/1992
            </span>
          </div>

          {/* Testimonials */}

          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 px-8 w-full justify-center">
            <TestimonialCard
              testimonial={LOGIN_TESTIMONIALS[0]}
              delay="animate-delay-1000"
            />

            <div className="hidden xl:flex">
              <TestimonialCard
                testimonial={LOGIN_TESTIMONIALS[1]}
                delay="animate-delay-1200"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}