/**
 * Synchronous cooperative-domain service.
 *
 * It creates validated domain payloads for Redux reducers. It deliberately
 * does not perform network calls or dispatch actions, which keeps reducers
 * pure and leaves orchestration to components/service callers.
 */
import type {
  AuditLog,
  CashTransaction,
  Loan,
  Member,
  SavingsTransaction,
  User,
  UserRole,
} from '../types'
import { COOPERATIVE_RULES } from '../config/constants/rules'
import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
  executeLoanPeriodExtension,
  generateInstallments,
  generateLoanPeriods,
} from './loanCalculator'

const dateOnly = (): string => new Date().toISOString().slice(0, 10)
const uniqueId = (prefix: string): string => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

export function createAuditLog(
  user: User,
  role: UserRole,
  action: AuditLog['action'],
  module: AuditLog['module'],
  entityId: string,
  description: string,
): AuditLog {
  return {
    id: uniqueId('AUD'),
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    userName: user.name,
    userRole: role,
    action,
    module,
    entityId,
    description,
  }
}

export function createMemberRegistration(
  data: Omit<Member, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'>,
  memberCount: number,
  user: User,
  role: UserRole,
) {
  const sequence = memberCount + 1
  const id = `MEM-${String(sequence).padStart(3, '0')}`
  const member: Member = {
    ...data,
    id,
    memberNumber: `CALON-${new Date().getFullYear()}-${String(sequence).padStart(3, '0')}`,
    status: 'PENDING_VERIFICATION',
    registrationDate: dateOnly(),
    simpananPokokPaid: false,
  }
  return {
    member,
    audit: createAuditLog(user, role, 'CREATE', 'ANGGOTA', id, `Calon anggota baru terdaftar online: ${data.fullName}`),
  }
}

export function createMemberVerification(member: Member, user: User, role: UserRole) {
  const verifiedAt = dateOnly()
  return {
    memberId: member.id,
    verifiedAt,
    verifiedBy: user.name,
    audit: createAuditLog(
      user,
      role,
      'VERIFY',
      'ANGGOTA',
      member.id,
      `Verifikasi dokumen fisik calon anggota ${member.fullName} berhasil. Menunggu setoran Simpanan Pokok.`,
    ),
  }
}

export function createBasicSavingsPayment(member: Member, user: User, role: UserRole) {
  if (member.status !== 'PAYMENT_PENDING' || member.simpananPokokPaid) return null

  const date = dateOnly()
  const receiptNumber = `SP-${Date.now().toString().slice(-6)}`
  const amount = COOPERATIVE_RULES.BASIC_SAVINGS
  const savings: SavingsTransaction = {
    id: uniqueId('SAV'),
    referenceNumber: receiptNumber,
    memberId: member.id,
    memberName: member.fullName,
    type: 'POKOK',
    amount,
    transactionDate: date,
    recordedBy: user.name,
    notes: 'Pembayaran Simpanan Pokok Aktivasi Anggota',
  }
  const cash: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-IN-${receiptNumber}`,
    type: 'INCOME',
    category: 'SIMPANAN_POKOK',
    amount,
    date,
    description: `Setoran Simpanan Pokok Anggota ${member.fullName}`,
    relatedId: member.id,
    recordedBy: user.name,
  }
  return {
    memberId: member.id,
    receiptNumber,
    date,
    memberNumber: `AGT-${new Date().getFullYear()}-${member.id.replace('MEM-', '')}`,
    savings,
    cash,
    audit: createAuditLog(
      user,
      role,
      'UPDATE',
      'ANGGOTA',
      member.id,
      `Simpanan Pokok Rp${amount.toLocaleString('id-ID')} dibayar. Akun ${member.fullName} resmi AKTIF.`,
    ),
  }
}

export function createMandatorySavingsDeposit(
  member: Member,
  amount: number,
  user: User,
  role: UserRole,
) {
  if (
    member.status !== 'ACTIVE' ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount % COOPERATIVE_RULES.MONTHLY_SAVINGS !== 0
  ) return null

  const date = dateOnly()
  const receiptNumber = `SW-${Date.now().toString().slice(-6)}`
  const savings: SavingsTransaction = {
    id: uniqueId('SAV'),
    referenceNumber: receiptNumber,
    memberId: member.id,
    memberName: member.fullName,
    type: 'WAJIB',
    amount,
    transactionDate: date,
    recordedBy: user.name,
    notes: `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')}`,
  }
  const cash: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-IN-${receiptNumber}`,
    type: 'INCOME',
    category: 'SIMPANAN_WAJIB',
    amount,
    date,
    description: `Setoran Simpanan Wajib ${member.fullName}`,
    relatedId: member.id,
    recordedBy: user.name,
  }
  return {
    savings,
    cash,
    audit: createAuditLog(
      user,
      role,
      'CREATE',
      'SIMPANAN',
      member.id,
      `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')} untuk ${member.fullName}.`,
    ),
  }
}

export function createLoanApplication(
  loanData: { principalAmount: number; tenorMonths: number; purpose: string },
  loans: Loan[],
  members: Member[],
  user: User,
  role: UserRole,
) {
  const { principalAmount, tenorMonths, purpose } = loanData
  if (
    !Number.isFinite(principalAmount) ||
    principalAmount < COOPERATIVE_RULES.MIN_LOAN_AMOUNT ||
    principalAmount > COOPERATIVE_RULES.MAX_LOAN_AMOUNT ||
    !COOPERATIVE_RULES.AVAILABLE_TENORS.some((tenor) => tenor === tenorMonths) ||
    !purpose.trim()
  ) return null

  const loanNumber = `PJM-${new Date().getFullYear()}-${String(loans.length + 1).padStart(3, '0')}`
  const date = dateOnly()
  const monthlyInstallment = calculateMonthlyInstallment(principalAmount, tenorMonths)
  const totalAdminFees = calculateTotalAdminFees(tenorMonths)
  const memberProfile = members.find(
    (member) => member.id === user.memberId || member.userId === user.id,
  )

  const loan: Loan = {
    id: uniqueId('LOAN'),
    loanNumber,
    memberId: user.memberId || 'MEM-001',
    memberName: user.name,
    memberNumber: memberProfile?.memberNumber ?? 'AGT-2024-001',
    principalAmount,
    tenorMonths,
    purpose: purpose.trim(),
    status: 'SUBMITTED',
    monthlyInstallment,
    totalRepayment: principalAmount + totalAdminFees,
    totalAdminFees,
    remainingBalance: principalAmount,
    paidBalance: 0,
    applicationDate: date,
    periods: generateLoanPeriods(date, tenorMonths),
    installments: generateInstallments(date, principalAmount, tenorMonths),
  }
  return {
    loan,
    audit: createAuditLog(
      user,
      role,
      'CREATE',
      'PINJAMAN',
      loan.id,
      `Pengajuan pinjaman baru ${loanNumber} sebesar Rp${principalAmount.toLocaleString('id-ID')} diajukan oleh ${user.name}.`,
    ),
  }
}

export function createLoanReview(loan: Loan, user: User, role: UserRole) {
  if (!['SUBMITTED', 'UNDER_REVIEW'].includes(loan.status)) return null
  const date = dateOnly()
  return {
    loanId: loan.id,
    date,
    actor: user.name,
    audit: createAuditLog(user, role, 'UPDATE', 'PINJAMAN', loan.id, `Pemeriksaan kelayakan administrasi pinjaman ${loan.id} oleh ${user.name}.`),
  }
}

export function createLoanApproval(loan: Loan, user: User, role: UserRole) {
  if (!['SUBMITTED', 'UNDER_REVIEW'].includes(loan.status)) return null
  const date = dateOnly()
  return {
    loanId: loan.id,
    date,
    actor: user.name,
    audit: createAuditLog(user, role, 'APPROVE', 'PINJAMAN', loan.id, `Pinjaman ${loan.id} disetujui oleh ${user.name}. Siap dicairkan oleh Bendahara.`),
  }
}

export function createLoanDisbursement(loan: Loan, user: User, role: UserRole) {
  if (loan.status !== 'APPROVED') return null
  const date = dateOnly()
  const cashOut: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-OUT-${loan.loanNumber}`,
    type: 'EXPENSE',
    category: 'PENCAIRAN_PINJAMAN',
    amount: loan.principalAmount,
    date,
    description: `Pencairan dana pinjaman ${loan.loanNumber} kepada ${loan.memberName}`,
    relatedId: loan.id,
    recordedBy: user.name,
  }
  const cashInAdmin: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-ADM-${loan.loanNumber}-P1`,
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    date,
    description: `Biaya Administrasi Periode 1 Pinjaman ${loan.loanNumber} (${loan.memberName})`,
    relatedId: loan.id,
    recordedBy: user.name,
  }
  return {
    loanId: loan.id,
    date,
    actor: user.name,
    cashEntries: [cashInAdmin, cashOut],
    audit: createAuditLog(user, role, 'DISBURSE', 'PINJAMAN', loan.id, `Pencairan pinjaman ${loan.loanNumber} sebesar Rp${loan.principalAmount.toLocaleString('id-ID')} selesai. Kas diperbarui.`),
  }
}

export function createInstallmentPayment(loan: Loan, installmentId: string, user: User, role: UserRole) {
  if (!['ACTIVE', 'EXTENDED'].includes(loan.status) || loan.remainingBalance <= 0) return null
  const currentInstallment = loan.installments.find((item) => item.id === installmentId)
  if (!currentInstallment || currentInstallment.status === 'PAID') return null

  const date = dateOnly()
  const paidAmount = Math.min(currentInstallment.amount, loan.remainingBalance)
  const installments = loan.installments.map((item) =>
    item.id === installmentId
      ? { ...item, paidAmount, paidAt: date, status: 'PAID' as const }
      : item,
  )
  const remainingBalance = Math.max(0, loan.remainingBalance - paidAmount)
  const paidBalance = loan.paidBalance + paidAmount
  const paidOff = remainingBalance === 0
  const updatedLoan: Loan = {
    ...loan,
    remainingBalance,
    paidBalance,
    status: paidOff ? 'PAID_OFF' : loan.status,
    completedAt: paidOff ? date : undefined,
    installments,
  }
  const cash: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-INS-${Date.now().toString().slice(-6)}`,
    type: 'INCOME',
    category: 'PEMBAYARAN_CICILAN',
    amount: paidAmount,
    date,
    description: `Pembayaran cicilan angsuran pinjaman ${loan.loanNumber} (${loan.memberName})`,
    relatedId: loan.id,
    recordedBy: user.name,
  }
  return {
    updatedLoan,
    cash,
    audit: createAuditLog(user, role, 'UPDATE', 'PINJAMAN', loan.id, `Pembayaran cicilan Rp${paidAmount.toLocaleString('id-ID')} untuk pinjaman ${loan.loanNumber}. Sisa saldo: Rp${remainingBalance.toLocaleString('id-ID')}`),
  }
}

export function createLoanExtension(loan: Loan, user: User, role: UserRole) {
  if (!['ACTIVE', 'EXTENDED'].includes(loan.status) || loan.remainingBalance <= 0) return null
  const { updatedLoan, newAdminFeeAmount, auditDescription } = executeLoanPeriodExtension(loan, user.name)
  const date = dateOnly()
  const cash: CashTransaction = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-EXT-${loan.loanNumber}-P${updatedLoan.periods.length}`,
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: newAdminFeeAmount,
    date,
    description: `Biaya Administrasi Perpanjangan Periode ${updatedLoan.periods.length} Pinjaman ${loan.loanNumber} (Nihil Denda)`,
    relatedId: loan.id,
    recordedBy: user.name,
  }
  return {
    updatedLoan,
    cash,
    audit: createAuditLog(user, role, 'EXTEND', 'PINJAMAN', loan.id, auditDescription),
  }
}

export function createManualCashTransaction(
  data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>,
  user: User,
  role: UserRole,
) {
  if (!Number.isFinite(data.amount) || data.amount <= 0 || !data.description.trim()) return null
  const transaction: CashTransaction = {
    ...data,
    id: uniqueId('CSH'),
    referenceNumber: `CSH-${Date.now().toString().slice(-6)}`,
    recordedBy: user.name,
  }
  return {
    transaction,
    audit: createAuditLog(user, role, 'CREATE', 'KAS', transaction.id, `Pencatatan kas ${data.type}: Rp${data.amount.toLocaleString('id-ID')} (${data.description})`),
  }
}
