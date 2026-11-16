/**
 * Data simulasi SHU tahun buku 2026 (lihat pengantar simulasi). Hasil perhitungan dihasilkan
 * oleh services/shuEngine.ts dari skema + basis anggota di bawah, bukan angka yang diketik tangan.
 */
import type {
  ShuCalculation,
  ShuDeductionRule,
  ShuPeriod,
  ShuScheme,
  ShuSchemeComponent,
} from '../types/cooperative-modules'
import type { AnggotaShuRow, ShuDistributionRow } from '../types/cooperative-reports'
import { runShuCalculation, type AnggotaBasis } from '../services/shuEngine'
import { PERIOD_2026 } from './seedLedger'

export const SEED_SHU_SCHEMES: ShuScheme[] = [
  {
    id: 'SCH-2026', code: 'SHU-2026', name: 'Skema SHU AD/ART Notaris 2026',
    description: 'Cadangan 20%, Anggota 50% (simpanan 50% dan transaksi 50%: pinjaman 25% + pembelian 25%), Pengurus & Pengawas 15%, Karyawan 5%, Dana Sosial 5%, Dana Pendidikan 2,5%, Dana Pembangunan Wilker 2,5%.',
    fiscalYear: 2026, validFrom: '2026-01-01', validUntil: '2026-12-31', allocationBasis: 'SHU setelah pajak',
    status: 'APPROVED', appointedBy: 'Rapat Anggota Tahunan', appointedAt: '2026-01-10',
  },
  {
    id: 'SCH-ALT', code: 'SHU-ALT', name: 'Skema Alternatif (Format Lembar Lain)',
    description: 'Pengurus/pengawas/pembina 10%, manajer/karyawan 10%, pendidikan 5%, Dekopinwil 3%, sosial 2%, cadangan 30%, anggota 40%. Belum dikonfirmasi koperasi - jangan dicampur dengan skema 2026.',
    fiscalYear: 2026, allocationBasis: 'SHU setelah pajak', status: 'DRAFT',
  },
]

type C = Omit<ShuSchemeComponent, 'schemeId' | 'isActive' | 'hierarchyLevel'>
const mk = (schemeId: string, level: number, c: C): ShuSchemeComponent => ({ ...c, schemeId, hierarchyLevel: level, isActive: true })
const T = 'TOTAL_SHU' as const
const P = 'PARENT_ALLOCATION' as const

export const SEED_SHU_COMPONENTS: ShuSchemeComponent[] = [
  // ── Skema 2026 Sesuai Akta Notaris ──
  // 1. Cadangan 20%
  mk('SCH-2026', 1, { id: 'C-G', code: 'CADANGAN', name: 'Dana Cadangan', parentComponentId: undefined, percentage: 20, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 1 }),
  // 2. Anggota 50% (50% simpanan dan 50% transaksi: 25% pinjaman + 25% pembelian)
  mk('SCH-2026', 1, { id: 'C-A', code: 'ANGGOTA', name: 'SHU Bagian Anggota', parentComponentId: undefined, percentage: 50, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'MEMBER', calculationBasisCode: 'TOTAL_SHU', displayOrder: 2 }),
  mk('SCH-2026', 2, { id: 'C-A1', code: 'ANGGOTA_SIMPANAN', name: 'SHU Atas Simpanan (Modal)', parentComponentId: 'C-A', percentage: 50, percentageBasis: P, distributionMethod: 'SAVINGS', recipientType: 'MEMBER', calculationBasisCode: 'SIMPANAN_POKOK_WAJIB', displayOrder: 3 }),
  mk('SCH-2026', 2, { id: 'C-A2', code: 'ANGGOTA_PINJAMAN', name: 'SHU Atas Jasa Pinjaman', parentComponentId: 'C-A', percentage: 25, percentageBasis: P, distributionMethod: 'LOAN_SERVICE', recipientType: 'MEMBER', calculationBasisCode: 'JASA_PINJAMAN', displayOrder: 4 }),
  mk('SCH-2026', 2, { id: 'C-A3', code: 'ANGGOTA_PEMBELIAN', name: 'SHU Atas Transaksi Pembelian', parentComponentId: 'C-A', percentage: 25, percentageBasis: P, distributionMethod: 'PURCHASES', recipientType: 'MEMBER', calculationBasisCode: 'PEMBELIAN', displayOrder: 5 }),
  // 3. Pengurus dan Pengawas 15%
  mk('SCH-2026', 1, { id: 'C-B', code: 'PENGURUS_PENGAWAS', name: 'Bagian Pengurus & Pengawas', percentage: 15, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'GROUP', calculationBasisCode: 'TOTAL_SHU', displayOrder: 6 }),
  mk('SCH-2026', 2, { id: 'C-B1', code: 'PENGURUS', name: 'Pengurus', parentComponentId: 'C-B', percentage: 66.67, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'GROUP', calculationBasisCode: 'PARENT', displayOrder: 7 }),
  mk('SCH-2026', 3, { id: 'C-B1a', code: 'B1a', name: 'Ketua', parentComponentId: 'C-B1', percentage: 40, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'MANAGEMENT', calculationBasisCode: 'PARENT', displayOrder: 8 }),
  mk('SCH-2026', 3, { id: 'C-B1b', code: 'B1b', name: 'Bendahara', parentComponentId: 'C-B1', percentage: 35, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'MANAGEMENT', calculationBasisCode: 'PARENT', displayOrder: 9 }),
  mk('SCH-2026', 3, { id: 'C-B1c', code: 'B1c', name: 'Sekretaris 1', parentComponentId: 'C-B1', percentage: 12.5, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'MANAGEMENT', calculationBasisCode: 'PARENT', displayOrder: 10 }),
  mk('SCH-2026', 3, { id: 'C-B1d', code: 'B1d', name: 'Sekretaris 2', parentComponentId: 'C-B1', percentage: 12.5, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'MANAGEMENT', calculationBasisCode: 'PARENT', displayOrder: 11 }),
  mk('SCH-2026', 2, { id: 'C-B2', code: 'PENGAWAS', name: 'Pengawas', parentComponentId: 'C-B', percentage: 33.33, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'GROUP', calculationBasisCode: 'PARENT', displayOrder: 12 }),
  mk('SCH-2026', 3, { id: 'C-B2a', code: 'B2a', name: 'Koordinator Pengawas', parentComponentId: 'C-B2', percentage: 50, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'SUPERVISOR', calculationBasisCode: 'PARENT', displayOrder: 13 }),
  mk('SCH-2026', 3, { id: 'C-B2b', code: 'B2b', name: 'Anggota Pengawas 1', parentComponentId: 'C-B2', percentage: 25, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'SUPERVISOR', calculationBasisCode: 'PARENT', displayOrder: 14 }),
  mk('SCH-2026', 3, { id: 'C-B2c', code: 'B2c', name: 'Anggota Pengawas 2', parentComponentId: 'C-B2', percentage: 25, percentageBasis: P, distributionMethod: 'FIXED', recipientType: 'SUPERVISOR', calculationBasisCode: 'PARENT', displayOrder: 15 }),
  // 4. Karyawan 5%
  mk('SCH-2026', 1, { id: 'C-C', code: 'KARYAWAN', name: 'Bagian Karyawan', percentage: 5, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'EMPLOYEE', calculationBasisCode: 'TOTAL_SHU', displayOrder: 16 }),
  // 5. Dana Sosial 5%
  mk('SCH-2026', 1, { id: 'C-D', code: 'SOSIAL', name: 'Dana Sosial', percentage: 5, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 17 }),
  // 6. Dana Pendidikan 2,5%
  mk('SCH-2026', 1, { id: 'C-E', code: 'PENDIDIKAN', name: 'Dana Pendidikan', percentage: 2.5, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 18 }),
  // 7. Dana Pembangunan Wilayah Kerja 2,5%
  mk('SCH-2026', 1, { id: 'C-F', code: 'PEMBANGUNAN', name: 'Dana Pembangunan Wilker', percentage: 2.5, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 19 }),
  // ── Skema alternatif (draf, hanya level utama) ──
  mk('SCH-ALT', 1, { id: 'X-A', code: 'A', name: 'SHU Anggota', percentage: 40, percentageBasis: T, distributionMethod: 'SAVINGS', recipientType: 'MEMBER', calculationBasisCode: 'SIMPANAN', displayOrder: 1 }),
  mk('SCH-ALT', 1, { id: 'X-B', code: 'B', name: 'Pengurus/Pengawas/Pembina', percentage: 10, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'GROUP', calculationBasisCode: 'TOTAL_SHU', displayOrder: 2 }),
  mk('SCH-ALT', 1, { id: 'X-C', code: 'C', name: 'Manajer/Karyawan', percentage: 10, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'EMPLOYEE', calculationBasisCode: 'TOTAL_SHU', displayOrder: 3 }),
  mk('SCH-ALT', 1, { id: 'X-D', code: 'D', name: 'Dana Pendidikan', percentage: 5, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 4 }),
  mk('SCH-ALT', 1, { id: 'X-E', code: 'E', name: 'Dana Dekopinwil', percentage: 3, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 5 }),
  mk('SCH-ALT', 1, { id: 'X-F', code: 'F', name: 'Dana Sosial', percentage: 2, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 6 }),
  mk('SCH-ALT', 1, { id: 'X-G', code: 'G', name: 'Dana Cadangan Umum', percentage: 30, percentageBasis: T, distributionMethod: 'FIXED', recipientType: 'FUND', calculationBasisCode: 'TOTAL_SHU', displayOrder: 7 }),
]

export const SEED_SHU_PERIODS: ShuPeriod[] = [
  { id: 'SHUP-2026', accountingPeriodId: PERIOD_2026, fiscalYear: 2026, startDate: '2026-01-01', endDate: '2026-12-31', status: 'PENDING_APPROVAL' },
  { id: 'SHUP-2025', accountingPeriodId: 'PER-2025', fiscalYear: 2025, startDate: '2025-01-01', endDate: '2025-12-31', status: 'CLOSED', meetingDecisionNumber: 'RAT/2026/01', decisionDate: '2026-02-20' },
]

export const SEED_SHU_DEDUCTION_RULES: ShuDeductionRule[] = [
  {
    id: 'DR-PPH', code: 'PPH-SHU', name: 'Pemotongan Pajak 10% atas SHU Anggota', type: 'TAX', method: 'PERCENTAGE',
    percentageValue: 10, basis: 'SHU bruto anggota', validFrom: '2026-01-01', isActive: true,
    legalBasis: 'Catatan pada lembar SHU Anggota (perlakuan pajak final perlu dikonfirmasi koperasi)', appointedBy: 'Rapat Pengurus',
  },
]

/** Basis anggota hasil simulasi (nama & ID dipetakan ke anggota demo, lihat seedLedger.ts). */
export const SEED_MEMBER_BASES: AnggotaBasis[] = [
  { memberId: 'MEM-001', name: 'Budi Santoso', basicSavings: 1_000_000, mandatorySavings: 60_000, remainingDebt: 2_000_000, loanService: 120_000, purchases: 3_000_000, training: 0 },
  { memberId: 'MEM-002', name: 'Siti Rahmawati', basicSavings: 1_000_000, mandatorySavings: 50_000, remainingDebt: 1_400_000, loanService: 90_000, purchases: 1_800_000, training: 0 },
  { memberId: 'MEM-003', name: 'Hendra Setiawan', basicSavings: 1_000_000, mandatorySavings: 35_000, remainingDebt: 700_000, loanService: 60_000, purchases: 900_000, training: 0 },
  { memberId: 'MEM-006', name: 'Deni Pratama', basicSavings: 1_000_000, mandatorySavings: 20_000, remainingDebt: 0, loanService: 0, purchases: 300_000, training: 0 },
]

const CALC_ID = 'SHUC-2026-V1'
export const SEED_SHU_RESULT = runShuCalculation({
  calculationId: CALC_ID,
  distributionBasis: 2_400_000,
  components: SEED_SHU_COMPONENTS.filter((c) => c.schemeId === 'SCH-2026'),
  members: SEED_MEMBER_BASES,
  deductionRules: SEED_SHU_DEDUCTION_RULES,
})

export const SEED_SHU_CALCULATIONS: ShuCalculation[] = [
  {
    id: CALC_ID, shuPeriodId: 'SHUP-2026', schemeId: 'SCH-2026', version: 1,
    operatingSurplusBeforeTax: 2_600_000, taxesAndAdjustments: 200_000, distributionBasis: 2_400_000,
    totalAllocated: SEED_SHU_RESULT.totalAllocated, allocationDifference: SEED_SHU_RESULT.allocationDifference,
    status: 'REVIEWED', calculatedBy: 'Hj. Nurul Hidayati, S.E.', reviewedBy: 'Prof. Ir. Suyanto, Ph.D.',
    notes: 'Simulasi tahun buku 2026. Pajak Rp200.000 adalah angka contoh.',
  },
]

export const SEED_MEMBER_SHU_ROWS: AnggotaShuRow[] = SEED_SHU_RESULT.recipients
  .filter((r) => r.recipientType === 'MEMBER')
  .map((r) => {
    const comps = SEED_SHU_RESULT.recipientComponents.filter((c) => c.recipientResultId === r.id)
    const byMethod = (id: string) => comps.find((c) => c.schemeComponentId === id)?.shuAmount ?? 0
    return {
      memberId: r.memberId ?? '', memberNumber: r.memberId ?? '', memberName: r.nameSnapshot,
      simpananPokok: r.basicSavingsSnapshot, simpananWajib: r.mandatorySavingsSnapshot,
      jumlahSimpanan: r.totalSavingsSnapshot, shuSimpanan: byMethod('C-A1'), sisaHutang: r.remainingDebtSnapshot,
      jasaPinjaman: r.loanServiceSnapshot, shuJasaPinjaman: byMethod('C-A2'), shuPelatihan: byMethod('C-A3'),
      totalShu: r.grossShu,
    }
  })

export const SEED_DISTRIBUTION_ROWS: ShuDistributionRow[] = SEED_SHU_COMPONENTS
  .filter((c) => c.schemeId === 'SCH-2026' && !c.parentComponentId)
  .map((c) => ({ kode: c.code, namaKomponen: c.name, proporsiPersen: c.percentage, jumlah: Math.round((2_400_000 * c.percentage) / 100) }))
