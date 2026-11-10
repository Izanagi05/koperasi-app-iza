import { ScrollReveal, ScrollRevealGroup } from "./ScrollReveal";

const pillars = [
  {
    num: "01",
    title: "Transparansi Penuh",
    desc: "Buku kas dan mutasi simpanan dicatat secara digital. Setiap anggota berhak memantau kepatuhan saldo kapan saja.",
  },
  {
    num: "02",
    title: "Keamanan Data Sah",
    desc: "Identitas NIK dan dokumen simpanan dikelola dengan standar proteksi digital serta pengawasan berkala Dewan Pengawas.",
  },
  {
    num: "03",
    title: "Nihil Bunga Berbunga",
    desc: "Evaluasi pinjaman per siklus 3 bulan tanpa denda penalti harian atau bunga bergulung yang merugikan anggota.",
  },
  {
    num: "04",
    title: "Akuntabilitas RAT",
    desc: "Laporan pertanggungjawaban tahunan diaudit secara terbuka dan Sisa Hasil Usaha (SHU) dibagikan adil kepada anggota.",
  },
];

export default function TrustPillars() {
  return (
    <section className="bg-[#FAFAF8] py-20 px-6 border-b border-stone-200">
      <div className="max-w-[1280px] mx-auto">
        {/* Section Header */}
        <div className="max-w-2xl mb-14">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
              <span>( Fondasi Layanan )</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] mb-4 uppercase">
              Pondasi Kepercayaan
              <br />
              <span className="text-emerald-800">
                & Transparansi Finansial
              </span>
            </h2>
          </ScrollReveal>
        </div>

        {/* 4 Cards Grid */}
        <ScrollRevealGroup
          animation="fade-up"
          stagger={90}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {pillars.map((p) => (
            <div
              key={p.num}
              className="bg-white rounded-3xl p-7 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-2xl bg-stone-100 border border-stone-200 text-stone-900 flex items-center justify-center font-mono font-bold text-xs mb-5">
                  {p.num}
                </div>

                <h3 className="font-extrabold text-stone-900 text-lg mb-2 tracking-tight">
                  {p.title}
                </h3>

                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                  {p.desc}
                </p>
              </div>

              <div className="pt-4 mt-6 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span>Standar Mutu Koperasi</span>
                <span>✓</span>
              </div>
            </div>
          ))}
        </ScrollRevealGroup>
      </div>
    </section>
  );
}