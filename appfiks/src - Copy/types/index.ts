// Domain Type Definitions for Sistem Informasi Koperasi

export type UserRole =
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
  | 'inventory.view'
  | 'inventory.manage'
  | 'cms.manage'
  | 'officers.view'
  | 'officers.create'
  | 'officers.edit'
  | 'officers.delete'
  | 'officers.reset_password'

export interface User {
  id: string
  name: string
  username?: string
  email: string
  phone: string
  role: UserRole
  avatarUrl?: string
  memberId?: string
  isActive?: boolean
  mustChangePassword?: boolean
}

export type OfficerStatus = 'ACTIVE' | 'INACTIVE' | 'DEMISIONER'

export interface Officer {
  id: string
  userId: string
  memberId?: string
  fullName: string
  username: string
  email: string
  phone: string
  role: 'ketua' | 'sekretaris' | 'bendahara' | 'pengawas'
  positionTitle: string // e.g. "Ketua Pengurus", "Bendahara Kas & Perbankan", "Sekretaris Umum", "Ketua Badan Pengawas"
  skNumber: string // e.g. "SK-01/KOP-PMI/V/2023"
  termStartYear: number // e.g. 2023
  termEndYear: number // e.g. 2028
  status: OfficerStatus
  initialPassword?: string // Password awal serah terima kredensial
  mustChangePassword?: boolean
  appointedBy: string
  appointedAt: string
  notes?: string
}

export type MemberStatus =
  | 'PENDING_VERIFICATION' // Calon anggota menunggu verifikasi dokumen fisik di kantor
  | 'PAYMENT_PENDING' // Berkas disetujui, menunggu pembayaran Simpanan Pokok Rp1.000.000
  | 'ACTIVE' // Anggota aktif penuh
  | 'INACTIVE' // Anggota nonaktif

export interface Member {
  id: string
  memberNumber: string // e.g. AGT-2024-001
  userId: string
  fullName: string
  nik: string // 16 digit NIK
  email: string
  phone: string
  address: string
  occupation: string
  birthDate: string
  birthPlace: string
  gender?: 'Laki-laki' | 'Perempuan' | 'Lainnya' // Revisi mitra: opsi 'Lainnya'
  ktpImage?: string // Revisi mitra: upload KTP preview
  avatarUrl?: string // Foto profil anggota
  status: MemberStatus
  registrationDate: string
  verifiedAt?: string
  verifiedBy?: string // Nama Sekretaris
  activatedAt?: string
  simpananPokokPaid: boolean
  simpananPokokPaidAt?: string
  simpananPokokReceiptNumber?: string
  simpananPokokPaidAmount?: number // 0 | 500_000 | 1_000_000
  simpananPokokStatus?: 'UNPAID' | 'PARTIAL_500K' | 'PAID_FULL'
  isLoanFeatureUnlocked?: boolean // Unlocked jika simpananPokokPaidAmount >= 500.000
  isLegacyMember?: boolean // Data anggota lama sebelum sistem
}

export type SavingsType = 'POKOK' | 'WAJIB' | 'SUKARELA'

export interface SavingsTransaction {
  id: string
  referenceNumber: string // e.g. SP-2026-001, SW-2026-001
  memberId: string
  memberName: string
  memberNumber?: string
  type: SavingsType
  amount: number
  status?: 'PENDING_VERIFIKASI' | 'CONFIRMED' | 'DITOLAK'
  source?: string
  paymentMethod?: 'TRANSFER_BANK' | 'QRIS' | 'KAS_TUNAI' | 'TUNAI'
  proofImageUrl?: string
  transactionDate: string
  verifiedAt?: string
  rejectionReason?: string
  recordedBy: string // Bendahara name
  notes?: string
}

export interface MemberSavingsSummary {
  memberId: string
  totalSimpananPokok: number // Max Rp1.000.000
  totalSimpananWajib: number // Kelipatan Rp5.000
  totalSimpanan: number
  lastDepositDate?: string
}

export type LoanStatus =
  | 'SUBMITTED' // Anggota mengajukan pinjaman
  | 'UNDER_REVIEW' // Dalam pemeriksaan berkas
  | 'VERIFIED_BENDAHARA' // Revisi mitra: Bendahara verifikasi kelayakan kas & teruskan ke Ketua
  | 'APPROVED_KETUA' // Revisi mitra: Ketua setujui pinjaman
  | 'APPROVED' // Disetujui (umum)
  | 'REJECTED' // Ditolak
  | 'DISBURSED' // Bendahara mencairkan dana (kas berkurang, piutang bertambah)
  | 'ACTIVE' // Pinjaman berjalan
  | 'EXTENDED' // Melewati periode 3 bulan, diperpanjang ke periode baru (+ admin Rp30k)
  | 'PAID_OFF' // Lunas

export interface LoanPeriod {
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

export interface Loan {
  id: string
  loanNumber: string // e.g. PJM-2026-001
  memberId: string
  memberName: string
  memberNumber: string
  principalAmount: number // Pokok pinjaman
  tenorMonths: number // Total tenor
  purpose: string
  status: LoanStatus
  monthlyInstallment: number // Pokok / tenor
  totalRepayment: number // Pokok + total biaya admin periode
  totalAdminFees: number // Rp30.000 * jumlah periode
  remainingBalance: number // Sisa pokok yang belum dibayar
  paidBalance: number
  applicationDate: string
  reviewedAt?: string
  reviewedBy?: string
  bendaharaVerifiedAt?: string
  bendaharaVerifiedBy?: string
  bendaharaNotes?: string
  ketuaApprovedAt?: string
  ketuaApprovedBy?: string
  ketuaNotes?: string
  approvedAt?: string
  approvedBy?: string
  disbursedAt?: string
  disbursedBy?: string
  fundSource?: 'KAS_TUNAI' | 'BANK' // Revisi mitra: sumber pencairan
  completedAt?: string
  periods: LoanPeriod[]
  installments: InstallmentSchedule[]
}

export type PaymentMethod = 'TUNAI' | 'QRIS' | 'TRANSFER_BANK'

export interface InstallmentPayment {
  id: string
  paymentNumber: string
  loanId: string
  memberId: string
  memberName: string
  amount: number
  method: PaymentMethod
  proofImage?: string // Upload bukti bayar QRIS / Transfer
  status: 'PENDING_VERIFIKASI' | 'TERVERIFIKASI' | 'DITOLAK'
  submittedAt: string
  verifiedAt?: string
  verifiedBy?: string
  rejectionReason?: string
  notes?: string
}

export type CashTransactionCategory =
  | 'SIMPANAN_POKOK'
  | 'SIMPANAN_WAJIB'
  | 'SIMPANAN_SUKARELA'
  | 'PENCAIRAN_PINJAMAN'
  | 'PEMBAYARAN_CICILAN'
  | 'BIAYA_ADMIN_PINJAMAN'
  | 'OPERASIONAL_MASUK'
  | 'OPERASIONAL_KELUAR'
  | 'BIAYA_OPERASIONAL_ATK'
  | 'BIAYA_OPERASIONAL_LISTRIK_AIR'
  | 'BIAYA_OPERASIONAL_SEWA'
  | 'BIAYA_OPERASIONAL_PERAWATAN'
  | 'BIAYA_OPERASIONAL_LAINNYA'

export interface CashTransaction {
  id: string
  referenceNumber: string
  type: 'INCOME' | 'EXPENSE'
  category: CashTransactionCategory
  amount: number
  date: string
  description: string
  relatedId?: string // loanId or savingsId or memberId
  recordedBy: string
  source?: 'KAS_TUNAI' | 'BANK' // Revisi mitra: kas tunai atau rekening bank
  fundSource?: 'KAS_TUNAI' | 'BANK'
  recipientOrVendor?: string // Revisi mitra: penerima biaya operasional
}

export interface InventoryItem {
  id: string
  itemCode: string // e.g. INV-2024-001
  code?: string
  name: string
  category: 'ELEKTRONIK' | 'FURNITUR' | 'KENDARAAN' | 'PERLENGKAPAN_KANTOR' | 'LAINNYA'
  quantity: number
  unit: string // 'Unit', 'Pcs', 'Set', 'Buah'
  condition: 'BAIK' | 'RUSAK_RINGAN' | 'RUSAK_BERAT' | 'HILANG'
  purchasePrice: number
  purchaseDate: string
  location: string
  pic: string // Penanggung jawab
  responsiblePerson?: string
  notes?: string
}

export interface ActivityGalleryItem {
  id: string
  title: string
  category: 'ORGANISASI' | 'PELATIHAN' | 'UNIT_USAHA' | 'ADVOKASI' | 'SOSIAL'
  date: string
  location?: string
  imageUrl: string
  description?: string
  isFeatured?: boolean
}

export interface CmsMissionItem {
  id?: string
  num: string
  title: string
  desc: string
  tag: string
}

export interface CmsOfficerItem {
  id: string
  fullName: string
  positionTitle: string
  role: 'ketua' | 'sekretaris' | 'bendahara' | 'pengawas' | 'pengurus'
  roleTag: string
  avatarUrl: string
  duty: string
  skNumber: string
  termStartYear: number
  termEndYear: number
  badgeColor?: string
  displayOrder?: number
}

export interface CmsServiceItem {
  id: string
  code: string
  tag: string
  title: string
  desc: string
  points: string[]
  footerNote: string
}

export interface CmsContent {
  logoUrl?: string
  siteTitle?: string
  tagline?: string
  hero: {
    badge: string
    titleLine1: string
    titleHighlight: string
    titleLine2: string
    description: string
    ctaText: string
    imageUrl?: string
    memberCountBadge?: string
    taglineBadge?: string
    headline?: string
    subheadline?: string
    badgeText?: string
  }
  about: {
    badge: string
    title: string
    headline?: string
    description: string
    imageUrl?: string
    imageCaption?: string
    legalNumber: string
    legalDate?: string
    jurisdiction?: string
    foundationPrinciple?: string
    foundedYear: string
    vision?: string
    mission?: string
    missions?: CmsMissionItem[]
    establishedYear?: number
  }
  officers?: CmsOfficerItem[]
  services?: CmsServiceItem[]
  contact: {
    address: string
    phone: string
    email: string
    operatingHours: string
    whatsapp?: string
    googleMapsUrl?: string
    hours?: string
  }
  faqs: Array<{
    id?: string
    question: string
    answer: string
  }>
  gallery: ActivityGalleryItem[]
}

export interface AuditLog {
  id: string
  timestamp: string
  userName: string
  userRole: UserRole
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VERIFY' | 'APPROVE' | 'DISBURSE' | 'EXTEND' | 'SUBMIT'
  module: 'ANGGOTA' | 'SIMPANAN' | 'PINJAMAN' | 'KAS' | 'PENGATURAN' | 'INVENTARIS' | 'CMS' | 'PENGURUS'
  entityId: string
  description: string
}
