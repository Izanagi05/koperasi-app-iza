import type { Loan } from '../../types'
import { apiRequest } from './client'
import type { LoanApprovalRecord, LoanApprovalStep, LoanDisbursement, LoanProduct, LoanRule, LoanPaymentDetail } from '../../types/cooperative-modules'

export interface CreateLoanApplicationDto {
  memberId: string
  principalAmount: number
  tenorMonths: number
  purpose: string
}

export const loansApi = {
  list: (query?: { memberId?: string; status?: Loan['status'] }) => {
    const params = new URLSearchParams()
    if (query?.memberId) params.set('memberId', query.memberId)
    if (query?.status) params.set('status', query.status)
    return apiRequest<Loan[]>(`/loans${params.toString() ? `?${params}` : ''}`)
  },
  get: (loanId: string) => apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}`),
  apply: (data: CreateLoanApplicationDto) => apiRequest<Loan>('/loans', { method: 'POST', body: data }),
  review: (loanId: string, notes?: string) =>
    apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}/review`, { method: 'POST', body: { notes } }),
  approve: (loanId: string, notes?: string) =>
    apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}/approval`, { method: 'POST', body: { notes } }),
  disburse: (loanId: string, data: { date: string; accountId?: string }) =>
    apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}/disbursements`, { method: 'POST', body: data }),
  payInstallment: (loanId: string, data: { installmentId: string; amount?: number; date: string; method?: string }) =>
    apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}/payments`, { method: 'POST', body: data }),
  extend: (loanId: string, notes?: string) =>
    apiRequest<Loan>(`/loans/${encodeURIComponent(loanId)}/extensions`, { method: 'POST', body: { notes } }),
  listProducts: (activeOnly = true) =>
    apiRequest<LoanProduct[]>(`/loan-products?activeOnly=${activeOnly}`),
  saveProduct: (data: Omit<LoanProduct, 'id'> & { id?: string }) =>
    apiRequest<LoanProduct>(data.id ? `/loan-products/${encodeURIComponent(data.id)}` : '/loan-products', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  listRules: (query?: { loanProductId?: string; activeOnly?: boolean }) => {
    const params = new URLSearchParams()
    if (query?.loanProductId) params.set('loanProductId', query.loanProductId)
    if (query?.activeOnly !== undefined) params.set('activeOnly', String(query.activeOnly))
    return apiRequest<LoanRule[]>(`/loan-rules${params.toString() ? `?${params}` : ''}`)
  },
  saveRule: (data: Omit<LoanRule, 'id'> & { id?: string }) =>
    apiRequest<LoanRule>(data.id ? `/loan-rules/${encodeURIComponent(data.id)}` : '/loan-rules', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  approvalSteps: (loanProductId: string) =>
    apiRequest<LoanApprovalStep[]>(`/loan-products/${encodeURIComponent(loanProductId)}/approval-flow`),
  approvalRecords: (loanId: string) =>
    apiRequest<LoanApprovalRecord[]>(`/loans/${encodeURIComponent(loanId)}/approvals`),
  disbursements: (loanId: string) =>
    apiRequest<LoanDisbursement[]>(`/loans/${encodeURIComponent(loanId)}/disbursements`),
  paymentDetails: (paymentId: string) =>
    apiRequest<LoanPaymentDetail[]>(`/loan-payments/${encodeURIComponent(paymentId)}/details`),
}
