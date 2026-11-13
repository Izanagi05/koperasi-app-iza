import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit'

import type { Pengguna, PenggunaRole } from '../../types'
import {
  authService,
  type AuthPengguna,
  type RegisterAnggotaDto,
  type RegisterAnggotaResult,
} from "../../services/api/authService"
import { clearApiAccessToken } from '../../services/api/client'

export type AuthStatus =
  | 'idle'
  | 'loading'
  | 'succeeded'
  | 'failed'

export interface AuthState {
  currentRole: PenggunaRole
  currentUser: Pengguna
  isAuthenticated: boolean
  sessionInitialized: boolean
  sessionError: string | null
  status: AuthStatus
  error: string | null

  registerStatus: AuthStatus
  registerError: string | null
  registeredAnggota: RegisterAnggotaResult | null
}

export interface LoginCredentials {
  identifier: string
  password: string
}

export interface LoginPayload {
  user: Pengguna
  role: PenggunaRole
}

const EMPTY_USER: Pengguna = {
  id: '',
  name: '',
  email: '',
  phone: '',
  role: 'anggota',
}
const initialState: AuthState = {
  currentRole: "anggota",
  currentUser: EMPTY_USER,
  isAuthenticated: false,
  sessionInitialized: false,
  sessionError: null,
  status: "idle",
  error: null,

  registerStatus: "idle",
  registerError: null,
  registeredAnggota: null,
}

// ==========================================
// API USER MAPPING
// ==========================================

const ROLE_VALUES: readonly PenggunaRole[] = [
  'calon_anggota',
  'anggota',
  'ketua',
  'sekretaris',
  'bendahara',
  'pengawas',
]

/** Hanya menerima role yang benar-benar didefinisikan oleh kontrak API. */
export function resolveApiPenggunaRole(pengguna: AuthPengguna): PenggunaRole | null {
  const role = typeof pengguna.role === 'string' ? pengguna.role.trim().toLowerCase() : ''
  return ROLE_VALUES.find((candidate) => candidate === role) ?? null
}

/** Memetakan kontrak API ke model pengguna frontend, termasuk profil anggota. */
export function mapApiPenggunaToAppPengguna(
  pengguna: AuthPengguna,
  role: PenggunaRole,
): Pengguna {
  return {
    id: String(pengguna.id),
    name: pengguna.name,
    email: pengguna.email,
    phone: pengguna.anggota?.nomor_telepon ?? '',
    role,
    memberId: pengguna.anggota
      ? String(pengguna.anggota.id_anggota)
      : undefined,
    anggota: pengguna.anggota ?? null,
  }
}
// fetch Me
export const fetchMe = createAsyncThunk<
  LoginPayload,
  void,
  { rejectValue: string }
>(
  'autentikasi/fetchMe',
  async (_, { rejectWithValue }) => {
    try {
      const profile = await authService.me()
      const role = resolveApiPenggunaRole(profile.user)

      if (!role) {
        clearApiAccessToken()
        return rejectWithValue(
          'Role akun tidak dikenali. Silakan hubungi administrator.'
        )
      }

      return {
        user: mapApiPenggunaToAppPengguna(profile.user, role),
        role,
      }
    } catch (error: unknown) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Gagal mengambil profil pengguna.'
      )
    }
  }
)
// ==========================================
// ASYNC THUNKS
// ==========================================

export const loginWithCredentials = createAsyncThunk<
  LoginPayload,
  LoginCredentials,
  { rejectValue: string }
>(
  'autentikasi/loginWithCredentials',
  async ({ identifier, password }, { rejectWithValue }) => {
    if (!identifier.trim() || !password) {
      return rejectWithValue(
        'Mohon lengkapi username/email dan password Anda.'
      )
    }

    try {
      // Login menyimpan token melalui service yang sudah ada. Profil dan role
      // otoritatif tetap diambil dari endpoint /auth/me.
      await authService.login(identifier.trim(), password)
      const profile = await authService.me()
      const role = resolveApiPenggunaRole(profile.user)

      if (!role) {
        clearApiAccessToken()
        return rejectWithValue(
          'Role akun tidak dikenali. Silakan hubungi administrator.'
        )
      }

      return { user: mapApiPenggunaToAppPengguna(profile.user, role), role }
    } catch (error: unknown) {
      // Jangan menyisakan token baru jika pengambilan profil atau login gagal.
      clearApiAccessToken()
      const message =
        error instanceof Error
          ? error.message
          : 'Login gagal. Silakan coba kembali.'
      return rejectWithValue(message)
    }
  }
)
export const registerAnggota = createAsyncThunk<
  RegisterAnggotaResult,
  RegisterAnggotaDto,
  { rejectValue: string }
>(
  "autentikasi/registerAnggota",
  async (data, { rejectWithValue }) => {
    try {
      const response = await authService.registerAnggota(data)

      return response.anggota
    } catch (error: unknown) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Pendaftaran anggota gagal. Silakan coba kembali.",
      )
    }
  },
)
export const logoutPengguna = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>(
  'autentikasi/logoutUser',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout()
    } catch (error: unknown) {
      // Sesi lokal harus tetap dibersihkan meskipun
      // server tidak dapat dijangkau saat logout.
      clearApiAccessToken()

      return rejectWithValue(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan ketika logout.'
      )
    }
  }
)

// ==========================================
// SLICE
// ==========================================

const autentikasiSlice = createSlice({
  name: 'autentikasi',
  initialState,

  reducers: {
    clearRegistration(state) {
  state.registerStatus = "idle"
  state.registerError = null
  state.registeredAnggota = null
},

    setCurrentUser(
      state,
      action: PayloadAction<{
        user: Pengguna
        role: PenggunaRole
      }>
    ) {
      state.currentUser = action.payload.user
      state.currentRole = action.payload.role
      state.isAuthenticated = true
      state.sessionInitialized = true
      state.sessionError = null
      state.status = 'succeeded'
      state.error = null
      try {
        window.sessionStorage.setItem('koperasi_auth_session', JSON.stringify(action.payload))
      } catch {}
    },

    /** Sesi tidak ada atau sudah dinyatakan tidak valid. */
    clearSession(state) {
      state.currentRole = 'anggota'
      state.currentUser = EMPTY_USER
      state.isAuthenticated = false
      state.sessionInitialized = true
      state.sessionError = null
      state.status = 'idle'
      state.error = null
      try {
        window.sessionStorage.removeItem('koperasi_auth_session')
      } catch {}
    },

    /** Pemulihan sesi gagal sementara (misalnya jaringan/server bermasalah). */
    sessionRestoreFailed(state, action: PayloadAction<string>) {
      state.currentRole = 'anggota'
      state.currentUser = EMPTY_USER
      state.isAuthenticated = false
      state.sessionInitialized = true
      state.sessionError = action.payload
      state.status = 'idle'
      state.error = null
    },

    clearAuthError(state) {
      state.error = null
    },

    switchCurrentRole(state, action: PayloadAction<PenggunaRole>) {
      state.currentRole = action.payload
      if (state.currentUser) {
        state.currentUser.role = action.payload
      }
    },
  },

  extraReducers: (builder) => {
    builder
    // FETCH ME: pending
.addCase(fetchMe.pending, (state) => {
  state.status = 'loading'
  state.sessionError = null
  state.error = null
})

// FETCH ME: berhasil
.addCase(fetchMe.fulfilled, (state, action) => {
  state.currentUser = action.payload.user
  state.currentRole = action.payload.role
  state.isAuthenticated = true
  state.sessionInitialized = true
  state.sessionError = null
  state.status = 'succeeded'
  state.error = null

  try {
    window.sessionStorage.setItem(
      'koperasi_auth_session',
      JSON.stringify(action.payload)
    )
  } catch {}
})

// FETCH ME: gagal
.addCase(fetchMe.rejected, (state, action) => {
  state.currentRole = 'anggota'
  state.currentUser = EMPTY_USER
  state.isAuthenticated = false
  state.sessionInitialized = true
  state.sessionError =
    action.payload ??
    action.error.message ??
    'Gagal memulihkan sesi pengguna.'
  state.status = 'idle'
  state.error = null
})
      // LOGIN: pending
      .addCase(loginWithCredentials.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })

      // LOGIN: berhasil
      .addCase(
        loginWithCredentials.fulfilled,
        (state, action) => {
          state.currentUser = action.payload.user
          state.currentRole = action.payload.role
          state.isAuthenticated = true
          state.sessionInitialized = true
          state.sessionError = null
          state.status = 'succeeded'
          state.error = null
          try {
            window.sessionStorage.setItem('koperasi_auth_session', JSON.stringify(action.payload))
          } catch {}
        }
      )

      // LOGIN: gagal
      .addCase(
        loginWithCredentials.rejected,
        (state, action) => {
          state.status = 'failed'
          state.isAuthenticated = false
          state.currentRole = 'anggota'
          state.currentUser = EMPTY_USER
          state.sessionInitialized = true
          state.sessionError = null
          state.error =
            action.payload ??
            action.error.message ??
            'Login gagal. Silakan coba kembali.'
        }
      )
// REGISTER: pending
.addCase(registerAnggota.pending, (state) => {
  state.registerStatus = "loading"
  state.registerError = null
  state.registeredAnggota = null
})

// REGISTER: berhasil
.addCase(registerAnggota.fulfilled, (state, action) => {
  state.registerStatus = "succeeded"
  state.registerError = null
  state.registeredAnggota = action.payload
})

// REGISTER: gagal
.addCase(registerAnggota.rejected, (state, action) => {
  state.registerStatus = "failed"
  state.registerError =
    action.payload ??
    action.error.message ??
    "Pendaftaran anggota gagal."
})
      // Logout langsung menutup sesi lokal saat request dimulai.
      .addCase(logoutPengguna.pending, (state) => {
        state.currentRole = 'anggota'
        state.currentUser = EMPTY_USER
        state.isAuthenticated = false
        state.sessionInitialized = true
        state.sessionError = null
        state.status = 'loading'
        state.error = null
        try {
          window.sessionStorage.removeItem('koperasi_auth_session')
        } catch {}
      })

      // LOGOUT: berhasil
      .addCase(logoutPengguna.fulfilled, (state) => {
        state.currentRole = 'anggota'
        state.currentUser = EMPTY_USER
        state.isAuthenticated = false
        state.sessionInitialized = true
        state.sessionError = null
        state.status = 'idle'
        state.error = null
      })

      // LOGOUT: request gagal, sesi lokal tetap direset
      .addCase(logoutPengguna.rejected, (state, action) => {
        state.currentRole = 'anggota'
        state.currentUser = EMPTY_USER
        state.isAuthenticated = false
        state.sessionInitialized = true
        state.sessionError = null
        state.status = 'idle'
        state.error = action.payload ?? null
      })
  },
})

export const autentikasiActions = autentikasiSlice.actions

export default autentikasiSlice.reducer