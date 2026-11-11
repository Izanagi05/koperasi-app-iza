/**
 * Entitas pendukung yang disebut di spesifikasi database tetapi belum punya tipe
 * di cooperative-modules.ts. Ditaruh di berkas terpisah supaya berkas lama tidak berubah.
 */
export interface KeuanganCategory {
  id: string
  code: string
  name: string
  direction: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  reportGroup: string
  reportPosition?: string
  requiresVerification?: boolean
  description?: string
  accountingAccountId?: string
  isActive: boolean
}

export interface SimpananTypeMaster {
  id: string
  code: 'POKOK' | 'WAJIB' | string
  name: string
  description?: string
  isActive: boolean
}

export interface ManagedPengguna {
  id: string
  name: string
  username: string
  email: string
  role: import('./index').PenggunaRole
  isActive: boolean
  memberId?: string
  source: 'DEMO' | 'REGISTERED'
}
