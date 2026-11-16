import { ScrollReveal } from "./ScrollReveal";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";

type Page = "home" | "login" | "register";

interface HeroProps {
  onNavigate: (page: Page) => void;
}

export default function Hero({ onNavigate }: HeroProps) {
  const heroCms = useAppSelector(
    (state) => state.cms.kontenPublik?.hero,
  );

  const heroData = {
    badge:
      heroCms?.badge || "Koperasi Simpan Pinjam Berizin Resmi",

    titleLine1: heroCms?.titleLine1 || "Koperasi Amanah",

    titleHighlight: heroCms?.titleHighlight || "& SEJAHTERA",

    titleLine2: heroCms?.titleLine2 || "BERSAMA.",

    description:
      heroCms?.description ||
      `${COOPERATIVE_INFO.TAGLINE}. Mengelola simpanan pokok & wajib, serta pinjaman adil tanpa sistem bunga bergulung ataupun denda penalti harian.`,

    ctaText: heroCms?.ctaText || "Daftar Calon Anggota",

    imageUrl:
      heroCms?.imageUrl ||
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop&crop=top&auto=format",

    memberCountBadge:
      heroCms?.memberCountBadge || "500+ Anggota Aktif",

    taglineBadge:
      heroCms?.taglineBadge || "Pemberdayaan Purna PMI & Desa",
  };

  return (
    <section
      id="hero"
      className="relative overflow-hidden pt-32 sm:pt-36 pb-20 bg-[#FAFAF8] text-stone-900 border-b border-stone-200/80"
    >
      {/* Background curved vector lines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.035] overflow-hidden select-none"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          className="w-full h-full object-cover"
        >
          <circle
            cx="200"
            cy="100"
            r="400"
            stroke="#000"
            strokeWidth="1.5"
          />
          <circle
            cx="200"
            cy="100"
            r="550"
            stroke="#000"
            strokeWidth="1.5"
          />
          <circle
            cx="200"
            cy="100"
            r="700"
            stroke="#000"
            strokeWidth="1.5"
          />
          <circle
            cx="200"
            cy="100"
            r="850"
            stroke="#000"
            strokeWidth="1.5"
          />
          <path
            d="M0,300 Q400,200 800,500 T1600,600"
            stroke="#000"
            strokeWidth="1.5"
          />
          <path
            d="M0,350 Q400,250 800,550 T1600,650"
            stroke="#000"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center min-h-[580px]">
          {/* Left Column */}
          <div className="lg:col-span-7">
            {/* Badge */}
            <ScrollReveal animation="fade-up" delay={50}>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white/80 backdrop-blur-xs text-xs font-semibold text-stone-700 tracking-wide mb-8 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{heroData.badge}</span>
              </div>
            </ScrollReveal>

            {/* Heading */}
            <ScrollReveal animation="fade-up" delay={150}>
              <div className="relative">
                <h1 className="text-stone-950 font-black text-[clamp(2.7rem,5.6vw,4.6rem)] tracking-tight leading-[1.04] mb-6 uppercase font-sans">
                  {heroData.titleLine1}
                  <br />

                  <span className="flex items-center gap-3 flex-wrap">
                    <span>{heroData.titleHighlight}</span>

                    <span className="inline-block text-emerald-700 animate-spin-slow">
                      <svg
                        width="36"
                        height="36"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
                      </svg>
                    </span>
                  </span>

                  <span>{heroData.titleLine2}</span>
                </h1>
              </div>
            </ScrollReveal>

            {/* Description */}
            <ScrollReveal animation="fade-up" delay={250}>
              <p className="text-stone-600 text-base sm:text-lg leading-relaxed max-w-[500px] mb-9 font-normal">
                {heroData.description}
              </p>
            </ScrollReveal>

            {/* Actions */}
            <ScrollReveal animation="fade-up" delay={350}>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onNavigate("register")}
                  className="group inline-flex items-center gap-3 px-7 py-4 rounded-full font-bold text-sm text-white bg-stone-950 hover:bg-emerald-700 transition-all duration-300 shadow-md hover:shadow-lg active:scale-[0.98] cursor-pointer"
                >
                  <span>{heroData.ctaText}</span>

                  <div className="w-7 h-7 rounded-full bg-stone-800 group-hover:bg-emerald-800 flex items-center justify-center text-emerald-300 transition-colors">
                    <svg
                      className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25"
                      />
                    </svg>
                  </div>
                </button>

                <a
                  href="#simulasi"
                  onClick={(e) => {
                    e.preventDefault();

                    document
                      .querySelector("#simulasi")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 px-6 py-4 rounded-full font-semibold text-sm text-stone-800 bg-white hover:bg-stone-100 border border-stone-300 transition-all cursor-pointer shadow-2xs hover:border-emerald-600"
                >
                  <span>Simulasi Pinjaman</span>

                  <svg
                    className="w-4 h-4 text-emerald-700"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                    />
                  </svg>
                </a>
              </div>
            </ScrollReveal>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 relative">
            <ScrollReveal animation="fade-left" delay={200}>
              <div className="relative mx-auto max-w-[390px]">
                {/* Member Count Widget */}
                <div className="absolute -top-7 right-2 sm:-right-4 z-20 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-stone-200/90 shadow-lg">
                  <div className="text-[11px] font-bold text-stone-900 mb-1 flex items-center gap-1.5">
                    <span>{heroData.memberCountBadge}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      <img
                        className="w-6 h-6 rounded-full border-2 border-white object-cover"
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=60&h=60&fit=crop&crop=face"
                        alt="User"
                      />

                      <img
                        className="w-6 h-6 rounded-full border-2 border-white object-cover"
                        src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=60&h=60&fit=crop&crop=face"
                        alt="User"
                      />

                      <img
                        className="w-6 h-6 rounded-full border-2 border-white object-cover"
                        src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=60&h=60&fit=crop&crop=face"
                        alt="User"
                      />
                    </div>

                    <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      ★ 4.9 Terpercaya
                    </span>
                  </div>
                </div>

                {/* Main Portrait Card */}
                <div className="relative rounded-[32px] overflow-hidden shadow-2xl border-4 border-white bg-stone-100 aspect-[3/4]">
                  <img
                    src={heroData.imageUrl}
                    alt="Anggota Koperasi Sejahtera"
                    className="w-full h-full object-cover"
                  />

                  {/* Bottom gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent" />

                  {/* Tagline Badge */}
                  <div className="absolute bottom-5 left-5 right-5 text-center">
                    <div className="inline-block bg-stone-950/90 text-white backdrop-blur-md px-5 py-2.5 rounded-full text-xs font-bold border border-stone-700/80 shadow-lg">
                      {heroData.taglineBadge}
                    </div>
                  </div>
                </div>

                {/* Secondary Badge */}
                <div className="absolute -left-4 bottom-24 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-stone-200 shadow-md text-[11px] font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Juntinyuat - Indramayu</span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Separator Strip: Logo row with Plus '+' Signs */}
        <div className="mt-14 sm:mt-20 pt-7 border-t border-stone-200">
          {/* Desktop & Tablet: Clean Static Row */}
          <div className="hidden md:flex items-center justify-between gap-6 text-xs font-semibold text-stone-500 tracking-wider uppercase">
            <span className="text-stone-300 font-light text-base select-none">+</span>
            <span className="hover:text-emerald-700 transition-colors">
              Akta Pendirian No. 29/2023
            </span>
            <span className="text-stone-300 font-light text-base select-none">+</span>
            <span className="hover:text-emerald-700 transition-colors">
              Purna Pekerja Migran (PMI)
            </span>
            <span className="text-stone-300 font-light text-base select-none">+</span>
            <span className="hover:text-emerald-700 transition-colors">
              Kabupaten Indramayu
            </span>
            <span className="text-stone-300 font-light text-base select-none">+</span>
            <span className="hover:text-emerald-700 transition-colors">
              Pengawasan Dewan & RAT
            </span>
            <span className="text-stone-300 font-light text-base select-none">+</span>
          </div>

          {/* Mobile Devices: Smooth Infinite Marquee Ticker */}
          <div className="md:hidden overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]">
            <div className="flex w-max items-center animate-marquee">
              {/* Loop Part 1 */}
              <div className="flex items-center gap-5 text-[11px] font-semibold text-stone-500 tracking-wider uppercase shrink-0 pr-5">
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Akta Pendirian No. 29/2023</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Purna Pekerja Migran (PMI)</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Kabupaten Indramayu</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Pengawasan Dewan & RAT</span>
              </div>
              {/* Loop Part 2 (Duplicate for Seamless Infinite Loop) */}
              <div
                className="flex items-center gap-5 text-[11px] font-semibold text-stone-500 tracking-wider uppercase shrink-0 pr-5"
                aria-hidden="true"
              >
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Akta Pendirian No. 29/2023</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Purna Pekerja Migran (PMI)</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Kabupaten Indramayu</span>
                <span className="text-stone-300 font-light text-base select-none">+</span>
                <span>Pengawasan Dewan & RAT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}