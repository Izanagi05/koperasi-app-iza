import type { LogAuditTrailRecord } from '../../types/cooperative-modules'
import { apiRequest } from './client'

export const logAuditApi = {
  list: async (query?: { module?: string; action?: string; userId?: string; from?: string; to?: string; page?: number; limit?: number }): Promise<LogAuditTrailRecord[]> => {
    const params = new URLSearchParams()
    if (query?.module) params.set('module', query.module)
    if (query?.action) params.set('action', query.action)
    if (query?.userId) params.set('userId', query.userId)
    if (query?.from) params.set('from', query.from)
    if (query?.to) params.set('to', query.to)
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    const response = await apiRequest<any>(`/log-audit${params.toString() ? `?${params}` : ''}`)
    return response?.data?.data ?? response?.data ?? []
  },
}
