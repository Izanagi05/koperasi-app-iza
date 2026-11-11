import React, { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { getRoleBadgeLabel } from '../../services/rbac'
import { COOPERATIVE_INFO } from '../../constants/rules'
import {
  IconDashboard,
  IconMembers,
  IconSavings,
  IconLoans,
  IconCash,
  IconReports,
  IconAudit,
  IconArrowRight,
  IconShield,
} from '../../components/ui/Icons'
import { Boxes, Globe, LogOut, Settings } from 'lucide-react'
import { ProfileSettingsModal } from '../../components/profile/ProfileSettingsModal'
import {
  AdminDashboardSkeleton,
  MemberManagementSkeleton,
  SavingsManagementSkeleton,
  LoanManagementSkeleton,
  CashManagementSkeleton,
  InventoryManagementSkeleton,
  OfficerManagementSkeleton,
  FinancialReportsSkeleton,
  AuditTrailSkeleton,
  CmsManagementSkeleton,
} from '../../components/ui/Skeleton'

export type AdminModule =
  | 'dashboard'
  | 'members'
  | 'savings'
  | 'loans'
  | 'cash'
  | 'inventory'
  | 'cms'
  | 'officers'
  | 'reports'
  | 'audit'

interface AdminLayoutProps {
  currentModule: AdminModule
  onSelectModule: (module: AdminModule) => void
  onExitToPublic: () => void
  children: React.ReactNode
}

interface MenuItem {
  id: AdminModule
  label: string
  category: 'main' | 'operations' | 'reports'
  icon: React.ReactNode
  roles: string[]
  badgeCount?: number
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentModule,
  onSelectModule,
  onExitToPublic,
  children,
}) => {
  const { currentUser, members, loans, logoutUser } = useApp()
  const roleBadge = getRoleBadgeLabel(currentUser.role)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isModuleTransitioning, setIsModuleTransitioning] = useState(false)

  // Trigger smooth, silky skeleton load on module change
  useEffect(() => {
    setIsModuleTransitioning(true)
    const timer = setTimeout(() => {
      setIsModuleTransitioning(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [currentModule])

  // Antrean badge counts
  const pendingMembersCount = members.filter(
    (m) => m.status === 'PENDING_VERIFICATION' || m.status === 'PAYMENT_PENDING'
  ).length
  const pendingLoansCount = loans.filter(
    (l) => l.status === 'SUBMITTED' || l.status === 'UNDER_REVIEW'
  ).length

  // Menu items grouped for sidebar
  const menuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard Eksekutif',
      category: 'main',
      icon: <IconDashboard size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
    },
    {
      id: 'members',
      label: 'Manajemen Anggota',
      category: 'operations',
      icon: <IconMembers size={18} />,
      roles: ['ketua', 'sekretaris', 'bendahara', 'pengawas'],
      badgeCount: pendingMembersCount > 0 ? pendingMembersCount : undefined,
    },
    {
      id: 'savings',
      label: 'Simpanan Pokok & Wajib',
      category: 'operations',
      icon: <IconSavings size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
    },
    {
      id: 'loans',
      label: 'Pinjaman & Angsuran',
      category: 'operations',
      icon: <IconLoans size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
      badgeCount: pendingLoansCount > 0 ? pendingLoansCount : undefined,
    },
    {
      id: 'cash',
      label: 'Buku Kas & Jurnal',
      category: 'operations',
      icon: <IconCash size={18} />,
      roles: ['ketua', 'bendahara', 'pengawas'],
    },
    {
      id: 'inventory',
      label: 'Inventaris Koperasi',
      category: 'operations',
      icon: <Boxes size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
    },
    {
      id: 'cms',
      label: 'Manajemen CMS Web',
      category: 'operations',
      icon: <Globe size={18} />,
      roles: ['ketua', 'sekretaris'],
    },
    {
      id: 'officers',
      label: 'Manajemen Pengurus',
      category: 'operations',
      icon: <IconShield size={18} />,
      roles: ['ketua'], // Khusus Ketua / Superadmin
    },
    {
      id: 'reports',
      label: 'Laporan Keuangan RAT',
      category: 'reports',
      icon: <IconReports size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
    },
    {
      id: 'audit',
      label: 'Audit Trail Transparansi',
      category: 'reports',
      icon: <IconAudit size={18} />,
      roles: ['ketua', 'bendahara', 'sekretaris', 'pengawas'],
    },
  ]

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(currentUser.role)
  )

  // Auto fallback to 'dashboard' if currentModule is not accessible by current role
  useEffect(() => {
    if (visibleMenuItems.length > 0 && !visibleMenuItems.some((item) => item.id === currentModule)) {
      onSelectModule('dashboard')
    }
  }, [currentModule, currentUser.role])

  // Get current module title
  const currentTitle =
    menuItems.find((m) => m.id === currentModule)?.label || 'Dashboard Eksekutif'

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211C] flex font-sans antialiased">
      {/* ─── Backdrop overlay on mobile ─── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-950/60 backdrop-blur-xs lg:hidden transition-opacity duration-300 print:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ─── 1. Modern Executive Sidebar (Desktop & Mobile Slide-in) ─── */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#091510] text-stone-300 flex flex-col border-r border-[#152e23] transition-transform duration-300 ease-in-out lg:translate-x-0 print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand & Cooperative Logo */}
        <div className="p-6 border-b border-[#152e23] flex items-center justify-between">
          <button
            onClick={() => {
              onSelectModule('dashboard')
              setSidebarOpen(false)
            }}
            className="flex items-center gap-3 text-left focus:outline-none cursor-pointer group"
          >
            <img
              src="/assets/logo.png"
              alt="Logo Koperasi"
              className="w-10 h-10 object-contain rounded-xl bg-white p-1 border border-emerald-900 shadow-md group-hover:scale-105 transition-transform shrink-0"
            />
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white group-hover:text-emerald-400 transition-colors leading-tight">
                Koperasi Buruh Migran
              </div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-emerald-400 font-semibold mt-0.5">
                Panel Pengurus Indramayu
              </div>
            </div>
          </button>

          {/* Close button on mobile */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
            aria-label="Tutup sidebar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Officer Cardlet & Profile Settings Trigger */}
        <div className="p-3.5 mx-4 my-3 rounded-2xl bg-[#0f241c] border border-[#1b3d30]">
          <div className="flex items-center gap-3">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-10 h-10 rounded-xl object-cover border border-emerald-500/40 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-stone-950 font-bold flex items-center justify-center shrink-0">
                {currentUser.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="font-bold text-xs text-white truncate">
                {currentUser.name}
              </div>
              <div className="inline-flex items-center gap-1.5 mt-0.5 px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-700/50 text-[10px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="truncate">{roleBadge.label}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full mt-2.5 px-3 py-1.5 rounded-xl bg-emerald-900/30 hover:bg-emerald-800/50 border border-emerald-600/30 hover:border-emerald-500/50 text-[11px] font-semibold text-emerald-200 flex items-center justify-between transition-all group cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Settings size={13} className="text-emerald-400 group-hover:rotate-45 transition-transform" />
              <span>Pengaturan Profil</span>
            </span>
            <span className="text-[10px] text-emerald-400/80 font-mono">Ubah &rarr;</span>
          </button>
        </div>

        {/* Navigation Modules List */}
        <nav className="flex-1 px-4 py-2 space-y-5 overflow-y-auto scrollbar-none">
          {/* Main Group */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 px-3 mb-2 font-semibold">
              Ikhtisar Eksekutif
            </div>
            <div className="space-y-1">
              {visibleMenuItems
                .filter((item) => item.category === 'main')
                .map((item) => {
                  const isActive = currentModule === item.id
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-item-${item.id}`}
                      onClick={() => {
                        onSelectModule(item.id)
                        window.location.hash = `#/admin/${item.id}`
                        setSidebarOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                          : 'text-stone-300 hover:text-white hover:bg-[#12281f]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-white' : 'text-stone-400'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  )
                })}
            </div>
          </div>

          {/* Operations Group */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 px-3 mb-2 font-semibold">
              Operasional Simpan Pinjam
            </div>
            <div className="space-y-1">
              {visibleMenuItems
                .filter((item) => item.category === 'operations')
                .map((item) => {
                  const isActive = currentModule === item.id
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-item-${item.id}`}
                      onClick={() => {
                        onSelectModule(item.id)
                        window.location.hash = `#/admin/${item.id}`
                        setSidebarOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                          : 'text-stone-300 hover:text-white hover:bg-[#12281f]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-white' : 'text-stone-400'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badgeCount ? (
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-white text-stone-900'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {item.badgeCount}
                        </span>
                      ) : isActive ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      ) : null}
                    </button>
                  )
                })}
            </div>
          </div>

          {/* Accountability & Reporting Group */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 px-3 mb-2 font-semibold">
              Transparansi & Pengawasan
            </div>
            <div className="space-y-1">
              {visibleMenuItems
                .filter((item) => item.category === 'reports')
                .map((item) => {
                  const isActive = currentModule === item.id
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-item-${item.id}`}
                      onClick={() => {
                        onSelectModule(item.id)
                        window.location.hash = `#/admin/${item.id}`
                        setSidebarOpen(false)
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                          : 'text-stone-300 hover:text-white hover:bg-[#12281f]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-white' : 'text-stone-400'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  )
                })}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-4 border-t border-[#152e23] space-y-2">
          <button
            id="admin-btn-logout"
            onClick={async () => {
              setSidebarOpen(false)
              await logoutUser()
              onExitToPublic()
            }}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-red-300 hover:text-white bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 hover:border-red-600 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.99]"
            title="Keluar dari sesi pengurus"
          >
            <LogOut size={14} className="text-red-400" />
            <span>Keluar (Logout)</span>
          </button>

          <div className="text-[10px] text-stone-400 text-center pt-1 font-mono">
            {COOPERATIVE_INFO.SHORT_NAME} Core v1.2 • Online
          </div>
        </div>
      </aside>

      {/* ─── 2. Main Executive View Area (Offset by sidebar width on desktop) ─── */}
      <div className="flex-1 flex flex-col min-h-screen lg:ml-72 transition-all duration-300 print:ml-0 print:min-h-0 print:w-full print:bg-white">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between shadow-2xs print:hidden">
          <div className="flex items-center gap-3">
            {/* Mobile Sidebar Hamburger Toggle */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              aria-label="Buka menu navigasi sidebar"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Breadcrumb & Active Module Header */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-stone-400">
                <span>Pengurus Koperasi</span>
                <span>/</span>
                <span className="text-emerald-800 font-semibold">{currentTitle}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight leading-tight">
                {currentTitle}
              </h2>
            </div>
          </div>

          {/* Right Header: Tanggal & Aksi Pengurus */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-stone-600 bg-stone-100/90 px-3.5 py-1.5 rounded-full border border-stone-200/80 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>

            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-300 transition-colors cursor-pointer flex items-center gap-1.5"
              title="Pengaturan Profil & Sandi"
            >
              <span>{currentUser.name}</span>
            </button>

            <button
              id="admin-top-btn-logout"
              onClick={async () => {
                await logoutUser()
                onExitToPublic()
              }}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-red-700 hover:text-white bg-red-50 hover:bg-red-700 border border-red-200 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              title="Keluar dari sesi"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* ─── Main Content Canvas ─── */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1 w-full max-w-7xl mx-auto print:p-0 print:m-0 print:max-w-none print:w-full">
          {/* Banner Hak Akses Pengawas */}
          {currentUser.role === 'pengawas' && !isModuleTransitioning && (
            <div className="mb-6 p-4 rounded-2xl bg-slate-900 text-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border border-slate-700 shadow-sm print:hidden">
              <div className="flex items-start sm:items-center gap-2.5">
                <IconAudit size={18} className="text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong className="text-emerald-400">Mode Badan Pengawas (Read-Only Audit):</strong> Anda memiliki hak akses penuh untuk meninjau data kas, saldo, portofolio pinjaman, dan log audit. Hak eksekusi mutasi kas dinonaktifkan sesuai PRD untuk menjamin objektivitas pengawasan independen.
                </span>
              </div>
              <span className="font-mono bg-slate-800 px-2.5 py-1 rounded-full text-slate-300 text-[11px] self-start sm:self-center shrink-0 border border-slate-700">
                AUDIT_ACTIVE
              </span>
            </div>
          )}

          {isModuleTransitioning ? (
            <div className="animate-in fade-in duration-150">
              {currentModule === 'dashboard' && <AdminDashboardSkeleton />}
              {currentModule === 'members' && <MemberManagementSkeleton />}
              {currentModule === 'savings' && <SavingsManagementSkeleton />}
              {currentModule === 'loans' && <LoanManagementSkeleton />}
              {currentModule === 'cash' && <CashManagementSkeleton />}
              {currentModule === 'inventory' && <InventoryManagementSkeleton />}
              {currentModule === 'officers' && <OfficerManagementSkeleton />}
              {currentModule === 'reports' && <FinancialReportsSkeleton />}
              {currentModule === 'audit' && <AuditTrailSkeleton />}
              {currentModule === 'cms' && <CmsManagementSkeleton />}
            </div>
          ) : (
            <div className="animate-in fade-in duration-200">
              {children}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-stone-200/80 py-6 text-center text-xs text-stone-500 mt-auto print:hidden">
          <div className="max-w-7xl mx-auto px-4 space-y-1">
            <p className="font-semibold text-stone-700">
              © {new Date().getFullYear()} {COOPERATIVE_INFO.NAME} — Panel Eksekutif & Operasional Pengurus
            </p>
            <p className="text-stone-400">
              Sistem tata kelola keuangan berpedoman pada UU Koperasi No. 25/1992 dan AD/ART {COOPERATIVE_INFO.SHORT_NAME}.
            </p>
          </div>
        </footer>
      </div>

      {/* Modal Pengaturan Akun & Profil Pengurus */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  )
}

export default AdminLayout
