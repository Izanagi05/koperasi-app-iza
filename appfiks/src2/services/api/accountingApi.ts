import type {
  AccountingAccount,
  AccountingPeriod,
  GeneralJournal,
  TrialBalanceRow,
} from '../../types/cooperative-modules'
import type { BalanceSheet, FinancialAmount, ProfitAndLossStatement } from '../../types/cooperative-reports'
import { apiRequest } from './client'

export const accountingApi = {
  periods: () => apiRequest<AccountingPeriod[]>('/accounting/periods'),
  createPeriod: (data: Omit<AccountingPeriod, 'id' | 'status'>) =>
    apiRequest<AccountingPeriod>('/accounting/periods', { method: 'POST', body: data }),
  closePeriod: (id: string) =>
    apiRequest<AccountingPeriod>(`/accounting/periods/${encodeURIComponent(id)}/close`, { method: 'POST' }),
  accounts: (query?: { search?: string; type?: AccountingAccount['type']; activeOnly?: boolean }) => {
    const params = new URLSearchParams()
    if (query?.search) params.set('search', query.search)
    if (query?.type) params.set('type', query.type)
    if (query?.activeOnly !== undefined) params.set('activeOnly', String(query.activeOnly))
    return apiRequest<AccountingAccount[]>(`/accounting/accounts${params.toString() ? `?${params}` : ''}`)
  },
  saveAccount: (data: Omit<AccountingAccount, 'id'> & { id?: string }) =>
    apiRequest<AccountingAccount>(data.id ? `/accounting/accounts/${encodeURIComponent(data.id)}` : '/accounting/accounts', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  journals: (query?: { from?: string; to?: string; status?: GeneralJournal['status']; periodId?: string }) => {
    const params = new URLSearchParams()
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    if (query?.status) params.set('status', query.status)
    if (query?.periodId) params.set('periodId', query.periodId)
    return apiRequest<GeneralJournal[]>(`/accounting/journals${params.toString() ? `?${params}` : ''}`)
  },
  getJournal: (id: string) => apiRequest<GeneralJournal>(`/accounting/journals/${encodeURIComponent(id)}`),
  createJournal: (data: Omit<GeneralJournal, 'id' | 'number' | 'status' | 'totalDebit' | 'totalCredit'>) =>
    apiRequest<GeneralJournal>('/accounting/journals', { method: 'POST', body: data }),
  updateJournal: (id: string, data: Partial<Pick<GeneralJournal, 'date' | 'type' | 'description' | 'lines'>>) =>
    apiRequest<GeneralJournal>(`/accounting/journals/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
  postJournal: (id: string) =>
    apiRequest<GeneralJournal>(`/accounting/journals/${encodeURIComponent(id)}/post`, { method: 'POST' }),
  cancelJournal: (id: string, reason: string) =>
    apiRequest<GeneralJournal>(`/accounting/journals/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: { reason } }),
  trialBalance: (date: string) =>
    apiRequest<{ asOfDate: string; rows: TrialBalanceRow[]; totalDebit: number; totalCredit: number }>(
      `/reports/trial-balance?date=${encodeURIComponent(date)}`,
    ),
  profitAndLoss: (year: number) => apiRequest<ProfitAndLossStatement>(`/reports/phu?year=${year}`),
  balanceSheet: (date: string) => apiRequest<BalanceSheet>(`/reports/neraca?date=${encodeURIComponent(date)}`),
  accountLedger: (accountId: string, query?: { from?: string; to?: string }) => {
    const params = new URLSearchParams()
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    return apiRequest<{ account: AccountingAccount; openingBalance: number; movements: Array<{
      date: string; journalNumber: string; description: string; debit: number; credit: number; balance: number
    }> }>(`/accounting/accounts/${encodeURIComponent(accountId)}/ledger${params.toString() ? `?${params}` : ''}`)
  },
}
