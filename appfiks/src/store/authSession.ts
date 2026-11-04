import { ApiError, clearApiAccessToken, getApiAccessToken } from '@/services/api/client'
import { authService } from '@/services/api/authService'
import { store } from '@/store'
import {
  autentikasiActions,
  mapApiPenggunaToAppPengguna,
  resolveApiPenggunaRole,
} from '@/store/slices/autentikasiSlice'

let restorationInFlight: Promise<void> | null = null

function clearLegacyDemoSession(): void {
  try {
    window.localStorage.removeItem("ksp.session.v1")
    window.sessionStorage.removeItem("ksp.reset.v1")
  } catch {
    // Penyimpanan demo lama tidak dipakai untuk menentukan status login.
  }
}

/**
 * Memulihkan sesi tepat satu kali saat aplikasi/router pertama kali berjalan.
 * Loader dan AuthBootstrap memakai promise yang sama sehingga tidak terjadi
 * redirect sebelum /auth/me selesai, atau request profil ganda.
 */
export function ensureAuthSession(): Promise<void> {
  if (store.getState().autentikasi.sessionInitialized) {
    return Promise.resolve()
  }

  if (restorationInFlight) {
    return restorationInFlight
  }

  restorationInFlight = (async () => {
    clearLegacyDemoSession()

    if (!getApiAccessToken()) {
      store.dispatch(autentikasiActions.clearSession())
      return
    }

    try {
      const profile = await authService.me()
      const role = resolveApiPenggunaRole(profile.user)

      if (!role) {
        clearApiAccessToken()
        store.dispatch(autentikasiActions.clearSession())
        return
      }

      store.dispatch(
        autentikasiActions.setCurrentUser({
          user: mapApiPenggunaToAppPengguna(profile.user, role),
          role,
        }),
      )
    } catch (error: unknown) {
      // Masalah jaringan/server bukan bukti bahwa JWT invalid. Jangan
      // menciptakan identitas demo; tahan token agar dapat dicoba lagi setelah
      // reload, tetapi jangan izinkan route terlindungi selama user belum ada.
      if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
        store.dispatch(
          autentikasiActions.sessionRestoreFailed(
            'Sesi belum dapat diverifikasi. Periksa koneksi lalu coba lagi.',
          ),
        )
        return
      }

      // Token ditolak, response profil invalid, atau role tidak dikenal.
      clearApiAccessToken()
      store.dispatch(autentikasiActions.clearSession())
    }
  })().finally(() => {
    restorationInFlight = null
  })

  return restorationInFlight
}
