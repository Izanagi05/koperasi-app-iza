import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LogAuditTrailRecord } from '../../types/cooperative-modules'
import { logAuditApi } from '../../services/api/logAuditApi'

interface LogAuditState {
  records: LogAuditTrailRecord[]
  loading: boolean
  loaded: boolean
  error: string | null
}

export const fetchLogAuditLogs = createAsyncThunk<
  LogAuditTrailRecord[],
  Parameters<typeof logAuditApi.list>[0] | void,
  { rejectValue: string }
>('logAudit/fetchAuditLogs', async (query, { rejectWithValue }) => {
  try {
    return await logAuditApi.list(query || undefined)
  } catch (error: unknown) {
    return rejectWithValue(
      error instanceof Error ? error.message : 'Gagal mengambil log audit.',
    )
  }
})

const initialState: LogAuditState = {
  records: [],
  loading: false,
  loaded: false,
  error: null,
}

const logAuditSlice = createSlice({
  name: 'logAudit',
  initialState,
  reducers: {
    recordsLoaded(state, action: PayloadAction<LogAuditTrailRecord[]>) { state.records = action.payload; state.loaded = true; state.error = null },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLogAuditLogs.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchLogAuditLogs.fulfilled, (state, action) => {
        state.records = action.payload
        state.loading = false
        state.loaded = true
      })
      .addCase(fetchLogAuditLogs.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? action.error.message ?? 'Gagal mengambil log audit.'
      })
  },
})

export const logAuditActions = logAuditSlice.actions
export default logAuditSlice.reducer
