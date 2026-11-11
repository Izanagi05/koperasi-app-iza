import { useAppSelector } from "@/store/hooks";
import { COOPERATIVE_INFO } from "@/config/constants/rules";

type Page = "home" | "login" | "register";

interface FooterProps {
  onNavigate: (page: Page) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const cmsContent = useAppSelector(
    (state) => state.cms.kontenPublik,
  );

  const logoUrl = cmsContent?.logoUrl || "/assets/logo.png";
  const siteTitle = cmsContent?.siteTitle || COOPERATIVE_INFO.NAME;

  const contactData = cmsContent?.contact;

  const address = contactData?.address || COOPERATIVE_INFO.ADDRESS;
  const phone = contactData?.phone || COOPERATIVE_INFO.PHONE;
  const email = contactData?.email || COOPERATIVE_INFO.EMAIL;

  return (
    <footer className="bg-white text-stone-900 border-t border-stone-200 py-16 px-6">
      <div className="max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-stone-200">
          {/* Brand Col */}
          <div className="lg:col-span-2">
            <div className="mb-4">
              <img
                src={logoUrl}
                alt={siteTitle}
                className="h-11 sm:h-12 w-auto max-w-[240px] object-contain"
              />
            </div>

            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed max-w-sm mb-4">
              {COOPERATIVE_INFO.NAME}. Berdiri berdasarkan{" "}
              {COOPERATIVE_INFO.LEGAL_NUMBER} di{" "}
              {COOPERATIVE_INFO.VILLAGE_LOCATION}.
            </p>

            <p className="text-xs text-stone-500 leading-relaxed mb-6">
              <strong>Alamat:</strong> {address}
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>Akta Pendirian No. 29/2023 Terverifikasi</span>
            </div>
          </div>

          {/* Col 2: Navigasi */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-900 mb-4">
              Navigasi Halaman
            </h4>

            <ul className="space-y-2.5 text-xs sm:text-sm">
              {[
                { label: "Beranda", href: "#hero" },
                { label: "Profil Koperasi", href: "#tentang" },
                { label: "Layanan Finansial", href: "#layanan" },
                { label: "Simulasi Pinjaman", href: "#simulasi" },
                { label: "Alur Pendaftaran", href: "#keanggotaan" },
                { label: "Kantor & Jam Buka", href: "#kontak" },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();

                      document
                        .querySelector(item.href)
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="text-stone-500 hover:text-emerald-800 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Produk & Ketentuan */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-900 mb-4">
              Ketentuan Pokok
            </h4>

            <ul className="space-y-2.5 text-xs text-stone-500">
              <li>• Simpanan Pokok: Rp1.000.000 (1x)</li>
              <li>• Simpanan Wajib: Rp5.000 / bln</li>
              <li>• Pinjaman: Evaluasi per 3 bulan</li>
              <li>• Biaya Admin: Rp30.000 / periode</li>
              <li className="text-emerald-800 font-bold">
                • Nihil Denda Harian
              </li>
            </ul>
          </div>

          {/* Col 4: Akun & Kontak */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-900 mb-4">
              Akses Akun
            </h4>

            <ul className="space-y-2.5 text-xs sm:text-sm mb-6">
              <li>
                <button
                  onClick={() => onNavigate("login")}
                  className="text-stone-500 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  Masuk ke Portal
                </button>
              </li>

              <li>
                <button
                  onClick={() => onNavigate("register")}
                  className="text-stone-500 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  Daftar Calon Anggota
                </button>
              </li>
            </ul>

            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-900 mb-2">
              Sekretariat
            </h4>

            <p className="text-xs text-stone-500 leading-relaxed">
              {phone}
              <br />
              {email}
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row gap-4 items-center justify-between text-xs text-stone-400">
          <p>
            © {new Date().getFullYear()} {COOPERATIVE_INFO.NAME}. Seluruh
            hak cipta dilindungi.
          </p>

          <div className="flex gap-6">
            <span className="hover:text-stone-600 transition-colors cursor-pointer">
              Kebijakan Privasi
            </span>

            <span className="hover:text-stone-600 transition-colors cursor-pointer">
              Syarat & Ketentuan Koperasi
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}