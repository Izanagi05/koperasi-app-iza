/** Data master & pendukung (jenis/aturan simpanan & pinjaman, dokumen anggota, CMS, pengaturan). */
import type {
  CmsContentBlock,
  CmsMedia,
  CmsPage,
  LoanApprovalStep,
  LoanProduct,
  LoanRule,
  MemberDocument,
  MemberStatusHistory,
  MembershipVerificationRecord,
  SavingsRule,
  SystemSetting,
} from '../types/cooperative-modules'
import type { SavingsTypeMaster } from '../types/cooperative-extra'
import { COOPERATIVE_INFO, COOPERATIVE_RULES } from '../config/constants/rules'

export const SEED_SAVINGS_TYPES: SavingsTypeMaster[] = [
  { id: 'ST-POKOK', code: 'POKOK', name: 'Simpanan Pokok', description: 'Dibayar satu kali saat menjadi anggota (offline).', isActive: true },
  { id: 'ST-WAJIB', code: 'WAJIB', name: 'Simpanan Wajib', description: 'Dibayar setiap bulan oleh anggota aktif.', isActive: true },
]

export const SEED_SAVINGS_RULES: SavingsRule[] = [
  { id: 'SR-POKOK', savingsTypeId: 'ST-POKOK', targetAmount: COOPERATIVE_RULES.BASIC_SAVINGS, defaultAmount: COOPERATIVE_RULES.BASIC_SAVINGS, paymentPeriod: 'ONCE', effectiveFrom: '2024-01-01', isActive: true, changedBy: 'Drs. H. Bambang Soedirman, M.M.' },
  { id: 'SR-WAJIB', savingsTypeId: 'ST-WAJIB', defaultAmount: COOPERATIVE_RULES.MONTHLY_SAVINGS, paymentPeriod: 'MONTHLY', effectiveFrom: '2024-01-01', isActive: true, changedBy: 'Drs. H. Bambang Soedirman, M.M.' },
]

export const SEED_LOAN_PRODUCTS: LoanProduct[] = [
  { id: 'LP-REG', code: 'PJM-REG', name: 'Pinjaman Anggota Reguler', description: 'Pinjaman modal usaha/konsumtif untuk anggota aktif. Tanpa denda; biaya admin per periode 3 bulan.', forProspectiveMembers: false, isActive: true },
  { id: 'LP-CALON', code: 'PJM-CALON', name: 'Pinjaman Calon Anggota', description: 'Belum dibuka. Diaktifkan jika pengurus memutuskan calon anggota boleh mengajukan.', forProspectiveMembers: true, isActive: false },
]

export const SEED_LOAN_RULES: LoanRule[] = [
  {
    id: 'LR-REG-1', loanProductId: 'LP-REG', minimumAmount: COOPERATIVE_RULES.MIN_LOAN_AMOUNT, maximumAmount: COOPERATIVE_RULES.MAX_LOAN_AMOUNT,
    serviceMethod: 'FIXED', administrationFee: COOPERATIVE_RULES.LOAN_ADMIN_FEE, lateFeeConfiguration: 0,
    minimumTenorMonths: 3, maximumTenorMonths: 24, paymentModel: 'SCHEDULED_INSTALLMENT', maximumRefinancing: 99,
    effectiveFrom: '2024-01-01', isActive: true, changedBy: 'Drs. H. Bambang Soedirman, M.M.',
  },
]

export const SEED_APPROVAL_STEPS: LoanApprovalStep[] = [
  { id: 'AS-1', loanProductId: 'LP-REG', order: 1, approverRoleId: 'sekretaris', stageName: 'Pemeriksaan administrasi', approvalRequired: true, effectiveFrom: '2024-01-01', isActive: true },
  { id: 'AS-2', loanProductId: 'LP-REG', order: 2, approverRoleId: 'ketua', stageName: 'Persetujuan', approvalRequired: true, effectiveFrom: '2024-01-01', isActive: true },
  { id: 'AS-3', loanProductId: 'LP-REG', order: 3, approverRoleId: 'bendahara', stageName: 'Pencairan dana', approvalRequired: true, effectiveFrom: '2024-01-01', isActive: true },
]

export const SEED_MEMBER_DOCUMENTS: MemberDocument[] = [
  { id: 'DOC-1', memberId: 'MEM-004', type: 'KTP', fileLocation: 'ktp-dimas.jpg', originalFilename: 'ktp-dimas.jpg', verificationStatus: 'PENDING', uploadedBy: 'Dimas Prayoga' },
  { id: 'DOC-2', memberId: 'MEM-004', type: 'FORMULIR', fileLocation: 'formulir-dimas.pdf', originalFilename: 'formulir-dimas.pdf', verificationStatus: 'PENDING', uploadedBy: 'Dimas Prayoga' },
  { id: 'DOC-3', memberId: 'MEM-005', type: 'KTP', fileLocation: 'ktp-rina.jpg', originalFilename: 'ktp-rina.jpg', verificationStatus: 'ACCEPTED', uploadedBy: 'Rina Kartika', verifiedBy: 'Ahmad Fauzi, S.Kom.', verifiedAt: '2026-09-27' },
  { id: 'DOC-4', memberId: 'MEM-005', type: 'FORMULIR', fileLocation: 'formulir-rina.pdf', originalFilename: 'formulir-rina.pdf', verificationStatus: 'ACCEPTED', uploadedBy: 'Rina Kartika', verifiedBy: 'Ahmad Fauzi, S.Kom.', verifiedAt: '2026-09-27' },
]

export const SEED_VERIFICATIONS: MembershipVerificationRecord[] = [
  { id: 'VER-1', memberId: 'MEM-005', stage: 'Verifikasi berkas fisik', decision: 'APPROVED', examinerId: 'USR-SEKR-01', notes: 'Berkas lengkap dan sesuai.', verifiedAt: '2026-09-27' },
  { id: 'VER-2', memberId: 'MEM-004', stage: 'Verifikasi berkas fisik', decision: 'PENDING', examinerId: 'USR-SEKR-01' },
]

export const SEED_STATUS_HISTORY: MemberStatusHistory[] = [
  { id: 'SH-1', memberId: 'MEM-005', nextStatus: 'PENDING_VERIFICATION', reason: 'Pendaftaran online', changedBy: 'Rina Kartika', createdAt: '2026-09-25' },
  { id: 'SH-2', memberId: 'MEM-005', previousStatus: 'PENDING_VERIFICATION', nextStatus: 'PAYMENT_PENDING', reason: 'Berkas fisik terverifikasi', changedBy: 'Ahmad Fauzi, S.Kom.', createdAt: '2026-09-27' },
  { id: 'SH-3', memberId: 'MEM-004', nextStatus: 'PENDING_VERIFICATION', reason: 'Pendaftaran online', changedBy: 'Dimas Prayoga', createdAt: '2026-09-27' },
  { id: 'SH-4', memberId: 'MEM-001', nextStatus: 'ACTIVE', reason: 'Simpanan pokok dibayar & berkas terverifikasi', changedBy: 'Hj. Nurul Hidayati, S.E.', createdAt: '2024-01-18' },
]

const now = '2026-10-01 08:00:00'
export const SEED_CMS_PAGES: CmsPage[] = [
  { id: 'PG-1', slug: 'beranda', title: 'Beranda', status: 'PUBLISHED', createdBy: 'Ahmad Fauzi, S.Kom.', updatedBy: 'Ahmad Fauzi, S.Kom.', publishedAt: now, createdAt: now, updatedAt: now },
  { id: 'PG-2', slug: 'tentang-kami', title: 'Tentang Kami', status: 'PUBLISHED', createdBy: 'Ahmad Fauzi, S.Kom.', updatedBy: 'Ahmad Fauzi, S.Kom.', publishedAt: now, createdAt: now, updatedAt: now },
  { id: 'PG-3', slug: 'faq', title: 'Pertanyaan Umum', status: 'DRAFT', createdBy: 'Ahmad Fauzi, S.Kom.', updatedBy: 'Ahmad Fauzi, S.Kom.', createdAt: now, updatedAt: now },
]
export const SEED_CMS_BLOCKS: CmsContentBlock[] = [
  { id: 'BL-1', pageId: 'PG-1', code: 'hero', type: 'HERO', title: 'Hero Beranda', content: { heading: COOPERATIVE_INFO.TAGLINE, subheading: 'Simpan pinjam transparan tanpa denda harian.' }, displayOrder: 1, isActive: true, updatedBy: 'Ahmad Fauzi, S.Kom.', updatedAt: now },
  { id: 'BL-2', pageId: 'PG-2', code: 'profil', type: 'TEXT', title: 'Profil Koperasi', content: { body: `${COOPERATIVE_INFO.NAME} berdiri sejak ${COOPERATIVE_INFO.ESTABLISHED_YEAR}.` }, displayOrder: 1, isActive: true, updatedBy: 'Ahmad Fauzi, S.Kom.', updatedAt: now },
  { id: 'BL-3', pageId: 'PG-3', code: 'faq-1', type: 'FAQ', title: 'Berapa simpanan pokok?', content: { answer: 'Rp1.000.000, dibayar satu kali secara offline.' }, displayOrder: 1, isActive: true, updatedBy: 'Ahmad Fauzi, S.Kom.', updatedAt: now },
]
export const SEED_CMS_MEDIA: CmsMedia[] = []

const setting = (key: string, value: unknown, valueType: SystemSetting['valueType'], description: string): SystemSetting => ({
  id: `SET-${key}`, key, value, valueType, description, updatedBy: 'Sistem', updatedAt: now,
})
export const SEED_SETTINGS: SystemSetting[] = [
  setting('koperasi.nama', COOPERATIVE_INFO.NAME, 'STRING', 'Nama resmi koperasi'),
  setting('koperasi.alamat', COOPERATIVE_INFO.ADDRESS, 'STRING', 'Alamat kantor'),
  setting('koperasi.telepon', COOPERATIVE_INFO.PHONE, 'STRING', 'Nomor telepon'),
  setting('koperasi.email', COOPERATIVE_INFO.EMAIL, 'STRING', 'Email sekretariat'),
  setting('koperasi.jam_kantor', COOPERATIVE_INFO.OFFICE_HOURS, 'STRING', 'Jam layanan'),
  setting('simpanan.pokok', COOPERATIVE_RULES.BASIC_SAVINGS, 'INTEGER', 'Nominal simpanan pokok (Rp)'),
  setting('simpanan.wajib', COOPERATIVE_RULES.MONTHLY_SAVINGS, 'INTEGER', 'Nominal simpanan wajib per bulan (Rp)'),
  setting('pinjaman.biaya_admin', COOPERATIVE_RULES.LOAN_ADMIN_FEE, 'INTEGER', 'Biaya admin per periode (Rp)'),
  setting('pinjaman.periode_bulan', COOPERATIVE_RULES.LOAN_PERIOD_MONTHS, 'INTEGER', 'Panjang periode pinjaman (bulan)'),
  setting('pinjaman.denda_keterlambatan', false, 'BOOLEAN', 'Apakah denda keterlambatan berlaku (PRD: tidak ada)'),
  setting('shu.pph_anggota_persen', 10, 'DECIMAL', 'Persentase potongan atas SHU anggota (perlu dikonfirmasi)'),
]
