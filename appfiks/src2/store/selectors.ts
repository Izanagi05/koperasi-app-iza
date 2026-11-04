import type { RootState } from './index'

export const selectCurrentUser = (state: RootState) => state.auth.currentUser
export const selectCurrentRole = (state: RootState) => state.auth.currentRole
export const selectMembers = (state: RootState) => state.cooperative.members
export const selectSavings = (state: RootState) => state.cooperative.savings
export const selectLoans = (state: RootState) => state.cooperative.loans
export const selectCashTransactions = (state: RootState) => state.cooperative.cashTransactions
export const selectAuditLogs = (state: RootState) => state.cooperative.auditLogs

export const selectMemberSavingsSummary = (memberId: string) => (state: RootState) => {
  const entries = state.cooperative.savings.filter((item) => item.memberId === memberId)
  const pokok = entries.filter((item) => item.type === 'POKOK').reduce((sum, item) => sum + item.amount, 0)
  const wajib = entries.filter((item) => item.type === 'WAJIB').reduce((sum, item) => sum + item.amount, 0)
  return { pokok, wajib, total: pokok + wajib }
}

export const selectCooperativeFinancialOverview = (state: RootState) => {
  const { savings, loans, cashTransactions, members } = state.cooperative
  const totalSimpanan = savings.reduce((sum, item) => sum + item.amount, 0)
  const totalPiutang = loans
    .filter((item) => item.status === 'ACTIVE' || item.status === 'EXTENDED')
    .reduce((sum, item) => sum + item.remainingBalance, 0)
  const totalIncome = cashTransactions.filter((item) => item.type === 'INCOME').reduce((sum, item) => sum + item.amount, 0)
  const totalExpense = cashTransactions.filter((item) => item.type === 'EXPENSE').reduce((sum, item) => sum + item.amount, 0)
  const saldoKas = totalIncome - totalExpense
  const pendapatanAdmin = cashTransactions
    .filter((item) => item.category === 'BIAYA_ADMIN_PINJAMAN')
    .reduce((sum, item) => sum + item.amount, 0)
  return {
    totalAset: saldoKas + totalPiutang,
    totalSimpanan,
    totalPiutang,
    saldoKas,
    pendapatanAdmin,
    activeMembersCount: members.filter((item) => item.status === 'ACTIVE').length,
    activeLoansCount: loans.filter((item) => item.status === 'ACTIVE' || item.status === 'EXTENDED').length,
  }
}
