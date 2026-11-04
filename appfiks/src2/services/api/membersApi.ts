import type { Member } from '../../types'
import type { MemberDocument, MemberStatusHistory, MembershipVerificationRecord } from '../../types/cooperative-modules'
import { apiRequest } from './client'

export type CreateMemberDto = Omit<Member, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'>

export const membersApi = {
  list: (query?: { search?: string; status?: Member['status']; page?: number; limit?: number }) => {
    const params = new URLSearchParams()
    if (query?.search) params.set('search', query.search)
    if (query?.status) params.set('status', query.status)
    if (query?.page) params.set('page', String(query.page))
    if (query?.limit) params.set('limit', String(query.limit))
    return apiRequest<Member[]>(`/members${params.toString() ? `?${params}` : ''}`)
  },
  get: (memberId: string) => apiRequest<Member>(`/members/${encodeURIComponent(memberId)}`),
  create: (data: CreateMemberDto) => apiRequest<Member>('/members', { method: 'POST', body: data }),
  update: (memberId: string, data: Partial<Member>) =>
    apiRequest<Member>(`/members/${encodeURIComponent(memberId)}`, { method: 'PATCH', body: data }),
  verify: (memberId: string, notes?: string) =>
    apiRequest<Member>(`/members/${encodeURIComponent(memberId)}/verification`, { method: 'POST', body: { notes } }),
  activateAfterBasicSavings: (memberId: string, payment: { receiptNumber: string; date: string }) =>
    apiRequest<Member>(`/members/${encodeURIComponent(memberId)}/activation`, { method: 'POST', body: payment }),
  documents: (memberId: string) =>
    apiRequest<MemberDocument[]>(`/members/${encodeURIComponent(memberId)}/documents`),
  uploadDocument: (memberId: string, data: FormData) =>
    apiRequest<MemberDocument>(`/members/${encodeURIComponent(memberId)}/documents`, { method: 'POST', body: data }),
  verifyDocument: (memberId: string, documentId: string, data: { status: 'ACCEPTED' | 'REJECTED'; notes?: string }) =>
    apiRequest<MemberDocument>(`/members/${encodeURIComponent(memberId)}/documents/${encodeURIComponent(documentId)}/verification`, { method: 'POST', body: data }),
  verificationHistory: (memberId: string) =>
    apiRequest<MembershipVerificationRecord[]>(`/members/${encodeURIComponent(memberId)}/verifications`),
  statusHistory: (memberId: string) =>
    apiRequest<MemberStatusHistory[]>(`/members/${encodeURIComponent(memberId)}/status-history`),
}
