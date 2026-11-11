import React, { useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import { autentikasiActions } from '../../store/slices/autentikasiSlice'
import type { UserRole } from '../../types'
import { getRoleBadgeLabel } from '../../services/rbac'
import { IconShield } from './Icons'

interface RoleSwitcherBarProps {
  currentView: 'public' | 'member' | 'admin' | 'login' | 'register'
  onNavigateView: (view: 'public' | 'member' | 'admin' | 'login' | 'register') => void
}

export const RoleSwitcherBar: React.FC<RoleSwitcherBarProps> = ({
  currentView,
  onNavigateView,
}) => {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser)
  const switchRole = (r: UserRole) => dispatch(autentikasiActions.switchCurrentRole(r))
  const currentBadge = getRoleBadgeLabel(currentUser.role)
  const [isMinimized, setIsMinimized] = useState(true)

  const roles: { role: UserRole; shortLabel: string; portal: 'member' | 'admin' }[] = [
    { role: 'calon_anggota', shortLabel: 'Calon Anggota', portal: 'member' },
    { role: 'anggota', shortLabel: 'Anggota Aktif', portal: 'member' },
    { role: 'ketua', shortLabel: 'Ketua', portal: 'admin' },
    { role: 'bendahara', shortLabel: 'Bendahara', portal: 'admin' },
    { role: 'sekretaris', shortLabel: 'Sekretaris', portal: 'admin' },
    { role: 'pengawas', shortLabel: 'Pengawas', portal: 'admin' },
  ]

  const handleSelectRole = (r: UserRole, portal: 'member' | 'admin') => {
    switchRole(r)
    // Otomatis arahkan ke portal yang sesuai jika sedang di public/auth
    if (currentView === 'public' || currentView === 'login' || currentView === 'register') {
      onNavigateView(portal)
    } else if (portal === 'admin' && currentView === 'member') {
      onNavigateView('admin')
    } else if (portal === 'member' && currentView === 'admin') {
      onNavigateView('member')
    }
  }

  // Minimized Floating Pill View
  if (isMinimized) {
    return (
      <aside aria-label="Simulasi Peran" className="fixed bottom-4 right-4 z-50 animate-fade-in print:hidden">
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 bg-[#091510]/95 backdrop-blur-md text-stone-200 border border-stone-700/80 px-3 py-2 rounded-full shadow-2xl hover:border-emerald-600 transition-all text-xs cursor-pointer group"
          title="Klik untuk membuka toolbar simulasi peran RBAC"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-emerald-400">RBAC:</span>
          <span className="font-medium text-white">{currentBadge.label}</span>
          <span className="text-stone-400 text-[11px] group-hover:text-emerald-300 transition-colors">
            ▲ Ganti Peran
          </span>
        </button>
      </aside>
    )
  }

  // Expanded Floating Dock View (docked comfortably at the bottom, no top navbar overlap)
  return (
    <aside
      aria-label="Simulasi Peran dan Portal"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-4xl animate-fade-in print:hidden"
    >
      <div className="bg-[#091510]/95 backdrop-blur-md text-stone-200 border border-stone-800 rounded-2xl p-2.5 sm:px-4 sm:py-2.5 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 text-xs">
        {/* Left: Current Active Role Badge */}
        <div className="flex items-center justify-between md:justify-start gap-2">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-950/80 text-emerald-300 font-semibold px-2 py-0.5 rounded-lg border border-emerald-800 flex items-center gap-1 text-[11px]">
              <IconShield size={12} />
              Simulasi RBAC
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold border text-[11px] ${currentBadge.color}`}>
              {currentBadge.label}
            </span>
            <span className="hidden lg:inline text-stone-400 text-[11px]">
              ({currentUser.name.split(',')[0]})
            </span>
          </div>

          {/* Minimize button on mobile */}
          <button
            onClick={() => setIsMinimized(true)}
            className="md:hidden text-stone-400 hover:text-white px-2 py-0.5 rounded bg-stone-800/60 cursor-pointer text-[11px]"
            title="Sembunyikan toolbar"
          >
            ✕ Minimize
          </button>
        </div>

        {/* Center & Right: Role Switch Buttons + View Switcher */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center md:justify-end">
          {roles.map(({ role, shortLabel, portal }) => {
            const isActive = currentUser.role === role
            return (
              <button
                key={role}
                onClick={() => handleSelectRole(role, portal)}
                className={`px-2 py-1 rounded-lg transition-all text-[11px] font-medium cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white font-semibold shadow-xs ring-1 ring-emerald-400'
                    : 'bg-stone-900/80 text-stone-300 hover:bg-stone-800 hover:text-white border border-stone-800'
                }`}
                title={`Simulasi sebagai ${shortLabel}`}
              >
                {shortLabel}
              </button>
            )
          })}

          <div className="h-4 w-px bg-stone-700 mx-1 hidden sm:block" />

          {/* View Switchers */}
          <div className="flex items-center gap-1 bg-stone-900/90 p-0.5 rounded-lg border border-stone-800">
            <button
              onClick={() => onNavigateView('public')}
              className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                currentView === 'public'
                  ? 'bg-white text-stone-950 font-bold shadow-xs'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              Publik
            </button>
            <button
              onClick={() => onNavigateView('member')}
              className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                currentView === 'member'
                  ? 'bg-white text-stone-950 font-bold shadow-xs'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              Anggota
            </button>
            <button
              onClick={() => onNavigateView('admin')}
              className={`px-2 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                currentView === 'admin'
                  ? 'bg-white text-stone-950 font-bold shadow-xs'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>

          {/* Minimize button on desktop */}
          <button
            onClick={() => setIsMinimized(true)}
            className="hidden md:inline-flex items-center text-stone-400 hover:text-white ml-1 p-1 rounded-md hover:bg-stone-800 transition-colors cursor-pointer"
            title="Sembunyikan toolbar ke floating pill"
          >
            <span className="text-[11px]">▼</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
