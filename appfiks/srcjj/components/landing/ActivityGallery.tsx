
import { useState } from "react";
import { ScrollReveal, ScrollRevealGroup } from "./ScrollReveal";

import { useAppSelector } from "@/store/hooks";
import type { CmsGalleryPublik } from "@/services/api/cmsApi";

import { Modal } from "@/components/ui/Modal";
import PolaroidLineCarousel, {
  type Slide,
} from "@/components/ui/polaroid-line-carousel";

import {
  Images,
  ChevronDown,
  ChevronUp,
  Grid,
  Sparkles,
  X,
} from "lucide-react";

// Fallback ketika data CMS belum tersedia
const DUMMY_GALLERY_FALLBACK: CmsGalleryPublik[] = [
  {
    id: "gal-1",
    title: "Rapat Anggota Tahunan (RAT) Tahun Buku 2023-2024",
    category: "ORGANISASI",
    date: "15 Februari 2024",
    location: "Aula Kantor Koperasi Desa Juntinyuat",
    imageUrl:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80",
    description:
      "Musyawarah akbar pertanggungjawaban pengurus, pengesahan laporan keuangan, dan pembagian Sisa Hasil Usaha (SHU) secara transparan kepada seluruh anggota.",
    isFeatured: true,
  },
  {
    id: "gal-2",
    title: "Pelatihan Kewirausahaan & Literasi Finansial Purna PMI",
    category: "PELATIHAN",
    date: "20 Mei 2024",
    location: "Balai Pertemuan Warga Juntinyuat",
    imageUrl:
      "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80",
    description:
      "Pembekalan keterampilan wirausaha mandiri, pembukuan kas digital usaha mikro, serta penyusunan rencana bisnis bagi keluarga dan purna buruh migran.",
    isFeatured: true,
  },
  {
    id: "gal-3",
    title: "Operasi Pasar Murah & Distribusi Sembako Anggota",
    category: "UNIT_USAHA",
    date: "10 Agustus 2024",
    location: "Toko Niaga Koperasi Indramayu",
    imageUrl:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&auto=format&fit=crop&q=80",
    description:
      "Penyediaan pasokan sembako terjangkau dan penyerapan produk lokal hasil kerajinan dan olahan pangan purna migran melalui etalase toko koperasi.",
    isFeatured: false,
  },
  {
    id: "gal-4",
    title: "Penyuluhan Migrasi Aman & Perlindungan Ketenagakerjaan",
    category: "ADVOKASI",
    date: "12 Oktober 2024",
    location: "Kecamatan Juntinyuat, Indramayu",
    imageUrl:
      "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=900&auto=format&fit=crop&q=80",
    description:
      "Edukasi prosedur migrasi resmi, pencegahan jeratan calo ilegal/rentenir, serta penguatan posko aduan hak perlindungan buruh migran bersama Migrant CARE.",
    isFeatured: true,
  },
  {
    id: "gal-5",
    title: "Rapat Koordinasi & Evaluasi Kepatuhan Operasional",
    category: "ORGANISASI",
    date: "18 Januari 2025",
    location: "Ruang Rapat Utama Koperasi",
    imageUrl:
      "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=900&auto=format&fit=crop&q=80",
    description:
      "Evaluasi kinerja triwulan buku kas, verifikasi berkas anggota fisik, serta tindak lanjut usulan pembiayaan pinjaman mikro anggota desa.",
    isFeatured: false,
  },
  {
    id: "gal-6",
    title: "Aksi Peduli Sosial & Santunan Keluarga Purna PMI",
    category: "SOSIAL",
    date: "05 April 2025",
    location: "Kompleks Karangampel & Juntinyuat",
    imageUrl:
      "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=900&auto=format&fit=crop&q=80",
    description:
      "Pemberian tali asih dana sosial koperasi dan paket bantuan bagi keluarga lansia purna migran yang membutuhkan sebagai wujud asas kekeluargaan.",
    isFeatured: false,
  },
  {
    id: "gal-7",
    title: "Pemberian Apresiasi & SHU Anggota Berprestasi",
    category: "ORGANISASI",
    date: "12 Juni 2025",
    location: "Aula Kantor Koperasi Desa Juntinyuat",
    imageUrl:
      "https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=900&auto=format&fit=crop&q=80",
    description:
      "Penyerahan insentif partisipasi simpanan dan piagam penghargaan bagi anggota paling aktif bertransaksi di unit usaha koperasi.",
    isFeatured: false,
  },
  {
    id: "gal-8",
    title: "Kunjungan Lapangan & Verifikasi Usaha Anggota",
    category: "PELATIHAN",
    date: "28 Agustus 2025",
    location: "Sentra Usaha Olahan Pangan Juntinyuat",
    imageUrl:
      "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=900&auto=format&fit=crop&q=80",
    description:
      "Peninjauan langsung usaha kuliner dan kerajinan tangan binaan koperasi untuk monitoring perputaran dana pembiayaan simpan pinjam.",
    isFeatured: false,
  },
];

export default function ActivityGallery() {
  // Data galeri CMS dari Redux
  const rawItems = useAppSelector(
    (state) => state.cms.kontenPublik?.gallery,
  );

  const galleryItems = Array.isArray(rawItems)
    ? rawItems
    : DUMMY_GALLERY_FALLBACK;

  // Interactive states
  const [showAllGrid, setShowAllGrid] = useState(false);

  const [selectedItem, setSelectedItem] =
    useState<CmsGalleryPublik | null>(null);

  // Map gallery items to Polaroid Slides format
  const polaroidSlides: Slide[] = galleryItems.map((item) => ({
    image: item.imageUrl,
    title: item.title,
    alt: item.title,
    date: item.date,
    location: item.location ?? undefined,
  }));

  // Handle click on a polaroid slide
  const handleSlideClick = (index: number, slide: Slide) => {
    const matched = galleryItems[index];

    if (matched) {
      setSelectedItem(matched);
    } else {
      setSelectedItem({
        id: `slide-${index}`,
        title: slide.title || "Dokumentasi Kegiatan",
        date: slide.date || "Tahun Buku 2024",
        location: slide.location || "Desa Juntinyuat, Indramayu",
        imageUrl: slide.image || "",
        category: "ORGANISASI",
        description: "",
        isFeatured: false,
      });
    }
  };

  return (
    <section
      id="galeri"
      className="py-24 px-6 bg-[#FAFAF8] text-stone-900 border-b border-stone-200/80 relative overflow-hidden"
    >
      <div className="max-w-[1280px] mx-auto space-y-12">

        {/* 1. Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <ScrollReveal animation="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
                <span>( Dokumentasi & Kegiatan )</span>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={80}>
              <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4vw,3.4rem)] tracking-tight leading-[1.1] uppercase">
                Galeri Aktivitas Koperasi
                <br />
                <span className="text-emerald-800">
                  Kiprah Nyata di Desa Juntinyuat
                </span>
              </h2>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={120}>
              <p className="text-stone-600 text-sm sm:text-base mt-4 leading-relaxed">
                Merekam jejak gotong royong, musyawarah RAT tahunan,
                pelatihan kemandirian ekonomi purna buruh migran, serta
                penyuluhan migrasi aman. Geser foto polaroid dengan drag
                kursor mouse, klik kartu foto, atau tombol panah navigasi.
              </p>
            </ScrollReveal>
          </div>

          {/* Quick Counter Info */}
          <div className="shrink-0 flex items-center gap-3">
            <div className="px-5 py-3 rounded-2xl bg-white border border-stone-200/90 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-lg font-mono">
                {galleryItems.length}
              </div>

              <div>
                <div className="text-xs font-bold text-stone-900">
                  Foto Kegiatan
                </div>
                <div className="text-[11px] text-stone-500">
                  Tersedia di Galeri
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Polaroid Line Carousel */}
        {galleryItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-stone-200 text-center max-w-lg mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-stone-100 text-stone-400 mx-auto flex items-center justify-center mb-4">
              <Images className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-bold text-stone-800 mb-1">
              Belum Ada Dokumentasi Kegiatan
            </h3>

            <p className="text-stone-500 text-xs">
              Arsip dokumentasi kegiatan saat ini kosong. Anda dapat
              menambahkan foto kegiatan baru melalui CMS Manajemen.
            </p>
          </div>
        ) : (
          <ScrollReveal animation="fade-up" delay={150}>
            <div className="relative rounded-[32px] overflow-hidden border border-emerald-950/20 shadow-2xl bg-[#091510]">
              {/* Guide Hint */}
              <div className="absolute top-4 left-6 z-20 flex items-center gap-2 text-[11px] font-semibold text-emerald-300/80 pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  Geser tali jemuran atau gunakan tombol panah untuk memutar
                  foto
                </span>
              </div>

              <PolaroidLineCarousel
                slides={polaroidSlides}
                height={570}
                cardWidth={265}
                sag={34}
                swing={0.9}
                autoplay={4500}
                string="#6ee7b7"
                background="#091510"
                ink="#ffffff"
                onSlideClick={handleSlideClick}
                ariaLabel="Galeri Foto Polaroid Kegiatan Koperasi"
              />
            </div>
          </ScrollReveal>
        )}

        {/* 3. Tombol Lihat Semua Galeri */}
        {galleryItems.length > 6 && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setShowAllGrid(!showAllGrid)}
              className="inline-flex items-center gap-3 px-7 py-3.5 rounded-2xl bg-[#091510] hover:bg-[#0f241c] text-white font-bold text-sm shadow-xl shadow-stone-950/15 border border-emerald-900/60 hover:border-emerald-500 transition-all duration-300 active:scale-[0.98] cursor-pointer group"
            >
              <Grid className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />

              <span>
                {showAllGrid
                  ? "Tutup Tampilan Galeri Lengkap"
                  : `Lihat Semua Galeri (${galleryItems.length} Foto Kegiatan)`}
              </span>

              {showAllGrid ? (
                <ChevronUp className="w-4 h-4 text-stone-400 group-hover:text-white" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone-400 group-hover:text-white" />
              )}
            </button>

            <p className="text-[11px] text-stone-500 mt-2 font-medium">
              Buka seluruh arsip dokumentasi kegiatan tanpa memuat ulang
              halaman
            </p>
          </div>
        )}

        {/* 4. Galeri Lengkap */}
        {showAllGrid && (
          <div className="pt-8 border-t border-stone-300/80 space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-stone-200/90 shadow-xs">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Koleksi Dokumentasi Kegiatan</span>
                </div>

                <h3 className="text-xl font-black text-stone-950 tracking-tight">
                  Arsip Lengkap Aktivitas Koperasi ({galleryItems.length}{" "}
                  Foto)
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowAllGrid(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tutup Galeri</span>
              </button>
            </div>

            {/* Responsive Grid */}
            <ScrollRevealGroup
              animation="fade-up"
              stagger={60}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {galleryItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="bg-white rounded-3xl overflow-hidden border border-stone-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Photo Container */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                      {/* Featured Badge */}
                      {item.isFeatured && (
                        <div className="absolute top-3.5 right-3.5">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 font-bold text-[10px] uppercase tracking-wider backdrop-blur-md border border-emerald-700/50 shadow-xs">
                            Unggulan
                          </span>
                        </div>
                      )}

                      {/* Date */}
                      <div className="absolute bottom-3 left-3 text-white text-[11px] font-medium flex items-center gap-1.5 drop-shadow-sm">
                        <span>🗓️ {item.date}</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      <h4 className="font-extrabold text-stone-900 text-base sm:text-lg group-hover:text-emerald-800 transition-colors leading-snug">
                        {item.title}
                      </h4>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="px-6 pb-5 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span className="truncate max-w-[200px] text-[11px] font-medium">
                      📍 {item.location || "Desa Juntinyuat, Indramayu"}
                    </span>

                    <span className="font-bold text-emerald-700 text-xs group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Lihat Foto <span>→</span>
                    </span>
                  </div>
                </div>
              ))}
            </ScrollRevealGroup>
          </div>
        )}
      </div>

      {/* 5. Lightbox / Detail Modal */}
      {selectedItem && (
        <Modal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title="Dokumentasi Kegiatan Koperasi"
        >
          <div className="space-y-4">
            {/* Full Image */}
            <div className="rounded-2xl overflow-hidden aspect-[16/10] bg-stone-950 border border-stone-200">
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Badges & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-600 bg-stone-100 px-3 py-1 rounded-lg border border-stone-200">
                  Dokumentasi Koperasi
                </span>

                {selectedItem.isFeatured && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold text-xs border border-emerald-300/80">
                    Kegiatan Unggulan
                  </span>
                )}
              </div>

              <div className="text-xs font-medium text-stone-500">
                🗓️ {selectedItem.date}
              </div>
            </div>

            {/* Title & Location */}
            <div>
              <h3 className="font-black text-xl text-stone-950 tracking-tight leading-snug">
                {selectedItem.title}
              </h3>

              {selectedItem.location && (
                <div className="text-xs text-stone-500 mt-1 flex items-center gap-1">
                  <span>📍</span>
                  <span>{selectedItem.location}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {selectedItem.description && (
              <p className="text-sm text-stone-600 leading-relaxed">
                {selectedItem.description}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="h-10 px-5 rounded-xl bg-stone-950 text-white font-bold text-xs hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Tutup Galeri
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
