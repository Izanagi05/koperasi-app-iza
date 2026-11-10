// Financial & Loan Calculation Engine
// Strictly follows PRD.md & architecture.md:
// - Loan Admin Fee: Rp30.000 per 3-month period
// - ZERO PENALTY: No fines / denda whatsoever. If unpaid after period, period is extended.

import type { InstallmentSchedule, Pinjaman, PinjamanPeriod } from "@/types"
import { COOPERATIVE_RULES } from "../config/constants/rules"
// import { Loan, LoanPeriod },  from '../types/index'

/**
 * Menghitung cicilan pokok bulanan (integer Rupiah)
 */
export function calculateMonthlyInstallment(principal: number, tenorMonths: number): number {
  if (tenorMonths <= 0) return 0
  return Math.ceil(principal / tenorMonths)
}

/**
 * Menghitung total biaya administrasi berdasarkan jumlah periode 3 bulanan
 */
export function calculateTotalAdminFees(tenorMonths: number): number {
  const numberOfPeriods = Math.ceil(tenorMonths / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS)
  return numberOfPeriods * COOPERATIVE_RULES.LOAN_ADMIN_FEE
}

/**
 * Menghitung total periode 3-bulanan untuk tenor tertentu
 */
export function calculateTotalPeriods(tenorMonths: number): number {
  return Math.max(1, Math.ceil(tenorMonths / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS))
}

/**
 * Format angka ke format mata uang Rupiah Indonesia
 */
export function formatCurrency(amount: number): string {
  return `Rp ${amount?.toLocaleString('id-ID')}`
}

/**
 * Membuat jadwal periode 3 bulanan untuk pinjaman
 */
export function generatePinjamanPeriods(startDateStr: string, tenorMonths: number): PinjamanPeriod[] {
  const periods: PinjamanPeriod[] = []
  const numberOfPeriods = Math.max(1, Math.ceil(tenorMonths / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS))

  let currentStart = new Date(startDateStr)

  for (let i = 1; i <= numberOfPeriods; i++) {
    const currentEnd = new Date(currentStart)
    currentEnd.setMonth(currentEnd.getMonth() + COOPERATIVE_RULES.LOAN_PERIOD_MONTHS)

    periods.push({
      id: `PER-${Date.now()}-${i}`,
      periodNumber: i,
      startDate: currentStart.toISOString().split('T')[0],
      endDate: currentEnd.toISOString().split('T')[0],
      adminFee: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
      adminFeePaid: i === 1, // Periode pertama dibayar saat pencairan
      adminFeePaidAt: i === 1 ? currentStart.toISOString().split('T')[0] : undefined,
      status: i === 1 ? 'ACTIVE' : 'ACTIVE',
      notes: `Periode ${i} (Bulan ${(i - 1) * 3 + 1} - ${i * 3})`,
    })

    currentStart = new Date(currentEnd)
  }

  return periods
}

/**
 * Membuat jadwal cicilan bulanan
 */
export function generateInstallments(
  startDateStr: string,
  principal: number,
  tenorMonths: number
): InstallmentSchedule[] {
  const installments: InstallmentSchedule[] = []
  const monthlyAmount = calculateMonthlyInstallment(principal, tenorMonths)
  const startDate = new Date(startDateStr)

  for (let m = 1; m <= tenorMonths; m++) {
    const dueDate = new Date(startDate)
    dueDate.setMonth(dueDate.getMonth() + m)

    const periodNumber = Math.ceil(m / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS)

    installments.push({
      id: `INS-${Date.now()}-${m}`,
      monthNumber: m,
      periodNumber,
      dueDate: dueDate.toISOString().split('T')[0],
      amount: monthlyAmount,
      paidAmount: 0,
      status: 'UPCOMING',
    })
  }

  return installments
}

/**
 * Eksekusi Perpanjangan Periode Pinjaman (Loan Extension)
 * Sesuai aturan: Tidak ada denda keterlambatan.
 * Menambahkan periode baru 3 bulan dengan biaya administrasi Rp30.000.
 */
export function executePinjamanPeriodExtension(pinjaman: Pinjaman, actorName: string): {
  updatedLoan: Pinjaman
  newAdminFeeAmount: number
  auditDescription: string
} {
  const nextPeriodNumber = pinjaman.periods.length + 1
  const lastPeriod = pinjaman.periods[pinjaman.periods.length - 1]

  const newStartDate = lastPeriod ? new Date(lastPeriod.endDate) : new Date()
  const newEndDate = new Date(newStartDate)
  newEndDate.setMonth(newEndDate.getMonth() + COOPERATIVE_RULES.LOAN_PERIOD_MONTHS)

  const newPeriod: PinjamanPeriod = {
    id: `PER-${Date.now()}-${nextPeriodNumber}`,
    periodNumber: nextPeriodNumber,
    startDate: newStartDate.toISOString().split('T')[0],
    endDate: newEndDate.toISOString().split('T')[0],
    adminFee: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    adminFeePaid: true, // Dicatat oleh Bendahara
    adminFeePaidAt: new Date().toISOString().split('T')[0],
    status: 'ACTIVE',
    notes: `Perpanjangan Periode ${nextPeriodNumber} (Bulan ${(nextPeriodNumber - 1) * 3 + 1} - ${nextPeriodNumber * 3}). Biaya Admin Rp30.000 dicatat (Nihil Denda).`,
  }

  const updatedPeriods = pinjaman.periods.map((p, idx) =>
    idx === pinjaman.periods.length - 1 ? { ...p, status: 'EXTENDED' as const } : p
  )
  updatedPeriods.push(newPeriod)

  const updatedPinjaman: Pinjaman = {
    ...pinjaman,
    status: 'EXTENDED',
    totalAdminFees: pinjaman.totalAdminFees + COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    totalRepayment: pinjaman.totalRepayment + COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    periods: updatedPeriods,
  }

  const logAuditDescription = `Perpanjangan periode pinjaman ${pinjaman.loanNumber} ke Periode ${nextPeriodNumber} oleh ${actorName}. Biaya administrasi Rp30.000 dicatat (tanpa denda/penalty). Sisa pokok: Rp${pinjaman.remainingBalance.toLocaleString('id-ID')}`

  return {
    updatedLoan: updatedPinjaman,
    newAdminFeeAmount: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    auditDescription: logAuditDescription,
  }
}
