import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  LoanApprovalStep,
  LoanProduct,
  LoanRule,
  MemberDocument,
  MemberStatusHistory,
  MembershipVerificationRecord,
  SavingsRule,
} from '../../types/cooperative-modules'
import type { SavingsTypeMaster } from '../../types/cooperative-extra'
import {
  SEED_APPROVAL_STEPS, SEED_LOAN_PRODUCTS, SEED_LOAN_RULES, SEED_MEMBER_DOCUMENTS, SEED_SAVINGS_RULES,
  SEED_SAVINGS_TYPES, SEED_STATUS_HISTORY, SEED_VERIFICATIONS,
} from '../../data/seedMaster'

export interface MasterState {
  savingsTypes: SavingsTypeMaster[]
  savingsRules: SavingsRule[]
  loanProducts: LoanProduct[]
  loanRules: LoanRule[]
  approvalSteps: LoanApprovalStep[]
  memberDocuments: MemberDocument[]
  verifications: MembershipVerificationRecord[]
  statusHistory: MemberStatusHistory[]
}

const initialState: MasterState = {
  savingsTypes: SEED_SAVINGS_TYPES,
  savingsRules: SEED_SAVINGS_RULES,
  loanProducts: SEED_LOAN_PRODUCTS,
  loanRules: SEED_LOAN_RULES,
  approvalSteps: SEED_APPROVAL_STEPS,
  memberDocuments: SEED_MEMBER_DOCUMENTS,
  verifications: SEED_VERIFICATIONS,
  statusHistory: SEED_STATUS_HISTORY,
}

const upsert = <T extends { id: string }>(list: T[], item: T) => {
  const index = list.findIndex((x) => x.id === item.id)
  if (index < 0) list.unshift(item)
  else list[index] = item
}

const masterSlice = createSlice({
  name: 'master',
  initialState,
  reducers: {
    savingsTypeSaved(state, action: PayloadAction<SavingsTypeMaster>) { upsert(state.savingsTypes, action.payload) },
    savingsRuleSaved(state, action: PayloadAction<SavingsRule>) { upsert(state.savingsRules, action.payload) },
    loanProductSaved(state, action: PayloadAction<LoanProduct>) { upsert(state.loanProducts, action.payload) },
    loanRuleSaved(state, action: PayloadAction<LoanRule>) { upsert(state.loanRules, action.payload) },
    approvalStepSaved(state, action: PayloadAction<LoanApprovalStep>) { upsert(state.approvalSteps, action.payload) },
    memberDocumentSaved(state, action: PayloadAction<MemberDocument>) { upsert(state.memberDocuments, action.payload) },
    verificationSaved(state, action: PayloadAction<MembershipVerificationRecord>) { upsert(state.verifications, action.payload) },
    statusHistoryAdded(state, action: PayloadAction<MemberStatusHistory>) { state.statusHistory.unshift(action.payload) },
  },
})

export const masterActions = masterSlice.actions
export default masterSlice.reducer
