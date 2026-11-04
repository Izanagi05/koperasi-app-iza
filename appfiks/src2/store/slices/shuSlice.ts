import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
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
import type { MemberShuRow, ShuDistributionRow } from '../../types/cooperative-reports'
import {
  SEED_DISTRIBUTION_ROWS, SEED_MEMBER_SHU_ROWS, SEED_SHU_CALCULATIONS, SEED_SHU_COMPONENTS,
  SEED_SHU_DEDUCTION_RULES, SEED_SHU_PERIODS, SEED_SHU_RESULT, SEED_SHU_SCHEMES,
} from '../../data/seedShu'

export interface ShuState {
  schemes: ShuScheme[]
  components: ShuSchemeComponent[]
  periods: ShuPeriod[]
  calculations: ShuCalculation[]
  allocations: ShuAllocation[]
  recipients: ShuRecipient[]
  recipientComponents: ShuRecipientComponent[]
  deductions: ShuDeduction[]
  deductionRules: ShuDeductionRule[]
  payments: ShuPayment[]
  memberRows: MemberShuRow[]
  distributionRules: ShuDistributionRow[]
  loading: boolean
  error: string | null
}

const initialState: ShuState = {
  schemes: SEED_SHU_SCHEMES, components: SEED_SHU_COMPONENTS, periods: SEED_SHU_PERIODS,
  calculations: SEED_SHU_CALCULATIONS, allocations: SEED_SHU_RESULT.allocations, recipients: SEED_SHU_RESULT.recipients,
  recipientComponents: SEED_SHU_RESULT.recipientComponents, deductions: SEED_SHU_RESULT.deductions,
  deductionRules: SEED_SHU_DEDUCTION_RULES, payments: [], memberRows: SEED_MEMBER_SHU_ROWS,
  distributionRules: SEED_DISTRIBUTION_ROWS, loading: false, error: null,
}

const shuSlice = createSlice({
  name: 'shu',
  initialState,
  reducers: {
    schemesLoaded(state, action: PayloadAction<ShuScheme[]>) { state.schemes = action.payload; state.error = null },
    schemeSaved(state, action: PayloadAction<ShuScheme>) {
      const index = state.schemes.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.schemes.unshift(action.payload)
      else state.schemes[index] = action.payload
    },
    componentsLoaded(state, action: PayloadAction<ShuSchemeComponent[]>) { state.components = action.payload; state.error = null },
    componentSaved(state, action: PayloadAction<ShuSchemeComponent>) {
      const index = state.components.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.components.unshift(action.payload)
      else state.components[index] = action.payload
    },
    periodsLoaded(state, action: PayloadAction<ShuPeriod[]>) { state.periods = action.payload; state.error = null },
    calculationsLoaded(state, action: PayloadAction<ShuCalculation[]>) { state.calculations = action.payload; state.error = null },
    calculationSaved(state, action: PayloadAction<ShuCalculation>) {
      const index = state.calculations.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.calculations.unshift(action.payload)
      else state.calculations[index] = action.payload
    },
    allocationsLoaded(state, action: PayloadAction<ShuAllocation[]>) { state.allocations = action.payload; state.error = null },
    recipientsLoaded(state, action: PayloadAction<ShuRecipient[]>) { state.recipients = action.payload; state.error = null },
    recipientComponentsLoaded(state, action: PayloadAction<ShuRecipientComponent[]>) { state.recipientComponents = action.payload; state.error = null },
    deductionsLoaded(state, action: PayloadAction<ShuDeduction[]>) { state.deductions = action.payload; state.error = null },
    deductionRulesLoaded(state, action: PayloadAction<ShuDeductionRule[]>) { state.deductionRules = action.payload; state.error = null },
    paymentsLoaded(state, action: PayloadAction<ShuPayment[]>) { state.payments = action.payload; state.error = null },
    paymentSaved(state, action: PayloadAction<ShuPayment>) {
      const index = state.payments.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.payments.unshift(action.payload)
      else state.payments[index] = action.payload
    },
    memberRowsLoaded(state, action: PayloadAction<MemberShuRow[]>) { state.memberRows = action.payload; state.error = null },
    distributionRulesLoaded(state, action: PayloadAction<ShuDistributionRow[]>) { state.distributionRules = action.payload; state.error = null },
    periodSaved(state, action: PayloadAction<ShuPeriod>) {
      const index = state.periods.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.periods.unshift(action.payload)
      else state.periods[index] = action.payload
    },
    componentRemoved(state, action: PayloadAction<string>) {
      state.components = state.components.filter((c) => c.id !== action.payload && c.parentComponentId !== action.payload)
    },
    deductionRuleSaved(state, action: PayloadAction<ShuDeductionRule>) {
      const index = state.deductionRules.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.deductionRules.unshift(action.payload)
      else state.deductionRules[index] = action.payload
    },
    deductionSaved(state, action: PayloadAction<ShuDeduction>) {
      const index = state.deductions.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.deductions.unshift(action.payload)
      else state.deductions[index] = action.payload
    },
    recipientSaved(state, action: PayloadAction<ShuRecipient>) {
      const index = state.recipients.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.recipients.push(action.payload)
      else state.recipients[index] = action.payload
    },
    /** Menyimpan hasil mesin SHU (mengganti semua hasil milik perhitungan tersebut). */
    calculationResultStored(
      state,
      action: PayloadAction<{
        calculation: ShuCalculation
        allocations: ShuAllocation[]
        recipients: ShuRecipient[]
        recipientComponents: ShuRecipientComponent[]
        deductions: ShuDeduction[]
      }>,
    ) {
      const id = action.payload.calculation.id
      const recIds = new Set(state.recipients.filter((r) => r.calculationId === id).map((r) => r.id))
      state.allocations = state.allocations.filter((a) => a.calculationId !== id).concat(action.payload.allocations)
      state.recipients = state.recipients.filter((r) => r.calculationId !== id).concat(action.payload.recipients)
      state.recipientComponents = state.recipientComponents.filter((c) => !recIds.has(c.recipientResultId)).concat(action.payload.recipientComponents)
      state.deductions = state.deductions.filter((d) => !recIds.has(d.recipientResultId)).concat(action.payload.deductions)
      const index = state.calculations.findIndex((c) => c.id === id)
      if (index < 0) state.calculations.unshift(action.payload.calculation)
      else state.calculations[index] = action.payload.calculation
    },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const shuActions = shuSlice.actions
export default shuSlice.reducer
