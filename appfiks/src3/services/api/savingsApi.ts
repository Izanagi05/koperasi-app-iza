import type { SavingsTransaction, SavingsType } from '../../types'
import { apiRequest } from './client'
import type { SavingsAccount, SavingsRule } from '../../types/cooperative-modules'

export interface CreateSavingsTransactionDto {
  memberId: string
  type: SavingsType
  amount: number
  transactionDate: string
  method?: 'TUNAI' | 'TRANSFER' | 'QRIS'
  referenceNumber?: string
  notes?: string
}

export const savingsApi = {
  list: (query?: { memberId?: string; type?: SavingsType; from?: string; to?: string }) => {
    const params = new URLSearchParams()
    if (query?.memberId) params.set('memberId', query.memberId)
    if (query?.type) params.set('type', query.type)
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    return apiRequest<SavingsTransaction[]>(`/savings${params.toString() ? `?${params}` : ''}`)
  },
  create: (data: CreateSavingsTransactionDto) =>
    apiRequest<SavingsTransaction>('/savings/transactions', { method: 'POST', body: data }),
  getMemberSummary: (memberId: string) =>
    apiRequest<{ pokok: number; wajib: number; total: number }>(`/members/${encodeURIComponent(memberId)}/savings-summary`),
  listAccounts: (query?: { memberId?: string; status?: SavingsAccount['status'] }) => {
    const params = new URLSearchParams()
    if (query?.memberId) params.set('memberId', query.memberId)
    if (query?.status) params.set('status', query.status)
    return apiRequest<SavingsAccount[]>(`/savings/accounts${params.toString() ? `?${params}` : ''}`)
  },
  listRules: (query?: { savingsTypeId?: string; activeOnly?: boolean }) => {
    const params = new URLSearchParams()
    if (query?.savingsTypeId) params.set('savingsTypeId', query.savingsTypeId)
    if (query?.activeOnly !== undefined) params.set('activeOnly', String(query.activeOnly))
    return apiRequest<SavingsRule[]>(`/savings/rules${params.toString() ? `?${params}` : ''}`)
  },
  saveRule: (data: Omit<SavingsRule, 'id'> & { id?: string }) =>
    apiRequest<SavingsRule>(data.id ? `/savings/rules/${encodeURIComponent(data.id)}` : '/savings/rules', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
}
