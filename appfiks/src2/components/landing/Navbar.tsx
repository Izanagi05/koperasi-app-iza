import React, { useState, useEffect } from 'react'

type Page = 'home' | 'login' | 'register'

interface NavbarProps {
  onNavigate: (page: Page) => void
  activePage?: Page
}

const navLinks = [
  { label: 'Beranda', href: '#hero' },
  { label: 'Tentang', href: '#tentang' },
  { label: 'Layanan', href: '#layanan' },
  { label: 'Simulasi Pinjaman', href: '#simulasi' },
  { label: 'Alur Pendaftaran', href: '#keanggotaan' },
  { label: 'Lokasi & Kontak', href: '#kontak' },
]

export default function Navbar({ onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<string>('#hero')

  // Scroll spy to detect active section in viewport
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)

      const sectionIds = ['#hero', '#tentang', '#layanan', '#simulasi', '#keanggotaan', '#kontak']
      const scrollPosition = window.scrollY + 140

      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const id = sectionIds[i]
        const el = document.querySelector(id)
        if (el) {
          const top = (el as HTMLElement).offsetTop
          if (scrollPosition >= top) {
            setActiveSection(id)
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setMobileOpen(false)
    setActiveSection(href)

    if (href === '#' || href === '#hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const targetEl = document.querySelector(href)
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-4 sm:px-6 pointer-events-none transition-all duration-300">
      <div className="max-w-[1280px] mx-auto pointer-events-auto">
        
        {/* Floating Capsule Dock matching page width */}
        <nav
          className={`rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-all duration-300 border ${
            scrolled
              ? 'bg-white/95 backdrop-blur-xl border-stone-300/80 shadow-md'
              : 'bg-white/85 backdrop-blur-lg border-stone-200/90 shadow-sm'
          }`}
        >
          {/* Left: Brand Logo */}
          <button
            onClick={() => {
              onNavigate('home')
              setActiveSection('#hero')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            className="flex items-center gap-2.5 focus:outline-none cursor-pointer group text-left shrink-0"
            aria-label="Kembali ke Beranda"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-800 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" fill="white">
                <path d="M17 8C8 10 5.9 16.17 3.82 19.28C6.17 20.41 8.89 21 12 21C17.5 21 22 17.5 22 12C22 8.5 20 5.5 17 4C17.5 5.5 17.5 7 17 8Z" />
                <path d="M7 4C7 9 9 12 11.5 14.5C14 17 16 18 17 18C14 19 11 19 8 17C5.5 15 4 12 4 9C4 6.5 5 4.5 7 4Z" fillOpacity="0.6" />
              </svg>
            </div>

            <span className="font-black text-base sm:text-lg tracking-tight text-stone-950 group-hover:text-emerald-800 transition-colors font-sans">
              berkahbersama<span className="text-emerald-700">.</span>
            </span>
          </button>

          {/* Center: Desktop Nav Links with Hover & Active Animations */}
          <div className="hidden lg:flex items-center gap-7 xl:gap-8">
            {navLinks.map((item) => {
              const isActive = activeSection === item.href
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className={`group relative py-1 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'text-emerald-800 font-bold'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  <span>{item.label}</span>

                  {/* Animated Underline: Expand on Hover & Stay Solid when Active */}
                  <span
                    className={`absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-full bg-emerald-700'
                        : 'w-0 bg-emerald-600/70 group-hover:w-full'
                    }`}
                  />
                </a>
              )
            })}
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('login')}
              className="hidden lg:inline-flex text-xs font-bold text-stone-700 hover:text-stone-950 px-3.5 py-2 rounded-full hover:bg-stone-100 transition-all cursor-pointer"
            >
              Masuk
            </button>

            {/* Desktop-only Daftar Anggota button (on mobile it is consolidated inside hamburger) */}
            <button
              onClick={() => onNavigate('register')}
              className="hidden lg:inline-flex group text-xs font-extrabold px-4 sm:px-5 py-2 rounded-full text-white bg-stone-950 hover:bg-emerald-700 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer items-center gap-2"
            >
              <span>Daftar Jadi Anggota</span>
              <div className="w-5 h-5 rounded-full bg-stone-800 group-hover:bg-emerald-800 flex items-center justify-center text-emerald-300 transition-colors">
                <span className="text-[10px] font-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">↗</span>
              </div>
            </button>

            {/* Mobile Menu Hamburger */}
            <button
              className="lg:hidden p-2 rounded-full hover:bg-stone-100 transition-colors cursor-pointer text-stone-700 ml-1"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M12 17.25h8.25" />
                </svg>
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown Island */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 p-5 rounded-3xl bg-white/98 backdrop-blur-xl border border-stone-200/90 shadow-2xl animate-fade-in">
            <div className="flex flex-col gap-1 mb-4">
              {navLinks.map((item) => {
                const isActive = activeSection === item.href
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => handleLinkClick(e, item.href)}
                    className={`text-xs font-bold py-2.5 px-3 rounded-xl transition-all ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-stone-800 hover:text-emerald-800 hover:bg-stone-50'
                    }`}
                  >
                    {item.label}
                  </a>
                )
              })}
            </div>

            <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2">
              <button
                onClick={() => {
                  onNavigate('login')
                  setMobileOpen(false)
                }}
                className="flex-1 py-2.5 rounded-full text-xs font-bold border border-stone-300 text-stone-800 hover:bg-stone-50 text-center cursor-pointer transition-colors"
              >
                Masuk
              </button>
              <button
                onClick={() => {
                  onNavigate('register')
                  setMobileOpen(false)
                }}
                className="flex-1 py-2.5 rounded-full text-xs font-extrabold bg-stone-950 hover:bg-emerald-700 text-white text-center shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-2"
              >
                <span>Daftar Jadi Anggota</span>
                <span className="text-emerald-300 text-xs font-bold">↗</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </header>
  )
}
