/**
 * Optional orchestration helpers for screens that need Redux to mirror API data.
 * Call these from an event handler or useEffect; they are plain async functions,
 * not thunks and not middleware.
 */
import type { AppDispatch } from '../store'
import { ambilDataInventaris as ambilDataInventarisThunk } from '../store/slices/inventarisSlice'
import { fetchPersediaanItems as fetchPersediaanItemsThunk } from '../store/slices/persediaanSlice'
import {
  fetchAkuntansiAccounts as fetchAkuntansiAccountsThunk,
  fetchAkuntansiPeriods as fetchAkuntansiPeriodsThunk,
  fetchGeneralJournals as fetchGeneralJournalsThunk,
} from '../store/slices/akuntansiSlice'
import {
  fetchAnggotaShuDistribution as fetchAnggotaShuDistributionThunk,
  fetchShuSchemes as fetchShuSchemesThunk,
} from '../store/slices/shuSlice'
import { fetchKeuanganTransaksi as fetchKeuanganTransaksiThunk } from '../store/slices/keuanganSlice'
import { ambilKontenCmsAdmin as fetchCmsAdminContentThunk } from '../store/slices/cmsSlice'
import { fetchLogAuditLogs as fetchLogAuditLogsThunk } from '../store/slices/logAuditSlice'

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

export const ambilInventarisMelaluiAlurApi = (dispatch: AppDispatch, kueri?: Parameters<typeof ambilDataInventarisThunk>[0]) =>
  dispatch(ambilDataInventarisThunk(kueri)).unwrap()

export const fetchPersediaanItems = (dispatch: AppDispatch, query?: Parameters<typeof fetchPersediaanItemsThunk>[0]) =>
  dispatch(fetchPersediaanItemsThunk(query)).unwrap()

export const fetchAkuntansiPeriods = (dispatch: AppDispatch) =>
  dispatch(fetchAkuntansiPeriodsThunk()).unwrap()

export const fetchAkuntansiAccounts = (dispatch: AppDispatch, query?: Parameters<typeof fetchAkuntansiAccountsThunk>[0]) =>
  dispatch(fetchAkuntansiAccountsThunk(query)).unwrap()

export const fetchJournals = (dispatch: AppDispatch, query?: Parameters<typeof fetchGeneralJournalsThunk>[0]) =>
  dispatch(fetchGeneralJournalsThunk(query)).unwrap()

export const fetchShuSchemes = (dispatch: AppDispatch, year?: number) =>
  dispatch(fetchShuSchemesThunk(year)).unwrap()

export const fetchAnggotaShuRows = (dispatch: AppDispatch, year: number) =>
  dispatch(fetchAnggotaShuDistributionThunk(year)).unwrap()

export const fetchKeuanganTransaksi = (dispatch: AppDispatch, query?: Parameters<typeof fetchKeuanganTransaksiThunk>[0]) =>
  dispatch(fetchKeuanganTransaksiThunk(query)).unwrap()

export const fetchCmsAdminContent = (dispatch: AppDispatch) =>
  dispatch(fetchCmsAdminContentThunk()).unwrap()

export const fetchLogAuditRecords = (dispatch: AppDispatch, query?: Parameters<typeof fetchLogAuditLogsThunk>[0]) =>
  dispatch(fetchLogAuditLogsThunk(query)).unwrap()
