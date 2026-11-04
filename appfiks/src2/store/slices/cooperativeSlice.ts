import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuditLog, CashTransaction, Loan, Member, SavingsTransaction } from '../../types'
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CASH,
  INITIAL_LOANS,
  INITIAL_MEMBERS,
  INITIAL_SAVINGS,
} from '../../data/mockData'

export interface CooperativeState {
  members: Member[]
  savings: SavingsTransaction[]
  loans: Loan[]
  cashTransactions: CashTransaction[]
  auditLogs: AuditLog[]
}

const initialState: CooperativeState = {
  members: INITIAL_MEMBERS,
  savings: INITIAL_SAVINGS,
  loans: INITIAL_LOANS,
  cashTransactions: INITIAL_CASH,
  auditLogs: INITIAL_AUDIT_LOGS,
}

interface AuditPayload {
  audit: AuditLog
}

const cooperativeSlice = createSlice({
  name: 'cooperative',
  initialState,
  reducers: {
    memberRegistered(state, action: PayloadAction<{ member: Member } & AuditPayload>) {
      state.members.unshift(action.payload.member)
      state.auditLogs.unshift(action.payload.audit)
    },

    memberUpdated(state, action: PayloadAction<{ member: Member } & AuditPayload>) {
      const index = state.members.findIndex((item) => item.id === action.payload.member.id)
      if (index >= 0) state.members[index] = action.payload.member
      state.auditLogs.unshift(action.payload.audit)
    },

    memberVerificationCompleted(
      state,
      action: PayloadAction<{ memberId: string; verifiedAt: string; verifiedBy: string } & AuditPayload>,
    ) {
      const member = state.members.find((item) => item.id === action.payload.memberId)
      if (member) {
        member.status = 'PAYMENT_PENDING'
        member.verifiedAt = action.payload.verifiedAt
        member.verifiedBy = action.payload.verifiedBy
      }
      state.auditLogs.unshift(action.payload.audit)
    },

    basicSavingsPaid(
      state,
      action: PayloadAction<{
        memberId: string
        receiptNumber: string
        date: string
        memberNumber: string
        savings: SavingsTransaction
        cash: CashTransaction
      } & AuditPayload>,
    ) {
      const member = state.members.find((item) => item.id === action.payload.memberId)
      // Defend the money-changing reducer against duplicate dispatches/stale UI closures.
      if (!member || member.status !== 'PAYMENT_PENDING' || member.simpananPokokPaid) return
      member.status = 'ACTIVE'
      member.memberNumber = action.payload.memberNumber
      member.simpananPokokPaid = true
      member.simpananPokokPaidAt = action.payload.date
      member.simpananPokokReceiptNumber = action.payload.receiptNumber
      member.activatedAt = action.payload.date
      state.savings.unshift(action.payload.savings)
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    mandatorySavingsDeposited(
      state,
      action: PayloadAction<{ savings: SavingsTransaction; cash: CashTransaction } & AuditPayload>,
    ) {
      state.savings.unshift(action.payload.savings)
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanSubmitted(state, action: PayloadAction<{ loan: Loan } & AuditPayload>) {
      state.loans.unshift(action.payload.loan)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanReviewed(
      state,
      action: PayloadAction<{ loanId: string; date: string; actor: string } & AuditPayload>,
    ) {
      const loan = state.loans.find((item) => item.id === action.payload.loanId)
      if (loan) {
        loan.status = 'UNDER_REVIEW'
        loan.reviewedAt = action.payload.date
        loan.reviewedBy = action.payload.actor
      }
      state.auditLogs.unshift(action.payload.audit)
    },

    loanApproved(
      state,
      action: PayloadAction<{ loanId: string; date: string; actor: string } & AuditPayload>,
    ) {
      const loan = state.loans.find((item) => item.id === action.payload.loanId)
      if (loan) {
        loan.status = 'APPROVED'
        loan.approvedAt = action.payload.date
        loan.approvedBy = action.payload.actor
      }
      state.auditLogs.unshift(action.payload.audit)
    },

    loanDisbursed(
      state,
      action: PayloadAction<{
        loanId: string
        date: string
        actor: string
        cashEntries: CashTransaction[]
      } & AuditPayload>,
    ) {
      const loan = state.loans.find((item) => item.id === action.payload.loanId)
      if (!loan || loan.status !== 'APPROVED') return
      loan.status = 'ACTIVE'
      loan.disbursedAt = action.payload.date
      loan.disbursedBy = action.payload.actor
      loan.periods = loan.periods.map((period, index) =>
        index === 0
          ? { ...period, adminFeePaid: true, adminFeePaidAt: action.payload.date }
          : period,
      )
      state.cashTransactions.unshift(...action.payload.cashEntries)
      state.auditLogs.unshift(action.payload.audit)
    },

    installmentPaid(
      state,
      action: PayloadAction<{ updatedLoan: Loan; cash: CashTransaction } & AuditPayload>,
    ) {
      const index = state.loans.findIndex((item) => item.id === action.payload.updatedLoan.id)
      if (index < 0) return
      const currentLoan = state.loans[index]
      const newlyPaid = action.payload.updatedLoan.installments.some((candidate) =>
        candidate.status === 'PAID' &&
        currentLoan.installments.some((current) => current.id === candidate.id && current.status !== 'PAID'),
      )
      if (!newlyPaid || !['ACTIVE', 'EXTENDED'].includes(currentLoan.status)) return
      state.loans[index] = action.payload.updatedLoan
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanExtended(
      state,
      action: PayloadAction<{ updatedLoan: Loan; cash: CashTransaction } & AuditPayload>,
    ) {
      const index = state.loans.findIndex((item) => item.id === action.payload.updatedLoan.id)
      if (index < 0) return
      const currentLoan = state.loans[index]
      if (
        !['ACTIVE', 'EXTENDED'].includes(currentLoan.status) ||
        currentLoan.remainingBalance <= 0 ||
        action.payload.updatedLoan.periods.length !== currentLoan.periods.length + 1
      ) return
      state.loans[index] = action.payload.updatedLoan
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    cashTransactionAdded(state, action: PayloadAction<{ transaction: CashTransaction } & AuditPayload>) {
      state.cashTransactions.unshift(action.payload.transaction)
      state.auditLogs.unshift(action.payload.audit)
    },

    auditRecorded(state, action: PayloadAction<AuditLog>) {
      state.auditLogs.unshift(action.payload)
    },
  },
})

export const cooperativeActions = cooperativeSlice.actions
export default cooperativeSlice.reducer
