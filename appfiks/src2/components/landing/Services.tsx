import React from 'react'
import { ScrollReveal, ScrollRevealGroup } from './ScrollReveal'

export default function Services() {
  const services = [
    {
      code: '01',
      tag: 'Aktivasi Keanggotaan',
      title: 'Simpanan Pokok',
      amount: 'Rp 1.000.000',
      period: 'sekali bayar',
      desc: 'Disetorkan satu kali secara langsung di kantor koperasi sebagai syarat resmi keabsahan keanggotaan. Mendapatkan buku anggota dan kwitansi sah bernomor register.',
      note: '✓ Dibayar saat verifikasi offline di kantor',
      highlight: true,
    },
    {
      code: '02',
      tag: 'Iuran Gotong Royong',
      title: 'Simpanan Wajib',
      amount: 'Rp 5.000',
      period: '/ bulan',
      desc: 'Iuran rutin bulanan anggota untuk memupuk modal bersama koperasi yang produktif. Tercatat secara digital dan dapat dipantau setiap saat melalui portal akun.',
      note: '✓ Menjadi tabungan bersama anggota',
      highlight: false,
    },
    {
      code: '03',
      tag: 'Bebas Denda / Penalti',
      title: 'Pinjaman Anggota',
      amount: 'Plafon s/d 50 Jt',
      period: 'evaluasi 3 bln',
      desc: 'Pinjaman produktif dengan tenor 3 hingga 24 bulan. Biaya administrasi flat Rp30.000 per periode 3 bulan tanpa sistem denda harian ataupun bunga berbunga.',
      note: '✓ Tanpa denda harian rentenir',
      highlight: true,
    },
    {
      code: '04',
      tag: 'Transparansi Digital',
      title: 'Portal Akun Mandiri',
      amount: 'Akses 24/7',
      period: 'real-time',
      desc: 'Layanan web modern bagi anggota untuk memantau histori setoran simpanan, jadwal angsuran pinjaman, serta pengawasan berkala secara transparan.',
      note: '✓ Terintegrasi mutasi kas koperasi',
      highlight: false,
    },
    {
      code: '05',
      tag: 'Kesejahteraan Bersama',
      title: 'Sisa Hasil Usaha (SHU)',
      amount: 'Dibagikan di RAT',
      period: 'tahunan',
      desc: 'Keuntungan usaha koperasi dibagikan kembali kepada seluruh anggota aktif secara proporsional sesuai partisipasi simpanan dan pinjaman.',
      note: '✓ Asas keadilan ekonomi anggota',
      highlight: false,
    },
    {
      code: '06',
      tag: 'Bimbingan Finansial',
      title: 'Konsultasi Permodalan',
      amount: 'Pendampingan',
      period: 'bebas biaya',
      desc: 'Petugas koperasi siap membantu anggota dalam menyusun rencana permodalan usaha kecil dan menentukan tenor pinjaman yang paling tepat.',
      note: '✓ Layanan tatap muka di kantor',
      highlight: false,
    },
  ]

  return (
    <section id="layanan" className="py-24 px-6 bg-stone-950 text-white relative overflow-hidden border-b border-stone-800">
      
      {/* Background subtle radial gradient */}
      <div
        className="absolute top-0 right-1/4 w-[600px] h-[600px] pointer-events-none opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(16,185,129,0.3) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="max-w-[1280px] mx-auto relative z-10">
        
        {/* Section Header: Pill Badge + Heading matching Section 4 in Screenshot Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-16">
          <div className="lg:col-span-8">
            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-800 bg-stone-900 text-xs font-semibold text-emerald-400 tracking-wide mb-6">
                <span>( Layanan Finansial )</span>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={100}>
              <h2 className="text-white font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] uppercase">
                Layanan Simpan Pinjam<br />
                <span className="text-emerald-400">Adil, Amanah & Transparan</span>
              </h2>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-4">
            <ScrollReveal animation="fade-up" delay={200}>
              <p className="text-stone-400 text-sm sm:text-base leading-relaxed lg:text-right">
                Seluruh produk koperasi dirancang berdasarkan asas gotong royong dan kepatuhan regulasi UU Perkoperasian untuk kemaslahatan bersama.
              </p>
            </ScrollReveal>
          </div>
        </div>

        {/* Dark Bento Cards Grid (3 columns on Desktop like reference) */}
        <ScrollRevealGroup animation="fade-up" stagger={80} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s) => (
            <div
              key={s.code}
              className={`rounded-3xl p-7 border transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between relative group ${
                s.highlight
                  ? 'bg-gradient-to-b from-stone-900 to-stone-950 border-emerald-800/80 shadow-lg shadow-emerald-950/40'
                  : 'bg-stone-900/60 border-stone-800/90 hover:border-stone-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="font-mono text-xs font-bold text-stone-500">
                    {s.code}
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    s.highlight
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                      : 'bg-stone-800 text-stone-300 border-stone-700'
                  }`}>
                    {s.tag}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-300 transition-colors">
                  {s.title}
                </h3>

                <div className="flex items-baseline gap-1.5 mb-4">
                  <span className="font-mono text-2xl font-black text-emerald-400">
                    {s.amount}
                  </span>
                  <span className="text-xs text-stone-400 font-medium">
                    {s.period}
                  </span>
                </div>

                <p className="text-stone-400 text-xs sm:text-sm leading-relaxed mb-6">
                  {s.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-800/80 text-[11px] font-semibold text-emerald-400/90">
                {s.note}
              </div>
            </div>
          ))}
        </ScrollRevealGroup>

      </div>
    </section>
  )
}
