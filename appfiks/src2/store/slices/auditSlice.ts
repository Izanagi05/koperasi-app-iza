import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuditTrailRecord } from '../../types/cooperative-modules'

interface AuditState {
  records: AuditTrailRecord[]
  loading: boolean
  error: string | null
}
const initialState: AuditState = { records: [], loading: false, error: null }

const auditSlice = createSlice({
  name: 'auditTrail',
  initialState,
  reducers: {
    recordsLoaded(state, action: PayloadAction<AuditTrailRecord[]>) { state.records = action.payload; state.error = null },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const auditActions = auditSlice.actions
export default auditSlice.reducer
