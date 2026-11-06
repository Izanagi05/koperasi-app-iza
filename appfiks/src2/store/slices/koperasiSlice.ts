import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LogAuditLog, CashTransaksi, Pinjaman, Anggota, SimpananTransaksi } from '../../types'

export interface CooperativeState {
  members: Anggota[]
  savings: SimpananTransaksi[]
  loans: Pinjaman[]
  cashTransactions: CashTransaksi[]
  auditLogs: LogAuditLog[]
}

const initialState: CooperativeState = {
  members: [],
  savings: [],
  loans: [],
  cashTransactions: [],
  auditLogs: [],
}

interface LogAuditPayload {
  audit: LogAuditLog
}

const koperasiSlice = createSlice({
  name: 'koperasi',
  initialState,
  reducers: {
    memberRegistered(state, action: PayloadAction<{ member: Anggota } & LogAuditPayload>) {
      state.members.unshift(action.payload.member)
      state.auditLogs.unshift(action.payload.audit)
    },

    memberUpdated(state, action: PayloadAction<{ member: Anggota } & LogAuditPayload>) {
      const index = state.members.findIndex((item) => item.id === action.payload.member.id)
      if (index >= 0) state.members[index] = action.payload.member
      state.auditLogs.unshift(action.payload.audit)
    },

    memberVerificationCompleted(
      state,
      action: PayloadAction<{ memberId: string; verifiedAt: string; verifiedBy: string } & LogAuditPayload>,
    ) {
      const anggota = state.members.find((item) => item.id === action.payload.memberId)
      if (anggota) {
        anggota.status = 'PAYMENT_PENDING'
        anggota.verifiedAt = action.payload.verifiedAt
        anggota.verifiedBy = action.payload.verifiedBy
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
        savings: SimpananTransaksi
        cash: CashTransaksi
      } & LogAuditPayload>,
    ) {
      const anggota = state.members.find((item) => item.id === action.payload.memberId)
      // Defend the money-changing reducer against duplicate dispatches/stale UI closures.
      if (!anggota || anggota.status !== 'PAYMENT_PENDING' || anggota.simpananPokokPaid) return
      anggota.status = 'ACTIVE'
      anggota.memberNumber = action.payload.memberNumber
      anggota.simpananPokokPaid = true
      anggota.simpananPokokPaidAt = action.payload.date
      anggota.simpananPokokReceiptNumber = action.payload.receiptNumber
      anggota.activatedAt = action.payload.date
      state.savings.unshift(action.payload.savings)
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    mandatorySavingsDeposited(
      state,
      action: PayloadAction<{ savings: SimpananTransaksi; cash: CashTransaksi } & LogAuditPayload>,
    ) {
      state.savings.unshift(action.payload.savings)
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanSubmitted(state, action: PayloadAction<{ loan: Pinjaman } & LogAuditPayload>) {
      state.loans.unshift(action.payload.loan)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanReviewed(
      state,
      action: PayloadAction<{ loanId: string; date: string; actor: string } & LogAuditPayload>,
    ) {
      const pinjaman = state.loans.find((item) => item.id === action.payload.loanId)
      if (pinjaman) {
        pinjaman.status = 'UNDER_REVIEW'
        pinjaman.reviewedAt = action.payload.date
        pinjaman.reviewedBy = action.payload.actor
      }
      state.auditLogs.unshift(action.payload.audit)
    },

    loanApproved(
      state,
      action: PayloadAction<{ loanId: string; date: string; actor: string } & LogAuditPayload>,
    ) {
      const pinjaman = state.loans.find((item) => item.id === action.payload.loanId)
      if (pinjaman) {
        pinjaman.status = 'APPROVED'
        pinjaman.approvedAt = action.payload.date
        pinjaman.approvedBy = action.payload.actor
      }
      state.auditLogs.unshift(action.payload.audit)
    },

    loanDisbursed(
      state,
      action: PayloadAction<{
        loanId: string
        date: string
        actor: string
        cashEntries: CashTransaksi[]
      } & LogAuditPayload>,
    ) {
      const pinjaman = state.loans.find((item) => item.id === action.payload.loanId)
      if (!pinjaman || pinjaman.status !== 'APPROVED') return
      pinjaman.status = 'ACTIVE'
      pinjaman.disbursedAt = action.payload.date
      pinjaman.disbursedBy = action.payload.actor
      pinjaman.periods = pinjaman.periods.map((period, index) =>
        index === 0
          ? { ...period, adminFeePaid: true, adminFeePaidAt: action.payload.date }
          : period,
      )
      state.cashTransactions.unshift(...action.payload.cashEntries)
      state.auditLogs.unshift(action.payload.audit)
    },

    installmentPaid(
      state,
      action: PayloadAction<{ updatedLoan: Pinjaman; cash: CashTransaksi } & LogAuditPayload>,
    ) {
      const index = state.loans.findIndex((item) => item.id === action.payload.updatedLoan.id)
      if (index < 0) return
      const currentPinjaman = state.loans[index]
      const newlyPaid = action.payload.updatedLoan.installments.some((candidate) =>
        candidate.status === 'PAID' &&
        currentPinjaman.installments.some((current) => current.id === candidate.id && current.status !== 'PAID'),
      )
      if (!newlyPaid || !['ACTIVE', 'EXTENDED'].includes(currentPinjaman.status)) return
      state.loans[index] = action.payload.updatedLoan
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    loanExtended(
      state,
      action: PayloadAction<{ updatedLoan: Pinjaman; cash: CashTransaksi } & LogAuditPayload>,
    ) {
      const index = state.loans.findIndex((item) => item.id === action.payload.updatedLoan.id)
      if (index < 0) return
      const currentPinjaman = state.loans[index]
      if (
        !['ACTIVE', 'EXTENDED'].includes(currentPinjaman.status) ||
        currentPinjaman.remainingBalance <= 0 ||
        action.payload.updatedLoan.periods.length !== currentPinjaman.periods.length + 1
      ) return
      state.loans[index] = action.payload.updatedLoan
      state.cashTransactions.unshift(action.payload.cash)
      state.auditLogs.unshift(action.payload.audit)
    },

    cashTransactionAdded(state, action: PayloadAction<{ transaction: CashTransaksi } & LogAuditPayload>) {
      state.cashTransactions.unshift(action.payload.transaction)
      state.auditLogs.unshift(action.payload.audit)
    },

    auditRecorded(state, action: PayloadAction<LogAuditLog>) {
      state.auditLogs.unshift(action.payload)
    },
  },
})

export const koperasiActions = koperasiSlice.actions
export default koperasiSlice.reducer
