import React from "react";
import { ScrollReveal } from "./ScrollReveal";

type Page = "home" | "login" | "register";

interface HowItWorksProps {
  onNavigate: (page: Page) => void;
}

export default function HowItWorks({ onNavigate }: HowItWorksProps) {
  const steps = [
    {
      num: "01",
      title: "Registrasi Online",
      desc: "Buat akun calon anggota mandiri dengan mengisi username, email, nomor WhatsApp aktif, dan password yang aman.",
      side: "right",
      rotation: "rotate-[3deg]",
    },
    {
      num: "02",
      title: "Lengkapi Biodata",
      desc: "Isi formulir data diri terverifikasi meliputi NIK (16 digit), tanggal lahir, domisili, dan pekerjaan untuk register anggota.",
      side: "left",
      rotation: "-rotate-[4deg]",
    },
    {
      num: "03",
      title: "Verifikasi Fisik",
      desc: "Kunjungi kantor operasional Koperasi Peduli Buruh Migran Indramayu membawa e-KTP fisik untuk validasi berkas oleh Sekretaris & Ketua.",
      side: "right",
      rotation: "rotate-[3deg]",
    },
    {
      num: "04",
      title: "Simpanan Pokok",
      desc: "Setorkan Simpanan Pokok (Rp1.000.000 atau minimal Rp500.000) di kasir bendahara kantor, terima kwitansi sah, dan hak fasilitas pinjaman Anda langsung aktif.",
      side: "left",
      rotation: "-rotate-[3deg]",
    },
  ];

  return (
    <section
      id="keanggotaan"
      className="py-24 px-6 bg-[#FAFAF8] text-stone-900 relative overflow-hidden border-b border-stone-200"
    >
      {/* Blueprint Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage: `
            linear-gradient(to right, #000 1px, transparent 1px),
            linear-gradient(to bottom, #000 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
        aria-hidden="true"
      />

      <div className="max-w-[1280px] mx-auto relative z-10">
        {/* Section Header */}
        <div className="max-w-2xl mb-14 sm:mb-16">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
              <span>( Alur Pendaftaran )</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <div className="relative">
              <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] mb-5 uppercase">
                Alur Mudah Menjadi{" "}
                <span className="inline-flex items-center gap-2 flex-wrap">
                  <span>Anggota Resmi</span>
                  <span className="text-stone-700 inline-block align-middle">
                    <svg
                      width="38"
                      height="22"
                      viewBox="0 0 38 22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12c4-6 10-6 14 0s10 6 15 0" />
                      <circle cx="34" cy="8" r="1.5" fill="currentColor" />
                    </svg>
                  </span>
                </span>
              </h2>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={200}>
            <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
              Ikuti 4 tahapan transparan berikut untuk bergabung dalam
              ekosistem gotong royong Koperasi Peduli Buruh Migran Indramayu,
              mulai dari pendaftaran online hingga aktivasi keanggotaan sah.
            </p>
          </ScrollReveal>
        </div>

        {/* Zig-Zag Timeline */}
        <div className="relative max-w-4xl mx-auto my-10 sm:my-14 sm:min-h-[740px]">
          {/* Desktop SVG Connector */}
          <div className="hidden sm:block absolute inset-0 pointer-events-none z-0">
            <svg
              viewBox="0 0 896 740"
              fill="none"
              className="w-full h-full"
              preserveAspectRatio="none"
            >
              <path
                d="M 710,26 C 540,80 350,130 186,186 C 350,242 540,290 710,346 C 540,402 350,450 186,506 C 320,565 460,625 600,675"
                stroke="#A8A29E"
                strokeWidth="2.2"
                strokeDasharray="7 7"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Step Cards */}
          <div className="relative z-10 space-y-8 sm:space-y-0">
            {/* Step 01 */}
            <div className="sm:absolute sm:top-0 sm:right-4 w-full sm:w-[340px]">
              <ScrollReveal animation="fade-left" delay={100}>
                <div className="w-full bg-white rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-4 border border-stone-200/90 shadow-[0_16px_36px_rgba(0,0,0,0.06)] hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] sm:rotate-[3.5deg]">
                  <div className="flex justify-center -mt-0.5 mb-3">
                    <div className="w-5 h-5 rounded-full bg-stone-900 border-2 border-stone-300 shadow-inner flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                    </div>
                  </div>

                  <div className="bg-[#F4F4F2] rounded-[22px] p-5 sm:p-6 border border-stone-200/50 min-h-[175px] flex flex-col justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-stone-400 block mb-1 tracking-wider">
                        {steps[0].num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-stone-950 tracking-tight mb-2">
                        {steps[0].title}
                      </h3>
                      <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                        {steps[0].desc}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Step 02 */}
            <div className="sm:absolute sm:top-[160px] sm:left-4 w-full sm:w-[340px]">
              <ScrollReveal animation="fade-right" delay={200}>
                <div className="w-full bg-white rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-4 border border-stone-200/90 shadow-[0_16px_36px_rgba(0,0,0,0.06)] hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] sm:-rotate-[4.5deg]">
                  <div className="flex justify-center -mt-0.5 mb-3">
                    <div className="w-5 h-5 rounded-full bg-stone-900 border-2 border-stone-300 shadow-inner flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                    </div>
                  </div>

                  <div className="bg-[#F4F4F2] rounded-[22px] p-5 sm:p-6 border border-stone-200/50 min-h-[175px] flex flex-col justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-stone-400 block mb-1 tracking-wider">
                        {steps[1].num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-stone-950 tracking-tight mb-2">
                        {steps[1].title}
                      </h3>
                      <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                        {steps[1].desc}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Step 03 */}
            <div className="sm:absolute sm:top-[320px] sm:right-4 w-full sm:w-[340px]">
              <ScrollReveal animation="fade-left" delay={300}>
                <div className="w-full bg-white rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-4 border border-stone-200/90 shadow-[0_16px_36px_rgba(0,0,0,0.06)] hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] sm:rotate-[3deg]">
                  <div className="flex justify-center -mt-0.5 mb-3">
                    <div className="w-5 h-5 rounded-full bg-stone-900 border-2 border-stone-300 shadow-inner flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                    </div>
                  </div>

                  <div className="bg-[#F4F4F2] rounded-[22px] p-5 sm:p-6 border border-stone-200/50 min-h-[175px] flex flex-col justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-stone-400 block mb-1 tracking-wider">
                        {steps[2].num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-stone-950 tracking-tight mb-2">
                        {steps[2].title}
                      </h3>
                      <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                        {steps[2].desc}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Step 04 */}
            <div className="sm:absolute sm:top-[480px] sm:left-4 w-full sm:w-[340px]">
              <ScrollReveal animation="fade-right" delay={400}>
                <div className="w-full bg-white rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-4 border border-stone-200/90 shadow-[0_16px_36px_rgba(0,0,0,0.06)] hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] sm:-rotate-[3.5deg]">
                  <div className="flex justify-center -mt-0.5 mb-3">
                    <div className="w-5 h-5 rounded-full bg-stone-900 border-2 border-stone-300 shadow-inner flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                    </div>
                  </div>

                  <div className="bg-[#F4F4F2] rounded-[22px] p-5 sm:p-6 border border-stone-200/50 min-h-[175px] flex flex-col justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-stone-400 block mb-1 tracking-wider">
                        {steps[3].num}
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-stone-950 tracking-tight mb-2">
                        {steps[3].title}
                      </h3>
                      <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                        {steps[3].desc}
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>

          {/* Bottom Note */}
          <div className="mt-8 sm:mt-0 sm:absolute sm:top-[655px] sm:right-6 flex justify-center sm:justify-end">
            <ScrollReveal animation="fade-up" delay={500}>
              <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white border border-stone-300 shadow-[0_8px_24px_rgba(0,0,0,0.07)] hover:shadow-lg transition-all duration-300 cursor-default select-none">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  ✓
                </span>
                <span className="text-stone-900 italic text-sm sm:text-base font-semibold">
                  Akun resmi aktif & siap bertransaksi!
                </span>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Kriteria Keanggotaan */}
        <div className="mt-12 bg-[#091510] rounded-3xl p-6 sm:p-8 border border-[#173024] text-white max-w-3xl mx-auto shadow-xl">
          <div className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold font-mono uppercase mb-3 border border-emerald-500/30">
            Kriteria Keanggotaan
          </div>

          <h3 className="text-xl sm:text-2xl font-black tracking-tight mb-4">
            Siapa yang Bisa Bergabung?
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-stone-950 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </span>
              <span className="text-xs sm:text-sm font-semibold text-stone-200">
                Pekerja migran (PMI) dan keluarganya
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-stone-950 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </span>
              <span className="text-xs sm:text-sm font-semibold text-stone-200">
                Purna pekerja migran (Purna PMI)
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-stone-950 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ✓
              </span>
              <span className="text-xs sm:text-sm font-semibold text-stone-200">
                Masyarakat desa yang peduli perlindungan migran
              </span>
            </div>
          </div>
        </div>

        {/* Simpanan Pokok Notice */}
        <div className="mt-6 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 text-stone-900 flex flex-col sm:flex-row sm:items-center justify-between gap-5 max-w-3xl mx-auto shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
              ✓
            </div>

            <div>
              <span className="font-black text-stone-950 text-sm block mb-1">
                Kemudahan Setoran Simpanan Pokok:
              </span>

              <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                Simpanan Pokok sebesar{" "}
                <strong className="text-stone-950 font-bold">
                  Rp1.000.000
                </strong>{" "}
                (disetor 1 kali). Anggota dapat menyetor{" "}
                <strong className="text-emerald-800 font-bold">
                  minimal Rp500.000
                </strong>{" "}
                terlebih dahulu untuk langsung membuka akses pinjaman dan
                fasilitas koperasi.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate("register")}
            className="px-6 py-3 rounded-full font-bold text-xs bg-stone-950 text-white hover:bg-emerald-700 transition-all shrink-0 self-start sm:self-auto cursor-pointer shadow-md hover:shadow-lg active:scale-[0.98]"
          >
            Mulai Daftar Sekarang
          </button>
        </div>
      </div>
    </section>
  );
}