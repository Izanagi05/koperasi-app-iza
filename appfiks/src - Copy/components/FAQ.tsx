import React, { useState } from 'react'
import { ScrollReveal } from './ScrollReveal'
import { useApp } from '../context/AppContext'

const DEFAULT_FAQS = [
  {
    q: 'Siapa yang dapat mendaftar menjadi anggota koperasi?',
    a: 'Setiap Warga Negara Indonesia (khususnya PMI, purna PMI, keluarga buruh migran, dan masyarakat desa Indramayu) yang memiliki KTP/NIK yang sah dan menyetujui AD/ART Koperasi Konsumen Desa Peduli Buruh Migran Indramayu dapat mendaftar.',
  },
  {
    q: 'Mengapa Simpanan Pokok (Rp1.000.000) harus dibayar langsung di kantor?',
    a: 'Sesuai regulasi UU Perkoperasian dan SOP Koperasi Peduli Buruh Migran Indramayu, pembayaran Simpanan Pokok sebesar Rp1.000.000 dapat disetorkan langsung di kasir atau dengan minimal Rp500.000 untuk langsung membuka hak fasilitas pinjaman setelah diverifikasi oleh Bendahara.',
  },
  {
    q: 'Berapa besaran Simpanan Wajib dan bagaimana cara menyetorkannya?',
    a: 'Simpanan Wajib adalah sebesar Rp5.000 per bulan. Simpanan ini merupakan iuran gotong royong anggota dan dapat disetorkan langsung di kantor ataupun melalui transfer tercatat yang akan dibukukan secara otomatis ke akun anggota.',
  },
  {
    q: 'Apakah pinjaman di koperasi ini mengenakan denda penalti keterlambatan?',
    a: 'Tidak. Koperasi Peduli Buruh Migran Indramayu TIDAK menerapkan denda bunga bergulung harian. Pinjaman dievaluasi dalam siklus periode 3 bulan. Jika pada akhir periode pinjaman belum selesai, pinjaman diperpanjang ke periode berikutnya dengan dikenakan biaya administrasi baru flat sebesar Rp30.000.',
  },
  {
    q: 'Berapa plafon pinjaman yang dapat diajukan anggota?',
    a: 'Plafon pinjaman berkisar antara Rp500.000 hingga Rp50.000.000 dengan pilihan jangka waktu tenor 3, 6, 12, 18, hingga 24 bulan. Pengajuan akan diperiksa kelengkapannya oleh Sekretaris, diverifikasi likuiditasnya oleh Bendahara, dan disetujui final oleh Ketua Koperasi.',
  },
  {
    q: 'Apakah simpanan saya dapat ditarik kembali jika berhenti menjadi anggota?',
    a: 'Ya. Simpanan Pokok dan akumulasi Simpanan Wajib merupakan hak milik anggota dan dapat ditarik kembali secara utuh saat pengunduran diri dari keanggotaan, setelah seluruh kewajiban pinjaman terselesaikan.',
  },
]

export default function FAQ() {
  const { cmsContent } = useApp()
  const [open, setOpen] = useState<number | null>(0)

  const activeFaqs =
    cmsContent?.faqs && cmsContent.faqs.length > 0
      ? cmsContent.faqs.map((f) => ({ q: f.question, a: f.answer }))
      : DEFAULT_FAQS

  return (
    <section id="faq" className="bg-white py-24 px-6 border-b border-stone-200">
      <div className="max-w-[1280px] mx-auto">
        
        {/* Section Header: Pill Badge + Heading matching Reference */}
        <div className="max-w-2xl mb-16">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-[#FAFAF8] text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
              <span>( Tanya Jawab & Pengalaman Anggota )</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] mb-4 uppercase">
              Pertanyaan Umum<br />
              <span className="text-emerald-800">& Suara Komunitas</span>
            </h2>
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left: Testimonial Card (Matching Section 5 in Screenshot Reference with ❝ and Avatar) */}
          <div className="lg:col-span-5 bg-[#FAFAF8] p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-sm relative">
            {/* Big Quote Symbol */}
            <div className="text-emerald-700 font-sans text-5xl leading-none mb-4 select-none font-bold">
              “
            </div>
            
            <p className="text-stone-700 text-sm sm:text-base leading-relaxed mb-8 italic">
              "Koperasi Peduli Buruh Migran Indramayu benar-benar menjadi ruang aman bagi kami para purna PMI. Pinjaman usaha warung dan toko tidak dibebani bunga berbunga ataupun denda harian yang mencekik. Semua pembukuan sangat transparan."
            </p>

            <div className="flex items-center gap-4 pt-6 border-t border-stone-200">
              <img
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=face"
                alt="Ibu Siti Rahmawati"
                className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
              />
              <div>
                <div className="font-extrabold text-stone-900 text-sm">
                  Siti Rahmawati
                </div>
                <div className="text-xs text-stone-500 font-medium">
                  Purna PMI & Pelaku Usaha Desa Juntinyuat
                </div>
              </div>
            </div>

            {/* Pagination dots like reference */}
            <div className="flex items-center gap-1.5 mt-8">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-900" />
              <span className="w-2 h-2 rounded-full bg-stone-300" />
              <span className="w-2 h-2 rounded-full bg-stone-300" />
            </div>
          </div>

          {/* Right: Accordion FAQ (7 Cols) */}
          <div className="lg:col-span-7 space-y-3.5">
            {activeFaqs.map((f, i) => {
              const isOpen = open === i
              return (
                <div
                  key={i}
                  className={`rounded-2xl border overflow-hidden transition-all duration-200 ${
                    isOpen
                      ? 'border-emerald-700/70 bg-[#FAFAF8] shadow-xs'
                      : 'border-stone-200 bg-[#FAFAF8] hover:border-stone-300'
                  }`}
                >
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="w-full px-6 py-5 text-left font-bold text-sm sm:text-base text-stone-900 flex items-center justify-between gap-4 cursor-pointer hover:text-emerald-800 transition-colors"
                  >
                    <span>{f.q}</span>
                    <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-mono shrink-0 transition-all ${
                      isOpen
                        ? 'bg-emerald-800 text-white border-emerald-800'
                        : 'bg-white border-stone-200 text-stone-600'
                    }`}>
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-200/60 bg-white">
                      {f.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

        </div>

      </div>
    </section>
  )
}
