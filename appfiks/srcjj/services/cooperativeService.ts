/**
 * Synchronous cooperative-domain service.
 *
 * It creates validated domain payloads for Redux reducers. It deliberately
 * does not perform network calls or dispatch actions, which keeps reducers
 * pure and leaves orchestration to components/service callers.
 */
import type {
  LogAuditLog,
  CashTransaksi,
  Pinjaman,
  Anggota,
  SimpananTransaksi,
  Pengguna,
  PenggunaRole,
} from '../types'
import { COOPERATIVE_RULES } from '../config/constants/rules'
import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
  executePinjamanPeriodExtension,
  generateInstallments,
  generatePinjamanPeriods,
} from './loanCalculator'

const dateOnly = (): string => new Date().toISOString().slice(0, 10)
const uniqueId = (prefix: string): string => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

export function createLogAuditLog(
  pengguna: Pengguna,
  role: PenggunaRole,
  action: LogAuditLog['action'],
  module: LogAuditLog['module'],
  entityId: string,
  description: string,
): LogAuditLog {
  return {
    id: uniqueId('AUD'),
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    userName: pengguna.name,
    userRole: role,
    action,
    module,
    entityId,
    description,
  }
}

export function createAnggotaRegistration(
  data: Omit<Anggota, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'>,
  anggotaCount: number,
  pengguna: Pengguna,
  role: PenggunaRole,
) {
  const sequence = anggotaCount + 1
  const id = `MEM-${String(sequence).padStart(3, '0')}`
  const anggota: Anggota = {
    ...data,
    id,
    memberNumber: `CALON-${new Date().getFullYear()}-${String(sequence).padStart(3, '0')}`,
    status: 'PENDING_VERIFICATION',
    registrationDate: dateOnly(),
    simpananPokokPaid: false,
  }
  return {
    member: anggota,
    audit: createLogAuditLog(pengguna, role, 'CREATE', 'ANGGOTA', id, `Calon anggota baru terdaftar online: ${data.fullName}`),
  }
}

export function createAnggotaVerification(anggota: Anggota, pengguna: Pengguna, role: PenggunaRole) {
  const verifiedAt = dateOnly()
  return {
    memberId: anggota.id,
    verifiedAt,
    verifiedBy: pengguna.name,
    audit: createLogAuditLog(
      pengguna,
      role,
      'VERIFY',
      'ANGGOTA',
      anggota.id,
      `Verifikasi dokumen fisik calon anggota ${anggota.fullName} berhasil. Menunggu setoran Simpanan Pokok.`,
    ),
  }
}

export function createBasicSimpananPayment(anggota: Anggota, pengguna: Pengguna, role: PenggunaRole) {
  if (anggota.status !== 'PAYMENT_PENDING' || anggota.simpananPokokPaid) return null

  const date = dateOnly()
  const receiptNumber = `SP-${Date.now().toString().slice(-6)}`
  const amount = COOPERATIVE_RULES.BASIC_SAVINGS
  const simpanan: SimpananTransaksi = {
    id: uniqueId('SAV'),
    referenceNumber: receiptNumber,
    memberId: anggota.id,
    memberName: anggota.fullName ?? anggota.nama_lengkap ?? anggota.name ?? '',
    type: 'POKOK',
    amount,
    transactionDate: date,
    recordedBy: pengguna.name,
    notes: 'Pembayaran Simpanan Pokok Aktivasi Anggota',
  }
  const cash: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-IN-${receiptNumber}`,
    type: 'INCOME',
    category: 'SIMPANAN_POKOK',
    amount,
    date,
    description: `Setoran Simpanan Pokok Anggota ${anggota.fullName}`,
    relatedId: anggota.id,
    recordedBy: pengguna.name,
  }
  return {
    memberId: anggota.id,
    receiptNumber,
    date,
    memberNumber: `AGT-${new Date().getFullYear()}-${anggota.id.replace('MEM-', '')}`,
    savings: simpanan,
    cash,
    audit: createLogAuditLog(
      pengguna,
      role,
      'UPDATE',
      'ANGGOTA',
      anggota.id,
      `Simpanan Pokok Rp${amount.toLocaleString('id-ID')} dibayar. Akun ${anggota.fullName} resmi AKTIF.`,
    ),
  }
}

export function createMandatorySimpananDeposit(
  anggota: Anggota,
  amount: number,
  pengguna: Pengguna,
  role: PenggunaRole,
) {
  if (
    anggota.status !== 'ACTIVE' ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount % COOPERATIVE_RULES.MONTHLY_SAVINGS !== 0
  ) return null

  const date = dateOnly()
  const receiptNumber = `SW-${Date.now().toString().slice(-6)}`
  const simpanan: SimpananTransaksi = {
    id: uniqueId('SAV'),
    referenceNumber: receiptNumber,
    memberId: anggota.id,
    memberName: anggota.fullName ?? anggota.nama_lengkap ?? anggota.name ?? '',
    type: 'WAJIB',
    amount,
    transactionDate: date,
    recordedBy: pengguna.name,
    notes: `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')}`,
  }
  const cash: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-IN-${receiptNumber}`,
    type: 'INCOME',
    category: 'SIMPANAN_WAJIB',
    amount,
    date,
    description: `Setoran Simpanan Wajib ${anggota.fullName}`,
    relatedId: anggota.id,
    recordedBy: pengguna.name,
  }
  return {
    savings: simpanan,
    cash,
    audit: createLogAuditLog(
      pengguna,
      role,
      'CREATE',
      'SIMPANAN',
      anggota.id,
      `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')} untuk ${anggota.fullName}.`,
    ),
  }
}

export function createPinjamanApplication(
  pinjamanData: { principalAmount: number; tenorMonths: number; purpose: string },
  existingPinjaman: Pinjaman[],
  anggota: Anggota[],
  pengguna: Pengguna,
  role: PenggunaRole,
) {
  const { principalAmount, tenorMonths, purpose } = pinjamanData
  if (
    !Number.isFinite(principalAmount) ||
    principalAmount < COOPERATIVE_RULES.MIN_LOAN_AMOUNT ||
    principalAmount > COOPERATIVE_RULES.MAX_LOAN_AMOUNT ||
    !COOPERATIVE_RULES.AVAILABLE_TENORS.some((tenor) => tenor === tenorMonths) ||
    !purpose.trim()
  ) return null

  const pinjamanNumber = `PJM-${new Date().getFullYear()}-${String(existingPinjaman.length + 1).padStart(3, '0')}`
  const date = dateOnly()
  const monthlyInstallment = calculateMonthlyInstallment(principalAmount, tenorMonths)
  const totalAdminFees = calculateTotalAdminFees(tenorMonths)
  const anggotaProfile = anggota.find(
    (anggota) => anggota.id === pengguna.memberId || anggota.userId === pengguna.id,
  )

  const pinjamanBaru: Pinjaman = {
    id: uniqueId('LOAN'),
    loanNumber: pinjamanNumber,
    memberId: pengguna.memberId || 'MEM-001',
    memberName: pengguna.name,
    memberNumber: anggotaProfile?.memberNumber ?? 'AGT-2024-001',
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
    periods: generatePinjamanPeriods(date, tenorMonths),
    installments: generateInstallments(date, principalAmount, tenorMonths),
  }
  return {
    loan: pinjamanBaru,
    audit: createLogAuditLog(
      pengguna,
      role,
      'CREATE',
      'PINJAMAN',
      pinjamanBaru.id,
      `Pengajuan pinjaman baru ${pinjamanNumber} sebesar Rp${principalAmount.toLocaleString('id-ID')} diajukan oleh ${pengguna.name}.`,
    ),
  }
}

export function createPinjamanReview(pinjaman: Pinjaman, pengguna: Pengguna, role: PenggunaRole) {
  if (!['SUBMITTED', 'UNDER_REVIEW'].includes(pinjaman.status)) return null
  const date = dateOnly()
  return {
    loanId: pinjaman.id,
    date,
    actor: pengguna.name,
    audit: createLogAuditLog(pengguna, role, 'UPDATE', 'PINJAMAN', pinjaman.id, `Pemeriksaan kelayakan administrasi pinjaman ${pinjaman.id} oleh ${pengguna.name}.`),
  }
}

export function createPinjamanApproval(pinjaman: Pinjaman, pengguna: Pengguna, role: PenggunaRole) {
  if (!['SUBMITTED', 'UNDER_REVIEW'].includes(pinjaman.status)) return null
  const date = dateOnly()
  return {
    loanId: pinjaman.id,
    date,
    actor: pengguna.name,
    audit: createLogAuditLog(pengguna, role, 'APPROVE', 'PINJAMAN', pinjaman.id, `Pinjaman ${pinjaman.id} disetujui oleh ${pengguna.name}. Siap dicairkan oleh Bendahara.`),
  }
}

export function createPinjamanDisbursement(pinjaman: Pinjaman, pengguna: Pengguna, role: PenggunaRole) {
  if (pinjaman.status !== 'APPROVED') return null
  const date = dateOnly()
  const cashOut: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-OUT-${pinjaman.loanNumber}`,
    type: 'EXPENSE',
    category: 'PENCAIRAN_PINJAMAN',
    amount: pinjaman.principalAmount,
    date,
    description: `Pencairan dana pinjaman ${pinjaman.loanNumber} kepada ${pinjaman.memberName}`,
    relatedId: pinjaman.id,
    recordedBy: pengguna.name,
  }
  const cashInAdmin: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-ADM-${pinjaman.loanNumber}-P1`,
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
    date,
    description: `Biaya Administrasi Periode 1 Pinjaman ${pinjaman.loanNumber} (${pinjaman.memberName})`,
    relatedId: pinjaman.id,
    recordedBy: pengguna.name,
  }
  return {
    loanId: pinjaman.id,
    date,
    actor: pengguna.name,
    cashEntries: [cashInAdmin, cashOut],
    audit: createLogAuditLog(pengguna, role, 'DISBURSE', 'PINJAMAN', pinjaman.id, `Pencairan pinjaman ${pinjaman.loanNumber} sebesar Rp${pinjaman.principalAmount.toLocaleString('id-ID')} selesai. Kas diperbarui.`),
  }
}

export function createInstallmentPayment(pinjaman: Pinjaman, installmentId: string, pengguna: Pengguna, role: PenggunaRole) {
  if (!['ACTIVE', 'EXTENDED'].includes(pinjaman.status) || pinjaman.remainingBalance <= 0) return null
  const currentInstallment = pinjaman.installments.find((item) => item.id === installmentId)
  if (!currentInstallment || currentInstallment.status === 'PAID') return null

  const date = dateOnly()
  const paidAmount = Math.min(currentInstallment.amount, pinjaman.remainingBalance)
  const installments = pinjaman.installments.map((item) =>
    item.id === installmentId
      ? { ...item, paidAmount, paidAt: date, status: 'PAID' as const }
      : item,
  )
  const remainingBalance = Math.max(0, pinjaman.remainingBalance - paidAmount)
  const paidBalance = pinjaman.paidBalance + paidAmount
  const paidOff = remainingBalance === 0
  const updatedPinjaman: Pinjaman = {
    ...pinjaman,
    remainingBalance,
    paidBalance,
    status: paidOff ? 'PAID_OFF' : pinjaman.status,
    completedAt: paidOff ? date : undefined,
    installments,
  }
  const cash: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-INS-${Date.now().toString().slice(-6)}`,
    type: 'INCOME',
    category: 'PEMBAYARAN_CICILAN',
    amount: paidAmount,
    date,
    description: `Pembayaran cicilan angsuran pinjaman ${pinjaman.loanNumber} (${pinjaman.memberName})`,
    relatedId: pinjaman.id,
    recordedBy: pengguna.name,
  }
  return {
    updatedLoan: updatedPinjaman,
    cash,
    audit: createLogAuditLog(pengguna, role, 'UPDATE', 'PINJAMAN', pinjaman.id, `Pembayaran cicilan Rp${paidAmount.toLocaleString('id-ID')} untuk pinjaman ${pinjaman.loanNumber}. Sisa saldo: Rp${remainingBalance.toLocaleString('id-ID')}`),
  }
}

export function createPinjamanExtension(pinjaman: Pinjaman, pengguna: Pengguna, role: PenggunaRole) {
  if (!['ACTIVE', 'EXTENDED'].includes(pinjaman.status) || pinjaman.remainingBalance <= 0) return null
  const { updatedLoan, newAdminFeeAmount, auditDescription } = executePinjamanPeriodExtension(pinjaman, pengguna.name)
  const date = dateOnly()
  const cash: CashTransaksi = {
    id: uniqueId('CSH'),
    referenceNumber: `CSH-EXT-${pinjaman.loanNumber}-P${updatedLoan.periods.length}`,
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: newAdminFeeAmount,
    date,
    description: `Biaya Administrasi Perpanjangan Periode ${updatedLoan.periods.length} Pinjaman ${pinjaman.loanNumber} (Nihil Denda)`,
    relatedId: pinjaman.id,
    recordedBy: pengguna.name,
  }
  return {
    updatedLoan,
    cash,
    audit: createLogAuditLog(pengguna, role, 'EXTEND', 'PINJAMAN', pinjaman.id, auditDescription),
  }
}

export function createManualCashTransaksi(
  data: Omit<CashTransaksi, 'id' | 'referenceNumber' | 'recordedBy'>,
  pengguna: Pengguna,
  role: PenggunaRole,
) {
  if (!Number.isFinite(data.amount) || data.amount <= 0 || !data.description.trim()) return null
  const transaksi: CashTransaksi = {
    ...data,
    id: uniqueId('CSH'),
    referenceNumber: `CSH-${Date.now().toString().slice(-6)}`,
    recordedBy: pengguna.name,
  }
  return {
    transaction: transaksi,
    audit: createLogAuditLog(pengguna, role, 'CREATE', 'KAS', transaksi.id, `Pencatatan kas ${data.type}: Rp${data.amount.toLocaleString('id-ID')} (${data.description})`),
  }
}
