import React from 'react'
import { COOPERATIVE_INFO } from '../../config/constants/rules'

type Page = 'home' | 'login' | 'register'

interface FooterProps {
  onNavigate: (page: Page) => void
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-white text-stone-900 border-t border-stone-200 py-16 px-6">
      <div className="max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-stone-200">
          
          {/* Brand Col (2 cols on lg) */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-full bg-emerald-800 flex items-center justify-center text-white font-bold text-sm shadow-xs">
                K
              </div>
              <span className="font-black text-lg tracking-tight text-stone-950 font-sans">
                berkahbersama<span className="text-emerald-700">.</span>
              </span>
            </div>
            
            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed max-w-sm mb-6">
              {COOPERATIVE_INFO.TAGLINE}. Berbadan hukum resmi SK Kemenkumham RI {COOPERATIVE_INFO.LEGAL_NUMBER}.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>Badan Hukum Koperasi Terverifikasi</span>
            </div>
          </div>

          {/* Col 2: Navigasi */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-900 mb-4">
              Navigasi Halaman
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              {[
                { label: 'Beranda', href: '#hero' },
                { label: 'Profil Koperasi', href: '#tentang' },
                { label: 'Layanan Finansial', href: '#layanan' },
                { label: 'Simulasi Pinjaman', href: '#simulasi' },
                { label: 'Alur Pendaftaran', href: '#keanggotaan' },
                { label: 'Kantor & Jam Buka', href: '#kontak' },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault()
                      document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth' })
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
              <li className="text-emerald-800 font-bold">• Nihil Denda Harian</li>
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
                  onClick={() => onNavigate('login')}
                  className="text-stone-500 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  Masuk ke Portal
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('register')}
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
              {COOPERATIVE_INFO.PHONE}<br />
              {COOPERATIVE_INFO.EMAIL}
            </p>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row gap-4 items-center justify-between text-xs text-stone-400">
          <p>© {new Date().getFullYear()} {COOPERATIVE_INFO.NAME}. Seluruh hak cipta dilindungi.</p>
          <div className="flex gap-6">
            <span className="hover:text-stone-600 transition-colors cursor-pointer">Kebijakan Privasi</span>
            <span className="hover:text-stone-600 transition-colors cursor-pointer">Syarat & Ketentuan Koperasi</span>
          </div>
        </div>

      </div>
    </footer>
  )
}
