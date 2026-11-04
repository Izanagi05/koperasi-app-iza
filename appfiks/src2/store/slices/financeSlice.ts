import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CashBankAccount, FinanceTransaction, OperatingExpense } from '../../types/cooperative-modules'
import type { FinanceCategory } from '../../types/cooperative-extra'
import { SEED_CASH_ACCOUNTS, SEED_EXPENSES, SEED_FINANCE_CATEGORIES, SEED_FINANCE_TX } from '../../data/seedLedger'

export interface FinanceState {
  transactions: FinanceTransaction[]
  accounts: CashBankAccount[]
  expenses: OperatingExpense[]
  categories: FinanceCategory[]
  loading: boolean
  error: string | null
}

const initialState: FinanceState = {
  transactions: SEED_FINANCE_TX,
  accounts: SEED_CASH_ACCOUNTS,
  expenses: SEED_EXPENSES,
  categories: SEED_FINANCE_CATEGORIES,
  loading: false,
  error: null,
}

const financeSlice = createSlice({
  name: 'finance',
  initialState,
  reducers: {
    transactionsLoaded(state, action: PayloadAction<FinanceTransaction[]>) { state.transactions = action.payload; state.error = null },
    transactionSaved(state, action: PayloadAction<FinanceTransaction>) {
      const index = state.transactions.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.transactions.unshift(action.payload)
      else state.transactions[index] = action.payload
    },
    accountsLoaded(state, action: PayloadAction<CashBankAccount[]>) { state.accounts = action.payload; state.error = null },
    accountSaved(state, action: PayloadAction<CashBankAccount>) {
      const index = state.accounts.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.accounts.unshift(action.payload)
      else state.accounts[index] = action.payload
    },
    expensesLoaded(state, action: PayloadAction<OperatingExpense[]>) { state.expenses = action.payload; state.error = null },
    expenseSaved(state, action: PayloadAction<OperatingExpense>) {
      const index = state.expenses.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.expenses.unshift(action.payload)
      else state.expenses[index] = action.payload
    },
    categoriesLoaded(state, action: PayloadAction<FinanceCategory[]>) { state.categories = action.payload; state.error = null },
    categorySaved(state, action: PayloadAction<FinanceCategory>) {
      const index = state.categories.findIndex((item) => item.id === action.payload.id)
      if (index < 0) state.categories.unshift(action.payload)
      else state.categories[index] = action.payload
    },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload },
  },
})

export const financeActions = financeSlice.actions
export default financeSlice.reducer
