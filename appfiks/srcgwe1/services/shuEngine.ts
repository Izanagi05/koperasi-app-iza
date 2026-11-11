/**
 * Mesin perhitungan SHU (fungsi murni).
 *  1. Setiap komponen skema dialokasikan: persentase x (total SHU | alokasi induk).
 *  2. Komponen "daun" bertipe anggota dibagi proporsional ke basis tiap anggota
 *     (simpanan / jasa pinjaman / pembelian) dengan pembulatan sisa terbesar,
 *     sehingga jumlah per-anggota selalu persis sama dengan alokasi komponen.
 *  3. Komponen daun lain (pengurus, pengawas, karyawan, dana) menjadi satu penerima bernama.
 *  4. Potongan (mis. pajak 10% atas SHU anggota) dihitung per penerima.
 */
import type {
  ShuAllocation,
  ShuDeduction,
  ShuDeductionRule,
  ShuRecipient,
  ShuRecipientComponent,
  ShuSchemeComponent,
} from '../types/cooperative-modules'

export interface AnggotaBasis {
  memberId: string
  name: string
  basicSavings: number
  mandatorySavings: number
  remainingDebt: number
  loanService: number
  purchases: number
  training: number
}

export interface ShuEngineInput {
  calculationId: string
  distributionBasis: number
  components: ShuSchemeComponent[]
  members: AnggotaBasis[]
  deductionRules: ShuDeductionRule[]
}

export interface ShuEngineResult {
  allocations: ShuAllocation[]
  recipients: ShuRecipient[]
  recipientComponents: ShuRecipientComponent[]
  deductions: ShuDeduction[]
  totalAllocated: number
  allocationDifference: number
  errors: string[]
}

/** Bagi `total` (rupiah bulat) menurut bobot; selisih pembulatan diberikan ke sisa pecahan terbesar. */
export function distributeByWeight(total: number, weights: number[]): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0)
  if (sumW <= 0 || total === 0) return weights.map(() => 0)
  const raw = weights.map((w) => (w / sumW) * total)
  const floors = raw.map((r) => Math.floor(r + 1e-9))
  let remain = Math.round(total) - floors.reduce((a, b) => a + b, 0)
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r + 1e-9) }))
    .sort((a, b) => b.frac - a.frac)
  for (const { i } of order) {
    if (remain <= 0) break
    if (weights[i] > 0) {
      floors[i] += 1
      remain -= 1
    }
  }
  return floors
}

export function validateScheme(components: ShuSchemeComponent[]): { valid: boolean; errors: string[]; topLevelTotal: number } {
  const errors: string[] = []
  const active = components.filter((c) => c.isActive)
  const top = active.filter((c) => !c.parentComponentId)
  const topLevelTotal = round2(top.reduce((s, c) => s + c.percentage, 0))
  if (topLevelTotal !== 100) errors.push(`Total persentase level utama ${topLevelTotal}% (harus 100%).`)
  for (const parent of active.filter((p) => active.some((c) => c.parentComponentId === p.id))) {
    const kids = active.filter((c) => c.parentComponentId === parent.id)
    const t = round2(kids.reduce((s, c) => s + c.percentage, 0))
    if (t !== 100) errors.push(`Sub-komponen "${parent.name}" berjumlah ${t}% (harus 100%).`)
  }
  return { valid: errors.length === 0, errors, topLevelTotal }
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function runShuCalculation(input: ShuEngineInput): ShuEngineResult {
  const {
    calculationId,
    distributionBasis,
    components,
    members: anggota,
    deductionRules,
  } = input
  const check = validateScheme(components)
  const errors = [...check.errors]
  const active = components.filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder)
  const childrenOf = (id: string) => active.filter((c) => c.parentComponentId === id)

  // 1) alokasi
  const allocMap = new Map<string, number>()
  const walk = (c: ShuSchemeComponent, parentAlloc: number) => {
    const base = c.percentageBasis === 'TOTAL_SHU' ? distributionBasis : parentAlloc
    allocMap.set(c.id, Math.round((base * c.percentage) / 100))
    const kids = childrenOf(c.id)
    // selisih pembulatan antar saudara dimasukkan ke saudara terbesar agar jumlah anak = induk
    kids.forEach((k) => walk(k, allocMap.get(c.id) ?? 0))
    if (kids.length) {
      const parentVal = allocMap.get(c.id) ?? 0
      const diff = parentVal - kids.reduce((s, k) => s + (allocMap.get(k.id) ?? 0), 0)
      if (diff !== 0) {
        const largest = [...kids].sort((a, b) => (allocMap.get(b.id) ?? 0) - (allocMap.get(a.id) ?? 0))[0]
        allocMap.set(largest.id, (allocMap.get(largest.id) ?? 0) + diff)
      }
    }
  }
  active.filter((c) => !c.parentComponentId).forEach((c) => walk(c, distributionBasis))

  const allocations: ShuAllocation[] = active.map((c, i) => ({
    id: `${calculationId}-AL${i + 1}`,
    calculationId,
    schemeComponentId: c.id,
    basisAmount: c.percentageBasis === 'TOTAL_SHU' ? distributionBasis : allocMap.get(c.parentComponentId ?? '') ?? 0,
    percentageSnapshot: c.percentage,
    allocatedAmount: allocMap.get(c.id) ?? 0,
  }))

  // 2) penerima
  const recipients: ShuRecipient[] = []
  const recipientComponents: ShuRecipientComponent[] = []
  const anggotaRecipients = new Map<string, ShuRecipient>()
  const ensureAnggota = (m: AnggotaBasis): ShuRecipient => {
    let r = anggotaRecipients.get(m.memberId)
    if (!r) {
      r = {
        id: `${calculationId}-RC-${m.memberId}`, calculationId, recipientType: 'MEMBER', memberId: m.memberId,
        nameSnapshot: m.name, basicSavingsSnapshot: m.basicSavings, mandatorySavingsSnapshot: m.mandatorySavings,
        totalSavingsSnapshot: m.basicSavings + m.mandatorySavings, remainingDebtSnapshot: m.remainingDebt,
        loanServiceSnapshot: m.loanService, purchasesSnapshot: m.purchases, trainingSnapshot: m.training,
        grossShu: 0, totalDeductions: 0, netShu: 0, paymentStatus: 'UNPAID',
      }
      anggotaRecipients.set(m.memberId, r)
      recipients.push(r)
    }
    return r
  }
  let rcSeq = 0
  const leaves = active.filter((c) => childrenOf(c.id).length === 0)
  for (const leaf of leaves) {
    const amount = allocMap.get(leaf.id) ?? 0
    const parentAlloc = leaf.parentComponentId ? allocMap.get(leaf.parentComponentId) ?? 0 : distributionBasis
    const pct = leaf.percentage
    if (leaf.recipientType === 'MEMBER') {
      const basisOf = (m: AnggotaBasis) =>
        leaf.distributionMethod === 'SAVINGS' ? m.basicSavings + m.mandatorySavings
        : leaf.distributionMethod === 'LOAN_SERVICE' ? m.loanService
        : leaf.distributionMethod === 'PURCHASES' ? m.purchases
        : leaf.distributionMethod === 'TRAINING' ? m.training
        : 1
      const weights = anggota.map(basisOf)
      const shares = distributeByWeight(amount, weights)
      const totalBasis = weights.reduce((a, b) => a + b, 0)
      if (amount > 0 && totalBasis === 0) errors.push(`Komponen "${leaf.name}" memiliki alokasi tetapi basis anggota bernilai 0.`)
      anggota.forEach((m, i) => {
        const r = ensureAnggota(m)
        r.grossShu += shares[i]
        rcSeq += 1
        recipientComponents.push({
          id: `${calculationId}-RCC${rcSeq}`, recipientResultId: r.id, schemeComponentId: leaf.id,
          recipientBasisAmount: weights[i], collectiveBasisAmount: totalBasis, percentageOfParent: pct,
          recipientShare: totalBasis > 0 ? weights[i] / totalBasis : 0, componentAllocation: amount, shuAmount: shares[i],
        })
      })
    } else {
      const rid = `${calculationId}-RC-${leaf.id}`
      const type = leaf.recipientType === 'GROUP' ? 'OTHER' : leaf.recipientType
      recipients.push({
        id: rid, calculationId, recipientType: type, nameSnapshot: leaf.name,
        basicSavingsSnapshot: 0, mandatorySavingsSnapshot: 0, totalSavingsSnapshot: 0, remainingDebtSnapshot: 0,
        loanServiceSnapshot: 0, purchasesSnapshot: 0, trainingSnapshot: 0,
        grossShu: amount, totalDeductions: 0, netShu: amount, paymentStatus: 'UNPAID',
      })
      rcSeq += 1
      recipientComponents.push({
        id: `${calculationId}-RCC${rcSeq}`, recipientResultId: rid, schemeComponentId: leaf.id,
        recipientBasisAmount: 1, collectiveBasisAmount: 1, percentageOfParent: pct, recipientShare: 1,
        componentAllocation: parentAlloc, shuAmount: amount,
      })
    }
  }

  // 3) potongan (hanya penerima anggota; aturan berbasis persentase atau nominal tetap)
  const deductions: ShuDeduction[] = []
  let dSeq = 0
  for (const r of recipients.filter((x) => x.recipientType === 'MEMBER')) {
    for (const rule of deductionRules.filter((x) => x.isActive)) {
      const amount =
        rule.method === 'PERCENTAGE'
          ? Math.round((r.grossShu * (rule.percentageValue ?? 0)) / 100)
          : Math.min(rule.fixedAmount ?? 0, r.grossShu)
      if (amount <= 0) continue
      dSeq += 1
      deductions.push({
        id: `${calculationId}-DD${dSeq}`, recipientResultId: r.id, deductionRuleId: rule.id,
        basisAmount: r.grossShu, percentageSnapshot: rule.percentageValue, deductionAmount: amount, status: 'DRAFT',
        notes: rule.name,
      })
      r.totalDeductions += amount
    }
    r.netShu = r.grossShu - r.totalDeductions
  }
  const totalAllocated = leaves.reduce((s, c) => s + (allocMap.get(c.id) ?? 0), 0)
  return {
    allocations, recipients, recipientComponents, deductions, totalAllocated,
    allocationDifference: Math.round(distributionBasis) - totalAllocated, errors,
  }
}
