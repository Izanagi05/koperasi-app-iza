import type { CashTransaction } from '../../types'
import type {
  CashBankAccount,
  FinanceTransaction,
  OperatingExpense,
} from '../../types/cooperative-modules'
import { apiRequest } from './client'

export const financeApi = {
  /** Legacy/demo-shaped cash rows are still available for existing screens. */
  listCashTransactions: (query?: { from?: string; to?: string; type?: CashTransaction['type'] }) => {
    const params = new URLSearchParams()
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    if (query?.type) params.set('type', query.type)
    return apiRequest<CashTransaction[]>(`/finance/cash-transactions${params.toString() ? `?${params}` : ''}`)
  },
  createCashTransaction: (data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>) =>
    apiRequest<CashTransaction>('/finance/cash-transactions', { method: 'POST', body: data }),

  /** Canonical money movement APIs should share one ledger on the backend. */
  transactions: (query?: { from?: string; to?: string; direction?: FinanceTransaction['direction']; status?: FinanceTransaction['status'] }) => {
    const params = new URLSearchParams()
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    if (query?.direction) params.set('direction', query.direction)
    if (query?.status) params.set('status', query.status)
    return apiRequest<FinanceTransaction[]>(`/finance/transactions${params.toString() ? `?${params}` : ''}`)
  },
  createTransaction: (data: Omit<FinanceTransaction, 'id' | 'referenceNumber' | 'createdBy' | 'status'>) =>
    apiRequest<FinanceTransaction>('/finance/transactions', { method: 'POST', body: data }),
  verifyTransaction: (id: string, notes?: string) =>
    apiRequest<FinanceTransaction>(`/finance/transactions/${encodeURIComponent(id)}/verify`, { method: 'POST', body: { notes } }),
  postTransaction: (id: string) =>
    apiRequest<FinanceTransaction>(`/finance/transactions/${encodeURIComponent(id)}/post`, { method: 'POST' }),
  cashBankAccounts: (activeOnly = true) =>
    apiRequest<CashBankAccount[]>(`/finance/cash-bank-accounts?activeOnly=${activeOnly}`),
  saveCashBankAccount: (data: Omit<CashBankAccount, 'id'> & { id?: string }) =>
    apiRequest<CashBankAccount>(data.id ? `/finance/cash-bank-accounts/${encodeURIComponent(data.id)}` : '/finance/cash-bank-accounts', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  expenses: (query?: { from?: string; to?: string; status?: OperatingExpense['status'] }) => {
    const params = new URLSearchParams()
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    if (query?.status) params.set('status', query.status)
    return apiRequest<OperatingExpense[]>(`/finance/operating-expenses${params.toString() ? `?${params}` : ''}`)
  },
  createExpense: (data: Omit<OperatingExpense, 'id' | 'referenceNumber' | 'recordedBy' | 'status'>) =>
    apiRequest<OperatingExpense>('/finance/operating-expenses', { method: 'POST', body: data }),
  approveExpense: (id: string, notes?: string) =>
    apiRequest<OperatingExpense>(`/finance/operating-expenses/${encodeURIComponent(id)}/approve`, { method: 'POST', body: { notes } }),
  payExpense: (id: string, data: { cashBankAccountId: string; paymentDate: string }) =>
    apiRequest<OperatingExpense>(`/finance/operating-expenses/${encodeURIComponent(id)}/pay`, { method: 'POST', body: data }),
  overview: (year?: number) =>
    apiRequest<{
      totalAset: number
      totalSimpanan: number
      totalPiutang: number
      saldoKas: number
      pendapatanAdmin: number
      activeMembersCount: number
      activeLoansCount: number
    }>(`/finance/overview${year ? `?year=${year}` : ''}`),
}
