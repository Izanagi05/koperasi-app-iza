import React from 'react'
import { ScrollReveal } from './ScrollReveal'
import { COOPERATIVE_INFO } from '../../config/constants/rules'

export default function About() {
  const pillTags = [
    { label: 'Simpanan Pokok', rotate: -3 },
    { label: 'Simpanan Wajib', rotate: 2.5 },
    { label: 'Pinjaman 3 Bulan', rotate: -2 },
    { label: 'Bebas Denda Harian', rotate: 3 },
    { label: 'Bagi Hasil SHU', rotate: -3.5 },
    { label: 'Akad Transparan', rotate: 2 },
  ]

  return (
    <section id="tentang" className="py-24 px-6 bg-[#FAFAF8] text-stone-900 border-b border-stone-200/80">
      <div className="max-w-[1280px] mx-auto">
        
        {/* ROW 1: Left Text & Doodles + Right Circle Team Photo */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-8 sm:mb-12">
          
          {/* Left Column: Pill Badge, Doodles, Title, Paragraph */}
          <div className="lg:col-span-7 relative">
            {/* Sparkle / Sun Star Doodle in top-right of text area (like reference screenshot) */}
            <div className="absolute right-4 sm:right-12 -top-4 pointer-events-none text-stone-800 opacity-90 hidden sm:block" aria-hidden="true">
              <svg width="46" height="46" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="22" cy="22" r="4.5" />
                <path d="M22 3v10M22 31v10M3 22h10M31 22h10M8.5 8.5l7 7M28.5 28.5l7 7M8.5 35.5l7-7M28.5 15.5l7-7" />
              </svg>
            </div>

            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
                <span>( Profil Koperasi )</span>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={100}>
              <div className="relative">
                <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4vw,3.4rem)] tracking-tight leading-[1.12] mb-5 uppercase">
                  Mengenal KSP Berkah Bersama:{' '}
                  <span className="inline-flex items-center gap-2 flex-wrap">
                    <span>Mitra Finansial Anda</span>
                    {/* Scribble loop doodle icon like in reference */}
                    <span className="text-emerald-700 inline-block align-middle">
                      <svg width="42" height="24" viewBox="0 0 42 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 14c4-7 11-7 15 0s11 7 18 0" />
                        <path d="M14 10c2-5 7-7 9-3s-2 9-7 5" />
                      </svg>
                    </span>
                  </span>
                </h2>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={200}>
              <p className="text-stone-600 text-base sm:text-lg leading-relaxed max-w-2xl">
                Bukan sekadar lembaga simpan pinjam biasa, <strong>{COOPERATIVE_INFO.NAME}</strong> adalah ekosistem gotong royong berlandaskan amanah, transparansi digital, dan komitmen menyejahterakan seluruh anggota tanpa jeratan rentenir.
              </p>
            </ScrollReveal>
          </div>

          {/* Right Column: Circle Team Photo Looking Down (rounded-[32px]) */}
          <div className="lg:col-span-5">
            <ScrollReveal animation="fade-left" delay={200}>
              <div className="rounded-[32px] overflow-hidden shadow-xl border border-stone-200/90 bg-stone-100 aspect-[16/11] sm:aspect-[4/3] group">
                <img
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&auto=format&fit=crop&q=80"
                  alt="Tim Pengurus dan Anggota KSP Berkah Bersama"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>
            </ScrollReveal>
          </div>

        </div>

        {/* ROW 2: Interlocking Bento (Dark Card with Waves & White Tilted Pills + Collaborating Team Photo) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Bottom-Left: Large Dark Card with Waves, Big Stat & Floating Tilted White Pills */}
          <div className="lg:col-span-7 bg-stone-950 text-white rounded-[32px] p-8 sm:p-12 relative overflow-hidden flex flex-col justify-between shadow-2xl border border-stone-800 min-h-[440px]">
            {/* Topographic line curves background (like in reference dark card) */}
            <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden" aria-hidden="true">
              <svg viewBox="0 0 900 450" fill="none" className="w-full h-full object-cover">
                <path d="M-80,180 C120,60 320,320 620,130 C780,40 880,190 980,240" stroke="#fff" strokeWidth="1.4" fill="none" />
                <path d="M-80,210 C120,90 320,350 620,160 C780,70 880,220 980,270" stroke="#fff" strokeWidth="1.4" fill="none" />
                <path d="M-80,240 C120,120 320,380 620,190 C780,100 880,250 980,300" stroke="#fff" strokeWidth="1.4" fill="none" />
                <path d="M-80,270 C120,150 320,410 620,220 C780,130 880,280 980,330" stroke="#fff" strokeWidth="1.4" fill="none" />
                <path d="M-80,300 C120,180 320,440 620,250 C780,160 880,310 980,360" stroke="#fff" strokeWidth="1.4" fill="none" />
              </svg>
            </div>

            {/* Stat & Headline (40% / 100% style) */}
            <div className="relative z-10 mb-8 sm:mb-10">
              <div className="text-6xl sm:text-7xl lg:text-8xl font-black text-white tracking-tight mb-2 font-mono">
                100%
              </div>
              <div className="text-emerald-400 font-bold text-lg sm:text-xl tracking-tight mb-3">
                Bebas Denda Keterlambatan Harian
              </div>
              <p className="text-stone-400 text-sm sm:text-base max-w-md leading-relaxed">
                KSP Berkah Bersama menerapkan skema evaluasi berkala 3 bulan yang manusiawi dan adil. Tidak ada bunga berbunga yang mencekik anggota.
              </p>
            </div>

            {/* Floating Tilted White Pill Tags (matching reference screenshot) */}
            <div className="relative z-10 pt-4">
              <div className="flex flex-wrap gap-2.5 sm:gap-3 items-center">
                {pillTags.map((tag) => (
                  <span
                    key={tag.label}
                    style={{ transform: `rotate(${tag.rotate}deg)` }}
                    className="inline-block px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-black text-stone-950 bg-white border border-stone-200/90 shadow-md hover:scale-105 hover:bg-emerald-50 transition-all duration-200 cursor-default select-none"
                  >
                    {tag.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom-Right: Stacked Column (Top Wave Accent Card + Bottom Collaboration Photo) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Top Wave Card: Legal SK AHU & Member Highlights */}
            <div className="bg-stone-950 text-white rounded-[32px] p-7 sm:p-8 relative overflow-hidden flex flex-col justify-between shadow-xl border border-stone-800 flex-1 min-h-[170px]">
              {/* Wave lines continuation */}
              <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden" aria-hidden="true">
                <svg viewBox="0 0 600 300" fill="none" className="w-full h-full object-cover">
                  <path d="M-50,80 C100,10 250,220 450,90 C550,20 650,110 750,160" stroke="#fff" strokeWidth="1.4" fill="none" />
                  <path d="M-50,110 C100,40 250,250 450,120 C550,50 650,140 750,190" stroke="#fff" strokeWidth="1.4" fill="none" />
                  <path d="M-50,140 C100,70 250,280 450,150 C550,80 650,170 750,220" stroke="#fff" strokeWidth="1.4" fill="none" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  SK Kemenkumham RI
                </span>
                <span className="text-[11px] px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  Sejak {COOPERATIVE_INFO.ESTABLISHED_YEAR}
                </span>
              </div>

              <div className="relative z-10 mt-4">
                <div className="font-mono text-sm sm:text-base font-bold text-white mb-1 tracking-tight">
                  {COOPERATIVE_INFO.LEGAL_NUMBER}
                </div>
                <p className="text-stone-400 text-xs sm:text-sm leading-relaxed">
                  Badan hukum resmi terdaftar, diawasi oleh Dewan Pengawas RAT dan dilindungi UU Perkoperasian No. 25/1992.
                </p>
              </div>
            </div>

            {/* Bottom Collaboration Photo: 3 Colleagues around laptop */}
            <div className="rounded-[32px] overflow-hidden shadow-xl border border-stone-200/90 bg-stone-100 aspect-[16/11] sm:aspect-[16/10] group">
              <img
                src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=900&auto=format&fit=crop&q=80"
                alt="Anggota dan Pengurus Berdiskusi Finansial"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            </div>

          </div>

        </div>

      </div>
    </section>
  )
}

