import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import { logoutPengguna } from '../../store/slices/autentikasiSlice'
import { IconShield } from './Icons'

interface IdleSessionModalProps {
  idleTimeoutMinutes?: number
  warningCountdownSeconds?: number
  onSessionExpired?: () => void
}

export const IdleSessionModal: React.FC<IdleSessionModalProps> = ({
  idleTimeoutMinutes = 15,
  warningCountdownSeconds = 60,
  onSessionExpired,
}) => {
  const dispatch = useAppDispatch()
  const isAuthenticated = useAppSelector((state) => state.autentikasi.isAuthenticated)
  const logoutUser = useCallback(() => {
    void dispatch(logoutPengguna())
  }, [dispatch])
  const [showWarning, setShowWarning] = useState(false)
  const [secondsRemaining, setSecondsRemaining] = useState(warningCountdownSeconds)

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastActivityTimeRef = useRef<number>(Date.now())

  const warningThresholdMs = (idleTimeoutMinutes * 60 - warningCountdownSeconds) * 1000

  const handleLogout = useCallback(() => {
    setShowWarning(false)
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    logoutUser()
    if (onSessionExpired) {
      onSessionExpired()
    }
  }, [logoutUser, onSessionExpired])

  const resetTimer = useCallback(() => {
    lastActivityTimeRef.current = Date.now()

    if (showWarning) {
      setShowWarning(false)
    }

    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }

    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current)
    }

    if (!isAuthenticated) return

    // Set timer to trigger warning
    idleTimerRef.current = setTimeout(() => {
      setShowWarning(true)
      setSecondsRemaining(warningCountdownSeconds)

      countdownIntervalRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
            handleLogout()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }, warningThresholdMs)
  }, [isAuthenticated, showWarning, warningCountdownSeconds, warningThresholdMs, handleLogout])

  // Attach event listeners for user activity
  useEffect(() => {
    if (!isAuthenticated) {
      setShowWarning(false)
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
      return
    }

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click']

    const handleUserActivity = () => {
      // Throttle activity checks: only reset if warning is NOT active or user explicitly acts
      if (!showWarning) {
        const now = Date.now()
        if (now - lastActivityTimeRef.current > 2000) {
          resetTimer()
        }
      }
    }

    events.forEach((evt) => window.addEventListener(evt, handleUserActivity, { passive: true }))
    resetTimer()

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleUserActivity))
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    }
  }, [isAuthenticated, showWarning, resetTimer])

  if (!showWarning || !isAuthenticated) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-stone-200 text-center relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-emerald-500 via-amber-500 to-emerald-500" />

        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
          <IconShield size={28} />
        </div>

        <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 mb-2">
          Sesi Tidak Aktif (OWASP A07)
        </h3>

        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-5">
          Demi keamanan data anggota dan kredensial koperasi, sesi Anda akan otomatis diakhiri dalam:
        </p>

        {/* Countdown Pill */}
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 font-mono font-black text-xl sm:text-2xl mb-6 shadow-2xs">
          <span>00:{secondsRemaining < 10 ? `0${secondsRemaining}` : secondsRemaining}</span>
          <span className="text-xs font-sans font-medium text-amber-700">detik</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="button"
            onClick={resetTimer}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-700/20 active:scale-[0.98] transition-all cursor-pointer"
          >
            Lanjutkan Sesi
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 font-semibold text-xs sm:text-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            Keluar Sekarang
          </button>
        </div>
      </div>
    </div>
  )
}
