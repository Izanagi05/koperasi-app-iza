import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  ShieldCheck,
  Save,
  Wallet,
  Users,
  Trash2,
  RefreshCw,
} from 'lucide-react'

export interface ActionLoadingState {
  title: string
  description?: string
  icon?:
    | 'save'
    | 'check'
    | 'cash'
    | 'shield'
    | 'user'
    | 'trash'
    | 'sync'
    | 'verify'
    | 'member'
    | 'money'
    | 'delete'
}

export interface ToastState {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

interface GlobalLoadingScreenProps {
  isLoading: boolean
  loadingState: ActionLoadingState | null
  onDismiss?: () => void
  toasts?: ToastState[]
  onRemoveToast?: (id: string) => void
}

export const GlobalLoadingScreen: React.FC<GlobalLoadingScreenProps> = ({
  isLoading,
  loadingState,
  onDismiss,
  toasts = [],
  onRemoveToast,
}) => {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    let interval: any
    if (isLoading) {
      setElapsed(0)
      interval = setInterval(() => {
        setElapsed((prev) => prev + 1)
      }, 1000)
    } else {
      setElapsed(0)
    }
    return () => clearInterval(interval)
  }, [isLoading])

  const renderIcon = () => {
    const iconType = loadingState?.icon || 'save'
    switch (iconType) {
      case 'check':
      case 'verify':
        return <CheckCircle2 className="w-7 h-7 text-[#09A46E] animate-pulse" />
      case 'cash':
      case 'money':
        return <Wallet className="w-7 h-7 text-[#09A46E] animate-pulse" />
      case 'shield':
        return <ShieldCheck className="w-7 h-7 text-[#09A46E] animate-pulse" />
      case 'user':
      case 'member':
        return <Users className="w-7 h-7 text-[#09A46E] animate-pulse" />
      case 'trash':
      case 'delete':
        return <Trash2 className="w-7 h-7 text-rose-600 animate-pulse" />
      case 'sync':
        return <RefreshCw className="w-7 h-7 text-[#09A46E] animate-spin" />
      case 'save':
      default:
        return <Save className="w-7 h-7 text-[#09A46E] animate-pulse" />
    }
  }

  return (
    <>
      {/* ─── Global Loading Screen Overlay ─── */}
      {isLoading && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-stone-950/40 backdrop-blur-sm transition-all duration-300 animate-in fade-in"
          role="dialog"
          aria-modal="true"
          data-lenis-prevent
        >
          <div
            className="relative mx-4 flex w-full max-w-sm flex-col items-center rounded-3xl border border-[#CCEFE1] bg-white/95 p-7 text-center shadow-[0_20px_60px_-15px_rgba(9,164,110,0.20)] backdrop-blur-xl animate-in zoom-in-95 duration-200 sm:p-8"
            data-lenis-prevent
          >
            {/* Animated Cooperative Dual Ring Emblem */}
            <div className="relative w-20 h-20 mb-5 flex items-center justify-center">
              {/* Outer rotating ring */}
              <div className="absolute inset-0 rounded-full border-[3px] border-[#CCEFE1] border-t-[#09A46E] border-r-[#31B285] animate-spin" />
              {/* Inner reverse ring */}
              <div
                className="absolute inset-1.5 rounded-full border-2 border-dashed border-[#1E9B71]/40 animate-spin"
                style={{ animationDirection: 'reverse', animationDuration: '6s' }}
              />
              {/* Center Icon badge */}
              <div className="w-12 h-12 rounded-2xl bg-[#EFFBF6] border border-[#CCEFE1] flex items-center justify-center shadow-xs">
                {renderIcon()}
              </div>
            </div>

            {/* Title & Description */}
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight leading-snug">
              {loadingState?.title || 'Menyimpan Perubahan...'}
            </h3>
            <p className="text-xs text-[#475569] mt-1.5 max-w-[280px] leading-relaxed">
              {loadingState?.description || 'Mohon tunggu sebentar, sistem sedang memproses dan menyinkronkan data koperasi.'}
            </p>

            {/* Indeterminate Animated Progress Bar */}
            <div className="w-full h-1.5 bg-[#EFFBF6] border border-[#CCEFE1]/60 rounded-full overflow-hidden mt-6 relative shadow-inner">
              <div className="h-full w-2/3 bg-gradient-to-r from-[#067A51] via-[#09A46E] to-[#31B285] rounded-full animate-progress-indeterminate shadow-xs" />
            </div>

            {/* Failsafe Button if process takes too long */}
            {elapsed >= 8 && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="mt-5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-[#067A51] hover:text-[#09A46E] bg-[#EFFBF6] hover:bg-[#CCEFE1] border border-[#CCEFE1] transition-colors cursor-pointer"
              >
                Tutup & Lanjutkan di Latar Belakang
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── Global Floating Toast Notifications ─── */}
      {toasts.length > 0 && (
        <div className="fixed top-5 right-5 z-[10000] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-200 animate-in slide-in-from-top-3 ${
                toast.type === 'error'
                  ? 'bg-rose-50/95 text-rose-950 border-rose-200'
                  : toast.type === 'info'
                  ? 'bg-blue-50/95 text-blue-950 border-blue-200'
                  : 'bg-white/95 text-[#0F172A] border-[#CCEFE1] shadow-[0_4px_20px_rgba(9,164,110,0.12)]'
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
                {toast.type === 'info' && <Info className="w-4 h-4 text-blue-600" />}
                {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#09A46E]" />}
              </div>
              <div className="min-w-0 flex-1 text-xs font-semibold leading-relaxed">
                {toast.message}
              </div>
              {onRemoveToast && (
                <button
                  type="button"
                  onClick={() => onRemoveToast(toast.id)}
                  className="shrink-0 p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
