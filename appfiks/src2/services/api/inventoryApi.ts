import type { InventoryItem } from '../../types/cooperative-reports'
import type { AssetDepreciation, FixedAsset } from '../../types/cooperative-modules'
import { apiRequest } from './client'

export const inventoryApi = {
  /** Asset master data for office equipment (not merchandise stock). */
  listAssets: (query?: { search?: string; status?: FixedAsset['status'] }) => {
    const params = new URLSearchParams()
    if (query?.search) params.set('search', query.search)
    if (query?.status) params.set('status', query.status)
    return apiRequest<FixedAsset[]>(`/fixed-assets${params.toString() ? `?${params}` : ''}`)
  },
  getAsset: (id: string) => apiRequest<FixedAsset>(`/fixed-assets/${encodeURIComponent(id)}`),
  createAsset: (data: Omit<FixedAsset, 'id'>) =>
    apiRequest<FixedAsset>('/fixed-assets', { method: 'POST', body: data }),
  updateAsset: (id: string, data: Partial<FixedAsset>) =>
    apiRequest<FixedAsset>(`/fixed-assets/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
  depreciations: (query?: { assetId?: string; accountingPeriodId?: string; status?: AssetDepreciation['status'] }) => {
    const params = new URLSearchParams()
    if (query?.assetId) params.set('assetId', query.assetId)
    if (query?.accountingPeriodId) params.set('accountingPeriodId', query.accountingPeriodId)
    if (query?.status) params.set('status', query.status)
    return apiRequest<AssetDepreciation[]>(`/fixed-assets/depreciations${params.toString() ? `?${params}` : ''}`)
  },
  calculateDepreciation: (data: { accountingPeriodId: string; assetIds?: string[] }) =>
    apiRequest<AssetDepreciation[]>('/fixed-assets/depreciations/calculate', { method: 'POST', body: data }),
  postDepreciation: (depreciationId: string) =>
    apiRequest<AssetDepreciation>(`/fixed-assets/depreciations/${encodeURIComponent(depreciationId)}/post`, { method: 'POST' }),
  /** Report-ready rows matching the spreadsheet's DAFTAR INVENTARIS columns. */
  registerReport: (year: number) =>
    apiRequest<InventoryItem[]>(`/reports/inventory-register?year=${year}`),
}
