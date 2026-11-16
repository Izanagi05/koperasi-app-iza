import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  PinjamanApprovalStep,
  PinjamanProduct,
  PinjamanRule,
  AnggotaDocument,
  AnggotaStatusHistory,
  KeanggotaanVerificationRecord,
  SimpananRule,
} from '../../types/cooperative-modules'
import type { SimpananTypeMaster } from '../../types/cooperative-extra'
import { masterApi, type SavePinjamanApprovalStepDto, type SaveSimpananTypeDto } from '../../services/api/masterApi'

type MasterThunkConfig = { rejectValue: string }

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Gagal memproses data master.'

export const fetchSimpananTypes = createAsyncThunk<
  SimpananTypeMaster[],
  { force?: boolean } | void,
  MasterThunkConfig
>(
  'referensi/fetchSavingsTypes',
  async (_, { rejectWithValue }) => {
    try { return await masterApi.savingsTypes() }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
  {
    condition: (arg, { getState }) => {
      if (arg && typeof arg === 'object' && arg.force) return true;
      const state = getState() as { referensi?: MasterState };
      if (state.referensi && state.referensi.savingsTypes.length > 0) {
        return false;
      }
      return true;
    },
  },
)

export const saveSimpananType = createAsyncThunk<SimpananTypeMaster, SaveSimpananTypeDto, MasterThunkConfig>(
  'referensi/saveSavingsType',
  async (data, { rejectWithValue }) => {
    try { return await masterApi.saveSavingsType(data) }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export const fetchPinjamanApprovalSteps = createAsyncThunk<
  PinjamanApprovalStep[],
  { force?: boolean } | void,
  MasterThunkConfig
>(
  'referensi/fetchLoanApprovalSteps',
  async (_, { rejectWithValue }) => {
    try { return await masterApi.loanApprovalSteps() }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
  {
    condition: (arg, { getState }) => {
      if (arg && typeof arg === 'object' && arg.force) return true;
      const state = getState() as { referensi?: MasterState };
      if (state.referensi && state.referensi.approvalSteps.length > 0) {
        return false;
      }
      return true;
    },
  },
)

export const savePinjamanApprovalStep = createAsyncThunk<PinjamanApprovalStep, SavePinjamanApprovalStepDto, MasterThunkConfig>(
  'referensi/saveLoanApprovalStep',
  async (data, { rejectWithValue }) => {
    try { return await masterApi.saveLoanApprovalStep(data) }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export interface MasterState {
  savingsTypes: SimpananTypeMaster[]
  savingsRules: SimpananRule[]
  loanProducts: PinjamanProduct[]
  loanRules: PinjamanRule[]
  approvalSteps: PinjamanApprovalStep[]
  memberDocuments: AnggotaDocument[]
  verifications: KeanggotaanVerificationRecord[]
  statusHistory: AnggotaStatusHistory[]
  error: string | null
}

const initialState: MasterState = {
  savingsTypes: [],
  savingsRules: [],
  loanProducts: [],
  loanRules: [],
  approvalSteps: [],
  memberDocuments: [],
  verifications: [],
  statusHistory: [],
  error: null,
}

const upsert = <T extends { id: string }>(list: T[], item: T) => {
  const index = list.findIndex((x) => x.id === item.id)
  if (index < 0) list.unshift(item)
  else list[index] = item
}

const referensiSlice = createSlice({
  name: 'referensi',
  initialState,
  reducers: {
    savingsTypeSaved(state, action: PayloadAction<SimpananTypeMaster>) { upsert(state.savingsTypes, action.payload) },
    savingsRuleSaved(state, action: PayloadAction<SimpananRule>) { upsert(state.savingsRules, action.payload) },
    loanProductSaved(state, action: PayloadAction<PinjamanProduct>) { upsert(state.loanProducts, action.payload) },
    loanRuleSaved(state, action: PayloadAction<PinjamanRule>) { upsert(state.loanRules, action.payload) },
    approvalStepSaved(state, action: PayloadAction<PinjamanApprovalStep>) { upsert(state.approvalSteps, action.payload) },
    memberDocumentSaved(state, action: PayloadAction<AnggotaDocument>) { upsert(state.memberDocuments, action.payload) },
    verificationSaved(state, action: PayloadAction<KeanggotaanVerificationRecord>) { upsert(state.verifications, action.payload) },
    statusHistoryAdded(state, action: PayloadAction<AnggotaStatusHistory>) { state.statusHistory.unshift(action.payload) },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSimpananTypes.fulfilled, (state, action) => { state.savingsTypes = action.payload })
      .addCase(saveSimpananType.fulfilled, (state, action) => { upsert(state.savingsTypes, action.payload) })
      .addCase(fetchPinjamanApprovalSteps.fulfilled, (state, action) => { state.approvalSteps = action.payload })
      .addCase(savePinjamanApprovalStep.fulfilled, (state, action) => { upsert(state.approvalSteps, action.payload) })
      .addMatcher(
        (action) => action.type.startsWith('referensi/') && action.type.endsWith('/rejected'),
        (state, action: PayloadAction<string>) => { state.error = action.payload ?? 'Gagal memproses data master.' },
      )
  },
})

export const referensiActions = referensiSlice.actions
export default referensiSlice.reducer
