import { ScrollReveal } from "./ScrollReveal";

type Page = "home" | "login" | "register";

interface CTASectionProps {
  onNavigate: (page: Page) => void;
}

export default function CTASection({ onNavigate }: CTASectionProps) {
  return (
    <section className="py-20 px-6 bg-[#FAFAF8]">
      <div className="max-w-[1280px] mx-auto">
        <ScrollReveal animation="fade-up">
          <div className="relative rounded-[36px] overflow-hidden px-8 sm:px-16 py-16 sm:py-24 text-center bg-stone-950 text-white border border-stone-800 shadow-2xl">
            {/* Subtle radial green glow */}
            <div
              className="absolute inset-0 pointer-events-none opacity-30"
              style={{
                background:
                  "radial-gradient(circle at 50% 100%, rgba(16,185,129,0.4) 0%, transparent 60%)",
              }}
            />

            {/* Pill badge */}
            <div className="relative z-10 mb-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-800 bg-stone-900 text-xs font-semibold text-emerald-400 tracking-wide">
                <span>( Mari Melangkah Bersama )</span>
              </div>
            </div>

            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-white font-black text-[clamp(2.3rem,4.8vw,4rem)] tracking-tight leading-[1.05] mb-6 uppercase">
                Tumbuh & Sejahtera
                <br />
                <span className="text-emerald-400">
                  Dalam Ekonomi Gotong Royong
                </span>
              </h2>

              <p className="text-stone-400 text-sm sm:text-base leading-relaxed mb-10 max-w-xl mx-auto">
                Daftarkan diri Anda hari ini dan rasakan manfaat nyata dari
                tata kelola keuangan koperasi yang profesional, transparan,
                dan bebas praktik rente.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  onClick={() => onNavigate("register")}
                  className="group inline-flex items-center gap-3 px-8 py-4 rounded-full font-bold text-sm text-stone-950 bg-white hover:bg-emerald-400 transition-all duration-300 shadow-lg active:scale-[0.98] cursor-pointer"
                >
                  <span>Daftar Calon Anggota</span>

                  <div className="w-6 h-6 rounded-full bg-stone-200 group-hover:bg-emerald-300 flex items-center justify-center text-stone-900 transition-colors">
                    <span className="text-xs font-black">↗</span>
                  </div>
                </button>

                <button
                  onClick={() => onNavigate("login")}
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-semibold text-sm text-stone-300 hover:text-white border border-stone-800 hover:border-stone-600 bg-stone-900/60 transition-all cursor-pointer"
                >
                  <span>Sudah Punya Akun? Masuk</span>
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}