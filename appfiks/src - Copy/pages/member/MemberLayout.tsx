import React, { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { COOPERATIVE_INFO } from '../../constants/rules'
import {
  IconHome,
  IconSavings,
  IconLoans,
  IconTransactions,
} from '../../components/ui/Icons'
import { LogOut, Settings } from 'lucide-react'
import { ProfileSettingsModal } from '../../components/profile/ProfileSettingsModal'
import {
  MemberDashboardSkeleton,
  MemberSavingsSkeleton,
  MemberLoanSkeleton,
} from '../../components/ui/Skeleton'

export type MemberTab = 'dashboard' | 'savings' | 'loans' | 'transactions'

interface MemberLayoutProps {
  currentTab: MemberTab
  onSelectTab: (tab: MemberTab) => void
  onExitToPublic: () => void
  children: React.ReactNode
}

export const MemberLayout: React.FC<MemberLayoutProps> = ({
  currentTab,
  onSelectTab,
  onExitToPublic,
  children,
}) => {
  const { currentUser, members, logoutUser } = useApp()
  const memberProfile = members.find(
    (m) =>
      (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
      (currentUser.memberId && String(m.id) === String(currentUser.memberId)) ||
      (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
  )
  const isCalon =
    currentUser.role === 'calon_anggota' ||
    memberProfile?.status === 'PENDING_VERIFICATION' ||
    memberProfile?.status === 'PAYMENT_PENDING'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isTabTransitioning, setIsTabTransitioning] = useState(false)

  // Trigger smooth skeleton load on tab change
  useEffect(() => {
    setIsTabTransitioning(true)
    const timer = setTimeout(() => {
      setIsTabTransitioning(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [currentTab])

  const navItems: {
    id: MemberTab
    label: string
    icon: React.ReactNode
    disabledForCalon?: boolean
  }[] = [
    { id: 'dashboard', label: 'Beranda', icon: <IconHome size={15} /> },
    { id: 'savings', label: 'Simpanan', icon: <IconSavings size={15} />, disabledForCalon: true },
    { id: 'loans', label: 'Pinjaman', icon: <IconLoans size={15} />, disabledForCalon: true },
    { id: 'transactions', label: 'Riwayat Transaksi', icon: <IconTransactions size={15} />, disabledForCalon: true },
  ]

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211C] flex flex-col font-sans">
      {/* ─── Floating Capsule Navbar (Matching Landing Page Navbar) ─── */}
      <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-4 sm:px-6 pointer-events-none transition-all duration-300">
        <div className="max-w-[1280px] mx-auto pointer-events-auto">
          <nav className="rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-all duration-300 border bg-white/95 backdrop-blur-xl border-stone-300/80 shadow-md">
            
            {/* Left: Brand Logo + Member Portal Pill */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  onSelectTab('dashboard')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="flex items-center gap-2.5 focus:outline-none cursor-pointer group text-left shrink-0"
                aria-label="Kembali ke Beranda Anggota"
              >
                <img
                  src="/assets/logo.png"
                  alt="Logo Koperasi"
                  className="w-8 h-8 object-contain rounded-full bg-white p-0.5 border border-stone-200 shadow-2xs group-hover:scale-105 transition-transform shrink-0"
                />
                <div className="flex flex-col">
                  <span className="font-extrabold text-xs sm:text-sm tracking-tight text-stone-950 group-hover:text-emerald-800 transition-colors font-sans leading-tight">
                    Koperasi Buruh Migran
                  </span>
                  <span className="text-[9px] text-emerald-800 font-bold uppercase tracking-wider">
                    Indramayu
                  </span>
                </div>
              </button>

              {/* Portal Badge */}
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                <span>{isCalon ? 'Calon Anggota' : 'Portal Anggota'}</span>
              </div>
            </div>

            {/* Center: Desktop Navigation Tabs with Animated Underline */}
            <div className="hidden lg:flex items-center gap-6 xl:gap-8">
              {navItems.map((item) => {
                const isActive = currentTab === item.id
                const isDisabled = isCalon && item.disabledForCalon

                return (
                  <button
                    key={item.id}
                    onClick={() => !isDisabled && onSelectTab(item.id)}
                    disabled={isDisabled}
                    className={`group relative py-1 text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed ${
                      isActive
                        ? 'text-emerald-800 font-bold'
                        : 'text-stone-600 hover:text-stone-950'
                    }`}
                  >
                    <span className={isActive ? 'text-emerald-800' : 'text-stone-400 group-hover:text-stone-700'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>

                    {isDisabled && (
                      <span className="text-[9px] font-mono bg-stone-200 text-stone-600 px-1 py-0.2 rounded font-normal">
                        Kunci
                      </span>
                    )}

                    {/* Animated Underline */}
                    <span
                      className={`absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-full bg-emerald-700'
                          : 'w-0 bg-emerald-600/70 group-hover:w-full'
                      }`}
                    />
                  </button>
                )
              })}
            </div>

            {/* Right: User Profile Chip & Action Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Member Profile Button (Opens Profile & Password Settings) */}
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center gap-2 sm:gap-2.5 py-1 px-2 sm:px-3 rounded-full bg-stone-100/90 hover:bg-emerald-50/80 border border-stone-200/80 hover:border-emerald-300 transition-all cursor-pointer group shadow-2xs text-left"
                title="Buka Pengaturan Profil & Kata Sandi"
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover border border-white shadow-xs group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-emerald-800 group-hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center transition-colors">
                    {currentUser.name.charAt(0)}
                  </div>
                )}
                <div className="text-left leading-tight pr-1 hidden sm:block">
                  <span className="text-xs font-bold text-stone-900 group-hover:text-emerald-900 block truncate max-w-[120px]">
                    {currentUser.name.split(' ')[0]}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-800 font-medium block">
                    {isCalon
                      ? 'Calon Anggota'
                      : memberProfile?.memberNumber || 'Anggota'}
                  </span>
                </div>
                <Settings size={13} className="text-stone-400 group-hover:text-emerald-700 group-hover:rotate-45 transition-all hidden md:block" />
              </button>

              {/* Logout Button */}
              <button
                id="member-btn-logout"
                onClick={async () => {
                  await logoutUser()
                  onExitToPublic()
                }}
                className="hidden sm:inline-flex group text-xs font-bold px-3.5 py-2 rounded-full text-red-700 hover:text-white bg-red-50 hover:bg-red-700 border border-red-200 hover:border-red-700 transition-all active:scale-95 cursor-pointer items-center gap-1.5"
                title="Keluar dari Portal Anggota"
              >
                <LogOut size={13} className="text-red-500 group-hover:text-white transition-colors" />
                <span>Keluar (Logout)</span>
              </button>

              {/* Mobile Menu Toggle Button */}
              <button
                className="lg:hidden p-2 rounded-full hover:bg-stone-100 transition-colors cursor-pointer text-stone-700"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Buka menu navigasi"
              >
                {mobileMenuOpen ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
            </div>
          </nav>

          {/* ─── Mobile Dropdown Overlay ─── */}
          {mobileMenuOpen && (
            <div className="lg:hidden mt-2 p-4 rounded-3xl bg-white/95 backdrop-blur-xl border border-stone-300/90 shadow-xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 pointer-events-auto">
              {/* Member Profile Mobile Info */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F8F5] border border-stone-200">
                {currentUser.avatarUrl && (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-10 h-10 rounded-full object-cover border border-white shadow-xs"
                  />
                )}
                <div>
                  <div className="text-sm font-bold text-stone-900 leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-xs font-mono text-emerald-800 font-semibold mt-0.5">
                    {isCalon
                      ? 'Status: Calon Anggota (Tahap Verifikasi)'
                      : memberProfile?.memberNumber || 'No. Anggota: -'}
                  </div>
                </div>
              </div>

              {/* Mobile Tab Links */}
              <div className="space-y-1">
                {navItems.map((item) => {
                  const isActive = currentTab === item.id
                  const isDisabled = isCalon && item.disabledForCalon
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (!isDisabled) {
                          onSelectTab(item.id)
                          setMobileMenuOpen(false)
                        }
                      }}
                      disabled={isDisabled}
                      className={`w-full text-left py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={isActive ? 'text-emerald-800' : 'text-stone-400'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      {isDisabled && (
                        <span className="text-[10px] font-mono bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded">
                          Terkunci
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Mobile Profile & Logout Links */}
              <div className="pt-2 border-t border-stone-200 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setIsProfileModalOpen(true)
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings size={14} className="text-emerald-700" />
                  <span>Pengaturan Profil & Sandi</span>
                </button>

                <button
                  id="member-mobile-btn-logout"
                  onClick={async () => {
                    setMobileMenuOpen(false)
                    await logoutUser()
                    onExitToPublic()
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-red-700 hover:text-white bg-red-50 hover:bg-red-700 border border-red-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Keluar (Logout)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ─── Main Content (Offset below floating dock) ─── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-12 flex-1 w-full">
        {isTabTransitioning ? (
          <div className="animate-in fade-in duration-150">
            {currentTab === 'dashboard' && <MemberDashboardSkeleton />}
            {currentTab === 'savings' && <MemberSavingsSkeleton />}
            {currentTab === 'loans' && <MemberLoanSkeleton />}
            {currentTab === 'transactions' && <MemberDashboardSkeleton />}
          </div>
        ) : (
          <div className="animate-in fade-in duration-200">
            {children}
          </div>
        )}
      </main>

      {/* ─── Footer ─── */}
      <footer className="bg-white border-t border-[#DCE3DE] py-6 text-center text-xs text-[#7A857F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p>© {new Date().getFullYear()} {COOPERATIVE_INFO.NAME}. Hak cipta dilindungi.</p>
          <p className="mt-1 text-[11px] text-[#7A857F]/80">
            Sistem Informasi Koperasi Simpan Pinjam Berbasis Prinsip Gotong Royong & UU No. 25/1992.
          </p>
        </div>
      </footer>

      {/* Modal Pengaturan Akun & Profil Anggota */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  )
}

export default MemberLayout
