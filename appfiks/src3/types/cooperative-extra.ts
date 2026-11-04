/**
 * Entitas pendukung yang disebut di spesifikasi database tetapi belum punya tipe
 * di cooperative-modules.ts. Ditaruh di berkas terpisah supaya berkas lama tidak berubah.
 */
export interface FinanceCategory {
  id: string
  code: string
  name: string
  direction: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  accountingAccountId?: string
  isActive: boolean
}

export interface SavingsTypeMaster {
  id: string
  code: 'POKOK' | 'WAJIB' | string
  name: string
  description?: string
  isActive: boolean
}

export interface ManagedUser {
  id: string
  name: string
  username: string
  email: string
  role: import('./index').UserRole
  isActive: boolean
  memberId?: string
  source: 'DEMO' | 'REGISTERED'
}
