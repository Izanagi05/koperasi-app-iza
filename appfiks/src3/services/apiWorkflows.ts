/**
 * Optional orchestration helpers for screens that need Redux to mirror API data.
 * Call these from an event handler or useEffect; they are plain async functions,
 * not thunks and not middleware.
 */
import type { AppDispatch } from '../store'
import { inventoryActions } from '../store/slices/inventorySlice'
import { stockActions } from '../store/slices/stockSlice'
import { accountingActions } from '../store/slices/accountingSlice'
import { shuActions } from '../store/slices/shuSlice'
import { financeActions } from '../store/slices/financeSlice'
import { cmsActions } from '../store/slices/cmsSlice'
import { auditActions } from '../store/slices/auditSlice'
import { inventoryApi } from './api/inventoryApi'
import { stockApi } from './api/stockApi'
import { accountingApi } from './api/accountingApi'
import { shuApi } from './api/shuApi'
import { financeApi } from './api/financeApi'
import { cmsApi } from './api/cmsApi'
import { auditApi } from './api/auditApi'

type DispatchableAction = { type: string; payload?: unknown }
interface RequestLifecycle<T> {
  setLoading: (loading: boolean) => DispatchableAction
  setError: (error: string | null) => DispatchableAction
  onSuccess: (payload: T) => DispatchableAction
}

export async function requestAndStore<T>(
  dispatch: AppDispatch,
  request: () => Promise<T>,
  lifecycle: RequestLifecycle<T>,
): Promise<T> {
  dispatch(lifecycle.setLoading(true))
  dispatch(lifecycle.setError(null))
  try {
    const result = await request()
    dispatch(lifecycle.onSuccess(result))
    return result
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'The request failed.'
    dispatch(lifecycle.setError(message))
    throw error
  } finally {
    dispatch(lifecycle.setLoading(false))
  }
}

export const fetchInventoryAssets = (dispatch: AppDispatch, query?: Parameters<typeof inventoryApi.listAssets>[0]) =>
  requestAndStore(dispatch, () => inventoryApi.listAssets(query), {
    setLoading: inventoryActions.setLoading,
    setError: inventoryActions.setError,
    onSuccess: inventoryActions.assetsLoaded,
  })

export const fetchStockItems = (dispatch: AppDispatch, query?: Parameters<typeof stockApi.listItems>[0]) =>
  requestAndStore(dispatch, () => stockApi.listItems(query), {
    setLoading: stockActions.setLoading,
    setError: stockActions.setError,
    onSuccess: stockActions.itemsLoaded,
  })

export const fetchAccountingPeriods = (dispatch: AppDispatch) =>
  requestAndStore(dispatch, () => accountingApi.periods(), {
    setLoading: accountingActions.setLoading,
    setError: accountingActions.setError,
    onSuccess: accountingActions.periodsLoaded,
  })

export const fetchAccountingAccounts = (dispatch: AppDispatch, query?: Parameters<typeof accountingApi.accounts>[0]) =>
  requestAndStore(dispatch, () => accountingApi.accounts(query), {
    setLoading: accountingActions.setLoading,
    setError: accountingActions.setError,
    onSuccess: accountingActions.accountsLoaded,
  })

export const fetchJournals = (dispatch: AppDispatch, query?: Parameters<typeof accountingApi.journals>[0]) =>
  requestAndStore(dispatch, () => accountingApi.journals(query), {
    setLoading: accountingActions.setLoading,
    setError: accountingActions.setError,
    onSuccess: accountingActions.journalsLoaded,
  })

export const fetchShuSchemes = (dispatch: AppDispatch, year?: number) =>
  requestAndStore(dispatch, () => shuApi.schemes(year), {
    setLoading: shuActions.setLoading,
    setError: shuActions.setError,
    onSuccess: shuActions.schemesLoaded,
  })

export const fetchMemberShuRows = (dispatch: AppDispatch, year: number) =>
  requestAndStore(dispatch, () => shuApi.memberDistribution(year), {
    setLoading: shuActions.setLoading,
    setError: shuActions.setError,
    onSuccess: shuActions.memberRowsLoaded,
  })

export const fetchFinanceTransactions = (dispatch: AppDispatch, query?: Parameters<typeof financeApi.transactions>[0]) =>
  requestAndStore(dispatch, () => financeApi.transactions(query), {
    setLoading: financeActions.setLoading,
    setError: financeActions.setError,
    onSuccess: financeActions.transactionsLoaded,
  })

export const fetchCmsPages = (dispatch: AppDispatch) =>
  requestAndStore(dispatch, () => cmsApi.pages(), {
    setLoading: cmsActions.setLoading,
    setError: cmsActions.setError,
    onSuccess: cmsActions.pagesLoaded,
  })

export const fetchAuditRecords = (dispatch: AppDispatch, query?: Parameters<typeof auditApi.list>[0]) =>
  requestAndStore(dispatch, () => auditApi.list(query), {
    setLoading: auditActions.setLoading,
    setError: auditActions.setError,
    onSuccess: auditActions.recordsLoaded,
  })
