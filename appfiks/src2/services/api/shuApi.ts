import type { MemberShuRow, ShuDistributionRow } from '../../types/cooperative-reports'
import type {
  ShuAllocation,
  ShuCalculation,
  ShuDeduction,
  ShuDeductionRule,
  ShuPayment,
  ShuPeriod,
  ShuRecipient,
  ShuRecipientComponent,
  ShuScheme,
  ShuSchemeComponent,
} from '../../types/cooperative-modules'
import { apiRequest } from './client'

export const shuApi = {
  schemes: (year?: number) => apiRequest<ShuScheme[]>(`/shu/schemes${year ? `?year=${year}` : ''}`),
  createScheme: (data: Omit<ShuScheme, 'id' | 'status'>) =>
    apiRequest<ShuScheme>('/shu/schemes', { method: 'POST', body: data }),
  updateScheme: (id: string, data: Partial<ShuScheme>) =>
    apiRequest<ShuScheme>(`/shu/schemes/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
  approveScheme: (id: string) =>
    apiRequest<ShuScheme>(`/shu/schemes/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
  components: (schemeId: string) =>
    apiRequest<ShuSchemeComponent[]>(`/shu/schemes/${encodeURIComponent(schemeId)}/components`),
  saveComponent: (data: Omit<ShuSchemeComponent, 'id'> & { id?: string }) =>
    apiRequest<ShuSchemeComponent>(data.id ? `/shu/components/${encodeURIComponent(data.id)}` : '/shu/components', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  validateScheme: (schemeId: string) =>
    apiRequest<{ valid: boolean; errors: string[]; topLevelTotal: number; parentTotals: Record<string, number> }>(
      `/shu/schemes/${encodeURIComponent(schemeId)}/validate`,
      { method: 'POST' },
    ),
  periods: (year?: number) => apiRequest<ShuPeriod[]>(`/shu/periods${year ? `?year=${year}` : ''}`),
  calculations: (periodId: string) =>
    apiRequest<ShuCalculation[]>(`/shu/periods/${encodeURIComponent(periodId)}/calculations`),
  calculate: (data: { periodId: string; schemeId: string; taxAndAdjustments?: number; notes?: string }) =>
    apiRequest<ShuCalculation>('/shu/calculations', { method: 'POST', body: data }),
  reviewCalculation: (id: string, notes?: string) =>
    apiRequest<ShuCalculation>(`/shu/calculations/${encodeURIComponent(id)}/review`, { method: 'POST', body: { notes } }),
  approveCalculation: (id: string, notes?: string) =>
    apiRequest<ShuCalculation>(`/shu/calculations/${encodeURIComponent(id)}/approve`, { method: 'POST', body: { notes } }),
  allocations: (calculationId: string) =>
    apiRequest<ShuAllocation[]>(`/shu/calculations/${encodeURIComponent(calculationId)}/allocations`),
  recipients: (calculationId: string) =>
    apiRequest<ShuRecipient[]>(`/shu/calculations/${encodeURIComponent(calculationId)}/recipients`),
  recipientDetails: (recipientId: string) =>
    apiRequest<ShuRecipientComponent[]>(`/shu/recipients/${encodeURIComponent(recipientId)}/details`),
  deductions: (recipientId: string) =>
    apiRequest<ShuDeduction[]>(`/shu/recipients/${encodeURIComponent(recipientId)}/deductions`),
  deductionRules: (activeOnly = true) =>
    apiRequest<ShuDeductionRule[]>(`/shu/deduction-rules?activeOnly=${activeOnly}`),
  saveDeductionRule: (data: Omit<ShuDeductionRule, 'id'> & { id?: string }) =>
    apiRequest<ShuDeductionRule>(data.id ? `/shu/deduction-rules/${encodeURIComponent(data.id)}` : '/shu/deduction-rules', {
      method: data.id ? 'PUT' : 'POST',
      body: data,
    }),
  payments: (recipientId: string) =>
    apiRequest<ShuPayment[]>(`/shu/recipients/${encodeURIComponent(recipientId)}/payments`),
  payRecipient: (recipientId: string, data: Omit<ShuPayment, 'id' | 'recipientResultId' | 'financeTransactionId' | 'referenceNumber' | 'status' | 'processedBy'>) =>
    apiRequest<ShuPayment>(`/shu/recipients/${encodeURIComponent(recipientId)}/payments`, { method: 'POST', body: data }),

  /** Spreadsheet-ready aggregate matching the SHU Anggota columns. */
  memberDistribution: (year: number) =>
    apiRequest<MemberShuRow[]>(`/reports/shu/members?year=${year}`),
  /** Optional flattened rule display for report forms and review tables. */
  distributionRules: (year: number) =>
    apiRequest<ShuDistributionRow[]>(`/reports/shu/distribution-rules?year=${year}`),
  saveDistributionRules: (year: number, rows: ShuDistributionRow[]) =>
    apiRequest<ShuDistributionRow[]>(`/reports/shu/distribution-rules?year=${year}`, { method: 'PUT', body: { rows } }),
}
