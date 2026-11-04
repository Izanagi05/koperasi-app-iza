import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AccountingAccount, AccountingPeriod, GeneralJournal, TrialBalanceRow } from '../../types/cooperative-modules'
import type { BalanceSheet, ProfitAndLossStatement } from '../../types/cooperative-reports'
import { SEED_ACCOUNTS, SEED_JOURNALS, SEED_PERIODS } from '../../data/seedLedger'

export interface AccountingState {
  periods: AccountingPeriod[]
  accounts: AccountingAccount[]
  journals: GeneralJournal[]
  selectedJournal: GeneralJournal | null
  trialBalance: { asOfDate: string; rows: TrialBalanceRow[]; totalDebit: number; totalCredit: number } | null
  profitAndLoss: ProfitAndLossStatement | null
  balanceSheet: BalanceSheet | null
  loading: boolean
  error: string | null
}

const initialState: AccountingState = {
  periods: SEED_PERIODS, accounts: SEED_ACCOUNTS, journals: SEED_JOURNALS, selectedJournal: null, trialBalance: null,
  profitAndLoss: null, balanceSheet: null, loading: false, error: null,
}

const accountingSlice = createSlice({
  name: 'accounting',
  initialState,
  reducers: {
    periodsLoaded(state, action: PayloadAction<AccountingPeriod[]>) { state.periods = action.payload; state.error = null },
    periodSaved(state, action: PayloadAction<AccountingPeriod>) {
      const index = state.periods.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.periods.unshift(action.payload)
      else state.periods[index] = action.payload
    },
    accountsLoaded(state, action: PayloadAction<AccountingAccount[]>) { state.accounts = action.payload; state.error = null },
    accountSaved(state, action: PayloadAction<AccountingAccount>) {
      const index = state.accounts.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.accounts.unshift(action.payload)
      else state.accounts[index] = action.payload
    },
    journalsLoaded(state, action: PayloadAction<GeneralJournal[]>) { state.journals = action.payload; state.error = null },
    journalSaved(state, action: PayloadAction<GeneralJournal>) {
      const index = state.journals.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.journals.unshift(action.payload)
      else state.journals[index] = action.payload
      if (state.selectedJournal?.id === action.payload.id) state.selectedJournal = action.payload
    },
    selectedJournalSet(state, action: PayloadAction<GeneralJournal | null>) { state.selectedJournal = action.payload },
    trialBalanceLoaded(state, action: PayloadAction<AccountingState['trialBalance']>) { state.trialBalance = action.payload; state.error = null },
    profitAndLossLoaded(state, action: PayloadAction<ProfitAndLossStatement | null>) { state.profitAndLoss = action.payload; state.error = null },
    balanceSheetLoaded(state, action: PayloadAction<BalanceSheet | null>) { state.balanceSheet = action.payload; state.error = null },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const accountingActions = accountingSlice.actions
export default accountingSlice.reducer
