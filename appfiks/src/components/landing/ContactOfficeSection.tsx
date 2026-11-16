import { ScrollReveal } from "./ScrollReveal";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useAppSelector } from "@/store/hooks";
import LeafletMap from "@/components/ui/LeafletMap";

export default function ContactOfficeSection() {
  const contactData = useAppSelector(
    (state) => state.cms.kontenPublik?.contact,
  );

  const address = contactData?.address || COOPERATIVE_INFO.ADDRESS;
  const phone = contactData?.phone || COOPERATIVE_INFO.PHONE;
  const email = contactData?.email || COOPERATIVE_INFO.EMAIL;
  const operatingHours =
    contactData?.operatingHours || COOPERATIVE_INFO.OFFICE_HOURS;

  const whatsappNumber = (
    contactData?.whatsapp || phone
  ).replace(/\D/g, "");

  const whatsappMessage =
    "Halo Sekretariat Koperasi Peduli Buruh Migran Indramayu, saya ingin bertanya mengenai layanan dan pendaftaran keanggotaan.";

  return (
    <section
      id="kontak"
      className="py-24 px-6 bg-white text-stone-900 border-b border-stone-200"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="max-w-2xl mb-16">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-[#FAFAF8] text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
              <span>( Kantor & Jam Layanan )</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] mb-4 uppercase">
              Kunjungi Kantor Resmi
              <br />
              <span className="text-emerald-800">
                Untuk Verifikasi & Konsultasi
              </span>
            </h2>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={200}>
            <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
              Verifikasi keabsahan dokumen keanggotaan dan pembayaran
              Simpanan Pokok dilayani secara tatap muka oleh petugas resmi
              koperasi.
            </p>
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: 4 Info Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Card 1: Alamat Kantor */}
            <div className="bg-[#FAFAF8] p-7 rounded-3xl border border-stone-200 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center mb-4">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                    />
                  </svg>
                </div>

                <h3 className="font-extrabold text-stone-900 text-base mb-1">
                  Kantor Pusat
                </h3>

                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-3">
                  {address}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-200 text-xs text-emerald-800 font-bold">
                Kantor Koperasi Peduli Buruh Migran Indramayu
              </div>
            </div>

            {/* Card 2: Jam Operasional */}
            <div className="bg-[#FAFAF8] p-7 rounded-3xl border border-stone-200 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center mb-4">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>

                <h3 className="font-extrabold text-stone-900 text-base mb-1">
                  Jam Operasional
                </h3>

                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-3">
                  {operatingHours}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-200 text-xs text-amber-700 font-bold">
                * Tutup hari Minggu & libur nasional
              </div>
            </div>

            {/* Card 3: Telepon & Email */}
            <div className="bg-[#FAFAF8] p-7 rounded-3xl border border-stone-200 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center mb-4">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                    />
                  </svg>
                </div>

                <h3 className="font-extrabold text-stone-900 text-base mb-1">
                  Kontak Resmi
                </h3>

                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed mb-1">
                  Telp:{" "}
                  <span className="font-bold text-stone-900">{phone}</span>
                </p>

                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                  Email:{" "}
                  <span className="font-bold text-stone-900">{email}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-stone-200 text-xs text-emerald-800 font-bold">
                Sekretariat Pengurus
              </div>
            </div>

            {/* Card 4: Dokumen yang Dibawa */}
            <div className="bg-emerald-950 text-white p-7 rounded-3xl border border-emerald-800 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-emerald-300 flex items-center justify-center mb-4">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>

                <h3 className="font-bold text-white text-base mb-2">
                  Bawa Saat ke Kantor:
                </h3>

                <ul className="text-emerald-200/90 text-xs sm:text-sm space-y-1 list-disc list-inside">
                  <li>KTP Asli & Fotokopi 1 Lembar</li>
                  <li>Bukti Nomor Akun Pendaftaran</li>
                  <li>Simpanan Pokok Rp1.000.000</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-emerald-800 text-xs text-emerald-400 font-bold">
                Proses Verifikasi ± 15 Menit
              </div>
            </div>
          </div>

          {/* Right: Helpdesk */}
          <div className="lg:col-span-5 bg-stone-950 p-8 sm:p-10 rounded-3xl border border-stone-800 text-white flex flex-col justify-between shadow-2xl">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-800 text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-6">
                <span>Sekretariat & Petugas</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black mb-4 tracking-tight">
                Konsultasi & Layanan Anggota
              </h3>

              <p className="text-stone-300 text-sm leading-relaxed mb-6">
                Tim administrasi dan sekretaris koperasi siap menyambut
                kehadiran Anda untuk penandatanganan buku keanggotaan dan
                penerbitan kwitansi sah.
              </p>

              <div className="p-4 rounded-2xl bg-stone-900 border border-stone-800 space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div className="text-xs text-stone-200">
                    Pemeriksaan NIK & Kesesuaian Biodata
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div className="text-xs text-stone-200">
                    Penerimaan Simpanan Pokok & Terbit Tanda Terima
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-950 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <div className="text-xs text-stone-200">
                    Aktivasi Akun & Akses Portal Anggota
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-800">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  whatsappMessage,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md active:scale-[0.98]"
              >
                <span>💬 WhatsApp Sekretariat Koperasi</span>
              </a>
            </div>
          </div>
        </div>

        {/* ─── PETA LOKASI LEAFLET INTERAKTIF (KONSISTENSI BENTO CARD) ─── */}
        <div className="mt-8">
          <ScrollReveal animation="fade-up" delay={250}>
            <div className="bg-[#FAFAF8] p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F7F1] border border-[#09A46E]/20 text-[10px] font-extrabold uppercase tracking-wider text-[#09A46E] mb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#09A46E]" />
                    <span>Titik Lokasi & Navigasi</span>
                  </div>
                  <h3 className="font-black text-stone-900 text-xl sm:text-2xl tracking-tight">
                    {contactData?.mapTitle || "Peta Lokasi Kantor Sekretariat Koperasi"}
                  </h3>
                  <p className="text-stone-500 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                    {contactData?.mapAddress || address}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${contactData?.latitude || -6.4633},${contactData?.longitude || 108.4527}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold transition-all shadow-xs active:scale-95"
                  >
                    <span>Buka Rute di Google Maps ↗</span>
                  </a>
                </div>
              </div>

              {/* Leaflet Map Canvas */}
              <LeafletMap
                latitude={contactData?.latitude || -6.4633}
                longitude={contactData?.longitude || 108.4527}
                zoom={contactData?.zoom || 16}
                title={contactData?.mapTitle || "Kantor Koperasi Peduli Buruh Migran"}
                address={contactData?.mapAddress || address}
                operatingHours={operatingHours}
                height="400px"
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}