import type { RootState } from './index'

export const selectCurrentPengguna = (state: RootState) => state.autentikasi.currentUser
export const selectCurrentRole = (state: RootState) => state.autentikasi.currentRole
export const selectAnggota = (state: RootState) => state.anggota.allItems
export const selectSimpanan = (state: RootState) => state.simpanan.allItems
export const selectPinjaman = (state: RootState) => state.pinjaman.allItems
export const selectCashTransaksi = (state: RootState) => state.keuangan.cashTransactions
export const selectLogAuditLogs = (state: RootState) => state.logAudit.records

export const selectAnggotaSimpananSummary = (anggotaId: string) => (state: RootState) => {
  const entries = state.simpanan.allItems.filter((item) => item.memberId === anggotaId)
  const pokok = entries.filter((item) => item.type === 'POKOK').reduce((sum, item) => sum + item.amount, 0)
  const wajib = entries.filter((item) => item.type === 'WAJIB').reduce((sum, item) => sum + item.amount, 0)
  return { pokok, wajib, total: pokok + wajib }
}

export const selectCooperativeFinancialOverview = (state: RootState) =>
  state.keuangan.overview ?? {
    totalAset: 0,
    totalSimpanan: 0,
    totalPiutang: 0,
    saldoKas: 0,
    pendapatanAdmin: 0,
    activeMembersCount: 0,
    activeLoansCount: 0,
  }
