// Domain Type Definitions for Sistem Informasi Koperasi

export type PenggunaRole =
  | 'calon_anggota'
  | 'anggota'
  | 'ketua'
  | 'bendahara'
  | 'sekretaris'
  | 'pengawas'

export type Permission =
  | 'members.view'
  | 'members.create'
  | 'members.update'
  | 'members.verify'
  | 'savings.view'
  | 'savings.create'
  | 'savings.update'
  | 'loans.view'
  | 'loans.create'
  | 'loans.review'
  | 'loans.approve'
  | 'loans.disburse'
  | 'loans.extend'
  | 'cash.view'
  | 'cash.create'
  | 'cash.update'
  | 'reports.view'
  | 'audit.view'
  | 'users.manage'
  | 'accounting.manage'
  | 'stock.manage'
  | 'shu.manage'
  | 'shu.approve'
  | 'content.manage'
  | 'settings.manage'

export interface AnggotaAccountProfile {
  id_anggota: number
  nomor_anggota: string
  nama_lengkap: string
  status_keanggotaan: string
  nomor_telepon?: string | null
  email?: string | null
  alamat?: string | null
}

export interface Pengguna {
  id: string
  name: string
  email: string
  phone: string
  role: PenggunaRole
  avatarUrl?: string
  memberId?: string
  anggota?: AnggotaAccountProfile | null
}

export type AnggotaStatus =
  | 'PENDING_VERIFICATION' // Calon anggota menunggu verifikasi dokumen fisik di kantor
  | 'PAYMENT_PENDING' // Berkas disetujui, menunggu pembayaran Simpanan Pokok Rp1.000.000
  | 'ACTIVE' // Anggota aktif penuh
  | 'INACTIVE' // Anggota nonaktif

// export interface Member {
//   id: string
//   memberNumber: string // e.g. AGT-2024-001
//   userId: string
//   fullName: string
//   nik: string // 16 digit NIK
//   email: string
//   phone: string
//   address: string
//   occupation: string
//   birthDate: string
//   birthPlace: string
//   status: MemberStatus
//   registrationDate: string
//   verifiedAt?: string
//   verifiedBy?: string // Nama Sekretaris
//   activatedAt?: string
//   simpananPokokPaid: boolean
//   simpananPokokPaidAt?: string
//   simpananPokokReceiptNumber?: string
// }
export interface Anggota {
  [key: string]: any;
}

export type SimpananType = 'POKOK' | 'WAJIB'

export interface SimpananTransaksi {
  id: string
  referenceNumber: string // e.g. SP-2026-001, SW-2026-001
  memberId: string
  memberName: string
  type: SimpananType
  amount: number
  transactionDate: string
  recordedBy: string // Bendahara name
  notes?: string
}

export interface AnggotaSimpananSummary {
  memberId: string
  totalSimpananPokok: number // Max Rp1.000.000
  totalSimpananWajib: number // Kelipatan Rp5.000
  totalSimpanan: number
  lastDepositDate?: string
}

export type PinjamanStatus =
  | 'SUBMITTED' // Anggota mengajukan pinjaman
  | 'UNDER_REVIEW' // Sekretaris memeriksa berkas & kelayakan
  | 'APPROVED' // Ketua/Sekretaris menyetujui
  | 'REJECTED' // Ditolak
  | 'DISBURSED' // Bendahara mencairkan dana
  | 'ACTIVE' // Pinjaman berjalan
  | 'EXTENDED' // Melewati periode 3 bulan, diperpanjang ke periode baru (+ admin Rp30k)
  | 'PAID_OFF' // Lunas

export interface PinjamanPeriod {
  id: string
  periodNumber: number // Periode 1 (Bulan 1-3), Periode 2 (Bulan 4-6), dst.
  startDate: string
  endDate: string
  adminFee: number // Rp30.000
  adminFeePaid: boolean
  adminFeePaidAt?: string
  status: 'ACTIVE' | 'COMPLETED' | 'EXTENDED'
  notes?: string
}

export interface InstallmentSchedule {
  id: string
  monthNumber: number // Bulan 1, 2, 3, dst.
  periodNumber: number
  dueDate: string
  amount: number
  paidAmount: number
  paidAt?: string
  status: 'UPCOMING' | 'DUE' | 'PAID'
}

export interface Pinjaman {
  id_pinjaman: string
  loanNumber: string // e.g. PJM-2026-001
  memberId: string
  memberName: string
  memberNumber: string
  principalAmount: number // Pokok pinjaman (misal Rp10.000.000)
  tenorMonths: number // Total tenor (misal 6 bulan)
  purpose: string
  status: PinjamanStatus
  monthlyInstallment: number // Pokok / tenor
  totalRepayment: number // Pokok + total biaya admin periode
  totalAdminFees: number // Rp30.000 * jumlah periode
  remainingBalance: number // Sisa pokok yang belum dibayar
  paidBalance: number
  applicationDate: string
  reviewedAt?: string
  reviewedBy?: string
  approvedAt?: string
  approvedBy?: string
  disbursedAt?: string
  disbursedBy?: string
  completedAt?: string
  periods: PinjamanPeriod[]
  installments: InstallmentSchedule[]
}

export type CashTransaksiCategory =
  | 'SIMPANAN_POKOK'
  | 'SIMPANAN_WAJIB'
  | 'PENCAIRAN_PINJAMAN'
  | 'PEMBAYARAN_CICILAN'
  | 'BIAYA_ADMIN_PINJAMAN'
  | 'OPERASIONAL_MASUK'
  | 'OPERASIONAL_KELUAR'

export interface CashTransaksi {
  id: string
  referenceNumber: string
  type: 'INCOME' | 'EXPENSE'
  category: CashTransaksiCategory
  amount: number
  date: string
  description: string
  relatedId?: string // loanId or savingsId
  recordedBy: string
}

export interface LogAuditLog {
  id: string
  timestamp: string
  userName: string
  userRole: PenggunaRole
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VERIFY' | 'APPROVE' | 'DISBURSE' | 'EXTEND' | 'POST' | 'CANCEL' | 'PAY' | 'CLOSE' | 'CALCULATE'
  module: 'ANGGOTA' | 'SIMPANAN' | 'PINJAMAN' | 'KAS' | 'PENGATURAN' | 'AKUNTANSI' | 'PERSEDIAAN' | 'INVENTARIS' | 'SHU' | 'KONTEN' | 'PENGGUNA'
  entityId: string
  description: string
}
