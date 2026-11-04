/**
 * Backwards-compatible app facade for existing screens.
 *
 * State lives in Redux Toolkit slices. This hook keeps the current component
 * API stable while dispatching synchronous slice actions (no thunks).
 */
import type { FC, ReactNode } from 'react'
import { Provider } from 'react-redux'
import type {
  AuditLog,
  CashTransaction,
  Loan,
  Member,
  SavingsTransaction,
  User,
  UserRole,
} from '../types'
import { authActions } from '../store/slices/authSlice'
import { cooperativeActions } from '../store/slices/cooperativeSlice'
import { store } from '../store'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import {
  selectCooperativeFinancialOverview,
  selectMemberSavingsSummary,
} from '../store/selectors'
import {
  createBasicSavingsPayment,
  createInstallmentPayment,
  createLoanApproval,
  createLoanApplication,
  createLoanDisbursement,
  createLoanExtension,
  createLoanReview,
  createMandatorySavingsDeposit,
  createManualCashTransaction,
  createMemberRegistration,
  createMemberVerification,
} from '../services/cooperativeService'

export interface AppContextType {
  currentUser: User
  switchRole: (role: UserRole) => void
  members: Member[]
  savings: SavingsTransaction[]
  loans: Loan[]
  cashTransactions: CashTransaction[]
  auditLogs: AuditLog[]
  loginWithCredentials: (login: string, pass: string) => Promise<UserRole | null>
  registerNewMember: (memberData: Omit<Member, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'>) => void
  verifyMemberPhysical: (memberId: string) => void
  paySimpananPokok: (memberId: string) => void
  depositSimpananWajib: (memberId: string, amount: number) => void
  submitLoanApplication: (loanData: { principalAmount: number; tenorMonths: number; purpose: string }) => void
  reviewLoan: (loanId: string) => void
  approveLoan: (loanId: string) => void
  disburseLoan: (loanId: string) => void
  payInstallment: (loanId: string, installmentId: string) => void
  extendLoan: (loanId: string) => void
  addCashTransaction: (data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>) => void
  getMemberSavingsSummary: (memberId: string) => { pokok: number; wajib: number; total: number }
  getCooperativeFinancialOverview: () => {
    totalAset: number
    totalSimpanan: number
    totalPiutang: number
    saldoKas: number
    pendapatanAdmin: number
    activeMembersCount: number
    activeLoansCount: number
  }
}

export const AppProvider: FC<{ children: ReactNode }> = ({ children }) => (
  <Provider store={store}>{children}</Provider>
)

export function useApp(): AppContextType {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.auth.currentUser)
  const currentRole = useAppSelector((state) => state.auth.currentRole)
  const members = useAppSelector((state) => state.cooperative.members)
  const savings = useAppSelector((state) => state.cooperative.savings)
  const loans = useAppSelector((state) => state.cooperative.loans)
  const cashTransactions = useAppSelector((state) => state.cooperative.cashTransactions)
  const auditLogs = useAppSelector((state) => state.cooperative.auditLogs)

  const switchRole = (role: UserRole) => dispatch(authActions.switchRole(role))

  const registerNewMember: AppContextType['registerNewMember'] = (memberData) => {
    const payload = createMemberRegistration(memberData, members.length, currentUser, currentRole)
    dispatch(cooperativeActions.memberRegistered(payload))
  }

  const verifyMemberPhysical = (memberId: string) => {
    const member = members.find((item) => item.id === memberId)
    if (!member) return
    const payload = createMemberVerification(member, currentUser, currentRole)
    dispatch(cooperativeActions.memberVerificationCompleted(payload))
  }

  const paySimpananPokok = (memberId: string) => {
    const member = members.find((item) => item.id === memberId)
    if (!member) return
    const payload = createBasicSavingsPayment(member, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.basicSavingsPaid(payload))
  }

  const depositSimpananWajib = (memberId: string, amount: number) => {
    const member = members.find((item) => item.id === memberId)
    if (!member) return
    const payload = createMandatorySavingsDeposit(member, amount, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.mandatorySavingsDeposited(payload))
  }

  const submitLoanApplication: AppContextType['submitLoanApplication'] = (loanData) => {
    const payload = createLoanApplication(loanData, loans, members, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.loanSubmitted(payload))
  }

  const reviewLoan = (loanId: string) => {
    const loan = loans.find((item) => item.id === loanId)
    if (!loan) return
    const payload = createLoanReview(loan, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.loanReviewed(payload))
  }

  const approveLoan = (loanId: string) => {
    const loan = loans.find((item) => item.id === loanId)
    if (!loan) return
    const payload = createLoanApproval(loan, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.loanApproved(payload))
  }

  const disburseLoan = (loanId: string) => {
    const loan = loans.find((item) => item.id === loanId)
    if (!loan) return
    const payload = createLoanDisbursement(loan, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.loanDisbursed(payload))
  }

  const payInstallment = (loanId: string, installmentId: string) => {
    const loan = loans.find((item) => item.id === loanId)
    if (!loan) return
    const payload = createInstallmentPayment(loan, installmentId, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.installmentPaid(payload))
  }

  const extendLoan = (loanId: string) => {
    const loan = loans.find((item) => item.id === loanId)
    if (!loan) return
    const payload = createLoanExtension(loan, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.loanExtended(payload))
  }

  const addCashTransaction = (
    data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>,
  ) => {
    const payload = createManualCashTransaction(data, currentUser, currentRole)
    if (payload) dispatch(cooperativeActions.cashTransactionAdded(payload))
  }

  const getMemberSavingsSummary = (memberId: string) => {
    const state = store.getState()
    return selectMemberSavingsSummary(memberId)(state)
  }

  const getCooperativeFinancialOverview = () => selectCooperativeFinancialOverview(store.getState())

  return {
    currentUser,
    switchRole,
    members,
    savings,
    loans,
    cashTransactions,
    auditLogs,
    registerNewMember,
    verifyMemberPhysical,
    paySimpananPokok,
    depositSimpananWajib,
    submitLoanApplication,
    reviewLoan,
    approveLoan,
    disburseLoan,
    payInstallment,
    extendLoan,
    addCashTransaction,
    getMemberSavingsSummary,
    getCooperativeFinancialOverview,
  }
}
