import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit'

import type { User, UserRole } from '../../types'
import { INITIAL_USERS } from '../../data/mockData' 
import { authService, clearApiAccessToken } from '../../services/api'

export type AuthStatus =
  | 'idle'
  | 'loading'
  | 'succeeded'
  | 'failed'

export interface AuthState {
  currentRole: UserRole
  currentUser: User
  isAuthenticated: boolean
  status: AuthStatus
  error: string | null
}

export interface LoginCredentials {
  identifier: string
  password: string
}

export interface LoginPayload {
  user: User
  role: UserRole
}

const initialState: AuthState = {
  currentRole: 'anggota',
  currentUser: INITIAL_USERS.anggota,
  isAuthenticated: false,
  status: 'idle',
  error: null,
}

// ==========================================
// ROLE MAPPING
// ==========================================

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

const ROLE_MAPPING: Record<string, UserRole> = {
  anggota: 'anggota',
  member: 'anggota',

  calon_anggota: 'calon_anggota',
  calonanggota: 'calon_anggota',
  prospective_member: 'calon_anggota',

  ketua: 'ketua',
  ketua_koperasi: 'ketua',
  admin: 'ketua',
  administrator: 'ketua',
  superadmin: 'ketua',
  super_admin: 'ketua',

  bendahara: 'bendahara',
  treasurer: 'bendahara',

  sekretaris: 'sekretaris',
  secretary: 'sekretaris',

  pengawas: 'pengawas',
  supervisor: 'pengawas',
  auditor: 'pengawas',
}

function parseRole(value: unknown): UserRole | null {
  if (typeof value === 'string') {
    const normalized = value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_')

    return ROLE_MAPPING[normalized] ?? null
  }

  // Mendukung role berbentuk object:
  // { name: "Ketua" } atau { slug: "ketua" }
  if (isRecord(value)) {
    return (
      parseRole(value.name) ??
      parseRole(value.slug) ??
      parseRole(value.key) ??
      parseRole(value.role)
    )
  }

  return null
}

function resolveUserRole(user: unknown): UserRole | null {
  if (!isRecord(user)) return null

  const directRole = parseRole(user.role)

  if (directRole) return directRole

  // Mendukung backend yang memakai roles: [{ name: "Ketua" }]
  if (Array.isArray(user.roles)) {
    for (const item of user.roles) {
      const role = parseRole(item)

      if (role) return role
    }
  }

  return parseRole(user.roles)
}

// ==========================================
// ASYNC THUNKS
// ==========================================

export const loginWithCredentials = createAsyncThunk<
  LoginPayload,
  LoginCredentials,
  { rejectValue: string }
>(
  'auth/loginWithCredentials',
  async ({ identifier, password }, { rejectWithValue }) => {
    if (!identifier.trim() || !password) {
      return rejectWithValue(
        'Mohon lengkapi username/email dan password Anda.'
      )
    }

    try {
      const response = await authService.login(
        identifier.trim(),
        password
      )

      if (
        response.success !== true ||
        !response.token ||
        !response.user
      ) {
        clearApiAccessToken()

        return rejectWithValue(
          response.message || 'Respons login dari server tidak valid.'
        )
      }

      const role = resolveUserRole(response.user)

      if (!role) {
        clearApiAccessToken()

        return rejectWithValue(
          'Role akun tidak dikenali. Silakan hubungi administrator.'
        )
      }

      // Mempertahankan properti default yang mungkin digunakan
      // komponen lama, lalu menimpa dengan data user dari backend.
      //
      // Pastikan field user backend sesuai dengan tipe User aplikasi.
      const user = {
        ...INITIAL_USERS[role],
        ...response.user,
        role,
      } as User

      return { user, role }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Login gagal. Silakan coba kembali.'

      return rejectWithValue(message)
    }
  }
)

export const logoutUser = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>(
  'auth/logoutUser',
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

const authSlice = createSlice({
  name: 'auth',
  initialState,

  reducers: {
    // Untuk preview/demo role, bukan untuk memberikan
    // hak akses akun sungguhan.
    switchRole(state, action: PayloadAction<UserRole>) {
      state.currentRole = action.payload
      state.currentUser = INITIAL_USERS[action.payload]
      state.error = null
    },

    setCurrentUser(
      state,
      action: PayloadAction<{
        user: User
        role: UserRole
      }>
    ) {
      state.currentUser = action.payload.user
      state.currentRole = action.payload.role
      state.isAuthenticated = true
      state.status = 'succeeded'
      state.error = null
    },

    // Reset state ke tampilan awal anggota.
    // Untuk logout sungguhan, gunakan dispatch(logoutUser()).
    signOutToMemberPreview(state) {
      state.currentRole = 'anggota'
      state.currentUser = INITIAL_USERS.anggota
      state.isAuthenticated = false
      state.status = 'idle'
      state.error = null
    },

    clearAuthError(state) {
      state.error = null
    },
  },

  extraReducers: (builder) => {
    builder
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
          state.status = 'succeeded'
          state.error = null
        }
      )

      // LOGIN: gagal
      .addCase(
        loginWithCredentials.rejected,
        (state, action) => {
          state.status = 'failed'
          state.error =
            action.payload ??
            action.error.message ??
            'Login gagal. Silakan coba kembali.'
        }
      )

      // LOGOUT: berhasil
      .addCase(logoutUser.fulfilled, (state) => {
        state.currentRole = 'anggota'
        state.currentUser = INITIAL_USERS.anggota
        state.isAuthenticated = false
        state.status = 'idle'
        state.error = null
      })

      // LOGOUT: request gagal, sesi lokal tetap direset
      .addCase(logoutUser.rejected, (state, action) => {
        state.currentRole = 'anggota'
        state.currentUser = INITIAL_USERS.anggota
        state.isAuthenticated = false
        state.status = 'idle'
        state.error = action.payload ?? null
      })
  },
})

export const authActions = authSlice.actions

export default authSlice.reducer