import { ScrollReveal, ScrollRevealGroup } from "./ScrollReveal";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";
import { resolveImageUrl } from "@/utils/imageUrl";

export default function About() {
  const cmsContent = useAppSelector((state) => state.cms.kontenPublik);
  const aboutCms = cmsContent?.about;

  const aboutData = {
    badge: aboutCms?.badge || "( Profil Koperasi & Legalitas )",
    title: aboutCms?.title || COOPERATIVE_INFO.NAME,
    headline:
      aboutCms?.headline ||
      "Wadah Gotong Royong & Kemandirian Ekonomi Bersama",
    description:
      aboutCms?.description ||
      `Koperasi Konsumen Desa Peduli Buruh Migran Indramayu hadir sebagai wadah ekonomi bersama yang didirikan berdasarkan Akta Pendirian Nomor 29 tanggal 17 Mei 2023 dan berlokasi di Desa Juntinyuat, Kecamatan Juntinyuat, Kabupaten Indramayu. Berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan, koperasi ini berkomitmen untuk meningkatkan kesejahteraan anggota serta masyarakat melalui pelayanan dan pengembangan usaha koperasi yang berkelanjutan. Dengan mengedepankan prinsip keterbukaan, demokrasi, kemandirian, dan partisipasi aktif anggota, koperasi menjadi ruang kolaborasi dalam memperkuat ekonomi masyarakat serta mendukung pemberdayaan komunitas peduli buruh migran di Kabupaten Indramayu.`,
    imageUrl:
      aboutCms?.imageUrl ||
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&auto=format&fit=crop&q=80",
    imageCaption:
      aboutCms?.imageCaption || "Legalitas Resmi Berbadan Hukum",
    legalNumber: aboutCms?.legalNumber || "Akta Pendirian Nomor 29",
    legalDate: aboutCms?.legalDate || "17 Mei 2023",
    jurisdiction:
      aboutCms?.jurisdiction || "Desa Juntinyuat, Kab. Indramayu",
    foundationPrinciple:
      aboutCms?.foundationPrinciple ||
      "Pancasila & UUD 1945, Asas Kekeluargaan",
    foundedYear: aboutCms?.foundedYear || "2023",
    vision: aboutCms?.vision || COOPERATIVE_INFO.VISION,
  };

  const defaultMissions = [
    {
      num: "01",
      title: "Profesionalisme Pengelola",
      desc: "Meningkatkan profesionalisme pengelola koperasi yang terdiri dari pengurus, pengawas, dan karyawan dalam tata kelola modern dan berintegritas.",
      tag: "Tata Kelola Amanah",
    },
    {
      num: "02",
      title: "Partisipasi Aktif Anggota",
      desc: "Meningkatkan partisipasi aktif seluruh anggota sebagai pemilik sekaligus pengguna utama jasa dan layanan koperasi.",
      tag: "Demokrasi Ekonomi",
    },
    {
      num: "03",
      title: "Pelayanan & Usaha Produktif",
      desc: "Meningkatkan pelayanan pembiayaan simpan pinjam dan pengembangan unit usaha produktif koperasi secara berkelanjutan.",
      tag: "Kemandirian Finansial",
    },
    {
      num: "04",
      title: "Kerjasama Usaha Strategis",
      desc: "Melakukan kerjasama usaha yang saling menguntungkan dengan mitra kerja dan pemangku kepentingan demi ekspansi ekonomi komunitas.",
      tag: "Kolaborasi Luas",
    },
  ];

  const activeMissions =
    aboutCms?.missions && aboutCms.missions.length > 0
      ? aboutCms.missions
      : defaultMissions;

  // Default officer profiles
  const officerProfiles: Record<
    string,
    { roleTag: string; avatarUrl: string; duty: string; badgeColor: string }
  > = {
    ketua: {
      roleTag: "Pimpinan Eksekutif Tertinggi",
      avatarUrl:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
      duty: "Penanggung jawab umum arah kebijakan strategis, legalitas operasional, dan representasi resmi koperasi.",
      badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-300",
    },
    pengawas: {
      roleTag: "Pengawas Independen",
      avatarUrl:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face",
      duty: "Pengawasan independen kepatuhan anggaran dasar, transparansi tata kelola keuangan, dan persiapan audit RAT.",
      badgeColor: "bg-purple-50 text-purple-800 border-purple-300",
    },
    sekretaris: {
      roleTag: "Administrasi & Keanggotaan",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
      duty: "Pengelolaan tata usaha organisasi, verifikasi dokumen fisik pendaftaran anggota, dan inventaris aset kantor.",
      badgeColor: "bg-blue-50 text-blue-800 border-blue-300",
    },
    bendahara: {
      roleTag: "Pengelola Arus Kas & Bank",
      avatarUrl:
        "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face",
      duty: "Pengelolaan buku kas dan bank, pencatatan simpanan pokok/wajib anggota, dan verifikasi pencairan pinjaman.",
      badgeColor: "bg-amber-50 text-amber-800 border-amber-300",
    },
    pengurus: {
      roleTag: "Pengurus Operasional",
      avatarUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
      duty: "Pelaksanaan operasional unit usaha, pelayanan anggota, dan koordinasi lapangan.",
      badgeColor: "bg-stone-50 text-stone-800 border-stone-300",
    },
  };

  // Active officers structured for display from CMS or defaults
  const rawOfficers =
    cmsContent?.officers && cmsContent.officers.length > 0
      ? cmsContent.officers
      : [
          {
            id: "OFF-001",
            fullName: "Drs. H. Bambang Soedirman, M.M.",
            positionTitle: "Ketua Pengurus",
            skNumber: "SK-01/KOP-PMI/V/2023",
            termStartYear: 2023,
            termEndYear: 2028,
            role: "ketua",
            roleTag: "Pimpinan Eksekutif Tertinggi",
            avatarUrl:
              "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
            duty: "Penanggung jawab umum arah kebijakan strategis, legalitas operasional, dan representasi resmi koperasi.",
            badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-300",
          },
          {
            id: "OFF-004",
            fullName: "Prof. Ir. Suyanto, Ph.D.",
            positionTitle: "Ketua Badan Pengawas",
            skNumber: "SK-04/KOP-PMI/V/2023",
            termStartYear: 2023,
            termEndYear: 2028,
            role: "pengawas",
            roleTag: "Pengawas Independen",
            avatarUrl:
              "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face",
            duty: "Pengawasan independen kepatuhan anggaran dasar, transparansi tata kelola keuangan, dan persiapan audit RAT.",
            badgeColor: "bg-purple-50 text-purple-800 border-purple-300",
          },
          {
            id: "OFF-003",
            fullName: "Ahmad Fauzi, S.Kom.",
            positionTitle: "Sekretaris Umum",
            skNumber: "SK-03/KOP-PMI/V/2023",
            termStartYear: 2023,
            termEndYear: 2028,
            role: "sekretaris",
            roleTag: "Administrasi & Keanggotaan",
            avatarUrl:
              "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
            duty: "Pengelolaan tata usaha organisasi, verifikasi dokumen fisik pendaftaran anggota, dan inventaris aset kantor.",
            badgeColor: "bg-blue-50 text-blue-800 border-blue-300",
          },
          {
            id: "OFF-002",
            fullName: "Hj. Nurul Hidayati, S.E.",
            positionTitle: "Bendahara Kas & Perbankan",
            skNumber: "SK-02/KOP-PMI/V/2023",
            termStartYear: 2023,
            termEndYear: 2028,
            role: "bendahara",
            roleTag: "Pengelola Arus Kas & Bank",
            avatarUrl:
              "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face",
            duty: "Pengelolaan buku kas dan bank, pencatatan simpanan pokok/wajib anggota, dan verifikasi pencairan pinjaman.",
            badgeColor: "bg-amber-50 text-amber-800 border-amber-300",
          },
        ];

  const leadershipLevel = rawOfficers.filter(
    (o) => o.role === "ketua" || o.role === "pengawas",
  );
  const operationalLevel = rawOfficers.filter(
    (o) => o.role !== "ketua" && o.role !== "pengawas",
  );

  const coreValues = [
    "Purna PMI & Keluarga",
    "Simpan Pinjam Adil (Nihil Rentenir)",
    "Unit Usaha Produktif Desa",
    "Perlindungan & Advokasi Migran",
    "Ekonomi Desa Juntinyuat",
    "Keterbukaan & Transparansi Digital",
  ];

  return (
    <section
      id="tentang"
      className="py-24 px-6 bg-[#FAFAF8] text-stone-900 border-b border-stone-200/80"
    >
      <div className="max-w-[1280px] mx-auto space-y-24">
        {/* ─── BLOK 1: Profil & Sejarah Pendirian Resmi ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Kolom Kiri: Narasi Sejarah & Legalitas */}
          <div className="lg:col-span-7 relative">
            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
                <span>{aboutData.badge}</span>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={100}>
              <h2 className="text-stone-950 font-black text-[clamp(2.1rem,3.8vw,3.2rem)] tracking-tight leading-[1.12] mb-6 uppercase">
                {aboutData.headline}
              </h2>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={150}>
              <p className="text-stone-600 text-sm sm:text-base leading-relaxed text-justify mb-6">
                {aboutData.description}
              </p>
            </ScrollReveal>

            {/* Legalitas Mini Bar */}
            <ScrollReveal animation="fade-up" delay={200}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs">
                  <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Nomor Akta
                  </div>
                  <div className="text-xs font-bold text-stone-900 font-mono mt-0.5">
                    {aboutData.legalNumber}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    {aboutData.legalDate}
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs">
                  <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Kedudukan Hukum
                  </div>
                  <div className="text-xs font-bold text-stone-900 mt-0.5">
                    {aboutData.jurisdiction}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    Kabupaten Indramayu
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs">
                  <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Asas & Landasan
                  </div>
                  <div className="text-xs font-bold text-emerald-800 mt-0.5">
                    {aboutData.foundationPrinciple}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    Asas Kekeluargaan
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Kolom Kanan: Foto Dokumentasi Tim & Komunitas */}
          <div className="lg:col-span-5">
            <ScrollReveal animation="fade-left" delay={200}>
              <div className="relative">
                <div className="absolute -inset-2 bg-gradient-to-tr from-emerald-600/20 to-stone-400/20 rounded-[36px] blur-sm -z-10" />

                <div className="rounded-[32px] overflow-hidden shadow-2xl border border-stone-200/90 bg-stone-100 aspect-[4/3] group relative">
                  <img
                    src={resolveImageUrl(aboutData.imageUrl)}
                    alt={`Tim dan Anggota ${COOPERATIVE_INFO.NAME}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/20 to-transparent" />

                  {/* Floating Badge */}
                  <div className="absolute bottom-5 left-5 right-5 text-white">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/30 backdrop-blur-md border border-emerald-400/40 text-[11px] font-bold mb-1.5 text-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {aboutData.imageCaption}
                    </div>
                    <div className="font-bold text-sm text-stone-100">
                      Pemberdayaan Purna Buruh Migran Indonesia
                    </div>
                    <div className="text-xs text-stone-300">
                      Kecamatan Juntinyuat, Kabupaten Indramayu, Jawa Barat
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* ─── BLOK 2: Dedikasi Visi & Misi Koperasi ─── */}
        <div className="pt-6 border-t border-stone-200/80">
          {/* Header Visi Misi */}
          <div className="text-center max-w-3xl mx-auto mb-12">
            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-900 tracking-wide mb-4">
                <span>( Haluan & Komitmen Organisasi )</span>
              </div>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={80}>
              <h3 className="text-stone-950 font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight uppercase">
                Visi & Misi Koperasi
              </h3>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={120}>
              <p className="text-stone-600 text-sm sm:text-base mt-2">
                Pedoman fundamental kepengurusan dan arah kebijakan strategis dalam mewujudkan pelayanan optimal dan kesejahteraan anggota.
              </p>
            </ScrollReveal>
          </div>

          {/* Visi Koperasi Card */}
          <ScrollReveal animation="fade-up" delay={150}>
            <div className="relative rounded-3xl bg-[#07190D] p-8 sm:p-12 text-white border border-[#075D20]/50 shadow-xl overflow-hidden mb-8">
              <div
                className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 900 450"
                  fill="none"
                  className="w-full h-full object-cover"
                >
                  <path
                    d="M-80,180 C120,60 320,320 620,130 C780,40 880,190 980,240"
                    stroke="#10b981"
                    strokeWidth="1.6"
                    fill="none"
                  />
                  <path
                    d="M-80,220 C120,100 320,360 620,170 C780,80 880,230 980,280"
                    stroke="#10b981"
                    strokeWidth="1.6"
                    fill="none"
                  />
                </svg>
              </div>

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-3xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold font-mono uppercase tracking-wider mb-3 border border-emerald-500/30">
                    VISI KOPERASI
                  </div>
                  <blockquote className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug italic">
                    "{aboutData.vision}"
                  </blockquote>
                  <p className="text-stone-300 text-xs sm:text-sm mt-3 leading-relaxed">
                    Setiap kebijakan keuangan, penyaluran pinjaman tanpa denda, dan kegiatan pemberdayaan dirancang untuk mencapai keadilan ekonomi bagi anggota dan masyarakat desa.
                  </p>
                </div>

                <div className="shrink-0">
                  <div className="w-20 h-20 rounded-2xl bg-emerald-900/40 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <svg
                      width="40"
                      height="40"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
                      <path d="M12 7v5l3 3" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Misi Koperasi Grid */}
          <ScrollRevealGroup
            animation="fade-up"
            stagger={80}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {activeMissions.map((m) => (
              <div
                key={m.num}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-black px-2.5 py-1 rounded-xl bg-stone-100 text-stone-800 border border-stone-200 group-hover:bg-emerald-950 group-hover:text-emerald-300 transition-colors">
                      {m.num}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {m.tag}
                    </span>
                  </div>

                  <h4 className="text-base font-extrabold text-stone-900 mb-2 group-hover:text-emerald-900 transition-colors leading-tight">
                    {m.title}
                  </h4>

                  <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                    {m.desc}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-stone-100 flex items-center gap-1.5 text-[11px] font-bold text-stone-400 group-hover:text-emerald-700 transition-colors">
                  <span>Misi Resmi Koperasi</span>
                  <span>→</span>
                </div>
              </div>
            ))}
          </ScrollRevealGroup>
        </div>

        {/* ─── BLOK 3: Struktur Pengurus & Dewan Pengawas Resmi ─── */}
        <div className="pt-6 border-t border-stone-200/80">
          {/* Header Struktural */}
          <div className="text-center max-w-3xl mx-auto mb-12">
            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-bold text-stone-800 tracking-wide mb-4 shadow-2xs">
                <span>( Struktur Kepengurusan Resmi )</span>
              </div>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={80}>
              <h3 className="text-stone-950 font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight uppercase">
                Struktur Pengurus & Dewan Pengawas
              </h3>
            </ScrollReveal>
            <ScrollReveal animation="fade-up" delay={120}>
              <p className="text-stone-600 text-sm sm:text-base mt-2">
                Amanah kepemimpinan resmi Koperasi Konsumen Desa Peduli Buruh Migran Indramayu masa bakti 2023 – 2028 berdasarkan Akta Pendirian Nomor 29 dan hasil Rapat Anggota Tahunan (RAT).
              </p>
            </ScrollReveal>
          </div>

          <div className="space-y-6">
            {/* Tingkat 1: Pimpinan Eksekutif & Pengawas Independen */}
            {leadershipLevel.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3 px-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span>Pimpinan Umum & Badan Pengawas</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {leadershipLevel.map((officer) => {
                    const profile =
                      officerProfiles[officer.role] || officerProfiles.ketua;
                    return (
                      <div
                        key={officer.id}
                        className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center gap-5 group"
                      >
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          <img
                            src={resolveImageUrl(
                              officer.avatarUrl || profile.avatarUrl,
                            )}
                            alt={officer.fullName}
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-stone-200 group-hover:border-emerald-600 transition-colors shadow-xs"
                          />
                          <span
                            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
                            title="Pengurus Aktif"
                          />
                        </div>

                        {/* Detail */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                                officer.badgeColor || profile.badgeColor
                              }`}
                            >
                              {officer.roleTag || profile.roleTag}
                            </span>
                            <span className="text-[10px] font-mono text-stone-500 font-semibold">
                              Periode {officer.termStartYear} – {officer.termEndYear}
                            </span>
                          </div>

                          <h4 className="text-lg font-black text-stone-950 tracking-tight leading-snug group-hover:text-emerald-900 transition-colors">
                            {officer.fullName}
                          </h4>

                          <div className="text-xs font-bold text-emerald-800 mb-2">
                            {officer.positionTitle}
                          </div>

                          <p className="text-stone-600 text-xs leading-relaxed line-clamp-2">
                            {officer.duty || profile.duty}
                          </p>

                          <div className="mt-2.5 pt-2 border-t border-stone-100 text-[10px] font-mono text-stone-400">
                            Legalitas: {officer.skNumber}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tingkat 2: Pengelola Operasional & Keuangan */}
            {operationalLevel.length > 0 && (
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3 px-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>Pengelola Administrasi & Kebendaharaan Kas</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {operationalLevel.map((officer) => {
                    const profile =
                      officerProfiles[officer.role] || officerProfiles.sekretaris;
                    return (
                      <div
                        key={officer.id}
                        className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col sm:flex-row items-start sm:items-center gap-5 group"
                      >
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          <img
                            src={resolveImageUrl(
                              officer.avatarUrl || profile.avatarUrl,
                            )}
                            alt={officer.fullName}
                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-stone-200 group-hover:border-emerald-600 transition-colors shadow-xs"
                          />
                          <span
                            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
                            title="Pengurus Aktif"
                          />
                        </div>

                        {/* Detail */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                                officer.badgeColor || profile.badgeColor
                              }`}
                            >
                              {officer.roleTag || profile.roleTag}
                            </span>
                            <span className="text-[10px] font-mono text-stone-500 font-semibold">
                              Periode {officer.termStartYear} – {officer.termEndYear}
                            </span>
                          </div>

                          <h4 className="text-lg font-black text-stone-950 tracking-tight leading-snug group-hover:text-emerald-900 transition-colors">
                            {officer.fullName}
                          </h4>

                          <div className="text-xs font-bold text-emerald-800 mb-2">
                            {officer.positionTitle}
                          </div>

                          <p className="text-stone-600 text-xs leading-relaxed line-clamp-2">
                            {officer.duty || profile.duty}
                          </p>

                          <div className="mt-2.5 pt-2 border-t border-stone-100 text-[10px] font-mono text-stone-400">
                            Legalitas: {officer.skNumber}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── BLOK 4: Nilai-Nilai & Fokus Komunitas ─── */}
        <div className="pt-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-stone-500">
                  Fokus Pemberdayaan & Identitas
                </h4>
                <div className="text-base font-extrabold text-stone-900 mt-0.5">
                  Komitmen Melayani Komunitas Buruh Migran & Desa Juntinyuat
                </div>
              </div>
              <div className="text-xs text-stone-500 font-medium">
                Pilar ekonomi kekeluargaan tanpa jeratan rentenir
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 items-center">
              {coreValues.map((val) => (
                <span
                  key={val}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold text-stone-800 bg-stone-50 border border-stone-200/80 hover:bg-emerald-50 hover:text-emerald-900 hover:border-emerald-300 transition-colors cursor-default select-none shadow-2xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                  {val}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
