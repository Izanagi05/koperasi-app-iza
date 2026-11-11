import type {
  ShuCalculation, ShuDeductionRule, ShuPayment, ShuPeriod, ShuRecipient, ShuScheme, ShuSchemeComponent,
} from '../../types/cooperative-modules'
import { shuActions } from '../../store/slices/shuSlice'
import { keuanganActions } from '../../store/slices/keuanganSlice'

import { buildProfitAndLoss, totalsByAccount, naturalBalance } from '../accountingEngine'
import { runShuCalculation, validateScheme, type AnggotaBasis } from '../shuEngine'
import { cashBalance } from './financeOps'
import { logAudit, fail, nowStamp, ok, pad, postNewJournal, today, uid, type OpsCtx, type Result } from './context'

export const SHU_ACCOUNTS = { payable: '2101', taxPayable: '2102', current: '3401', reserve: '3201', education: '3301', social: '3302', wilker: '3303' }

/** Pemetaan komponen dana -> akun ekuitas (berdasarkan nama). Ubah di sini bila bagan akun berbeda. */
export function fundAccountFor(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('pendidikan')) return SHU_ACCOUNTS.education
  if (n.includes('sosial')) return SHU_ACCOUNTS.social
  if (n.includes('wilker') || n.includes('pembangunan')) return SHU_ACCOUNTS.wilker
  return SHU_ACCOUNTS.reserve
}

export function saveScheme(ctx: OpsCtx, d: Omit<ShuScheme, 'id' | 'status'> & { id?: string }): Result<ShuScheme> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama skema wajib diisi.')
  const schemes = ctx.getState().shu.schemes
  if (schemes.some((s) => s.code === d.code.trim() && s.id !== d.id)) return fail('Kode skema sudah dipakai.')
  const old = schemes.find((s) => s.id === d.id)
  if (old && old.status === 'APPROVED') return fail('Skema yang sudah disetujui tidak dapat diubah. Buat skema baru.')
  const scheme: ShuScheme = { ...d, id: d.id ?? uid('SCH'), code: d.code.trim(), name: d.name.trim(), status: old?.status ?? 'DRAFT' }
  ctx.dispatch(shuActions.schemeSaved(scheme))
  logAudit(ctx, old ? 'UPDATE' : 'CREATE', 'SHU', scheme.id, `Skema SHU ${scheme.name} ${old ? 'diperbarui' : 'dibuat'}.`)
  return ok(scheme)
}

export function approveScheme(ctx: OpsCtx, id: string): Result<ShuScheme> {
  const s = ctx.getState().shu
  const scheme = s.schemes.find((x) => x.id === id)
  if (!scheme) return fail('Skema tidak ditemukan.')
  const v = validateScheme(s.schemeComponents.filter((c) => c.schemeId === id))
  if (!v.valid) return fail(v.errors[0])
  s.schemes.filter((x) => x.fiscalYear === scheme.fiscalYear && x.status === 'APPROVED' && x.id !== id).forEach((x) =>
    ctx.dispatch(shuActions.schemeSaved({ ...x, status: 'INACTIVE' })),
  )
  const next: ShuScheme = { ...scheme, status: 'APPROVED', appointedBy: ctx.actor.name, appointedAt: today() }
  ctx.dispatch(shuActions.schemeSaved(next))
  logAudit(ctx, 'APPROVE', 'SHU', id, `Skema SHU ${scheme.name} ditetapkan untuk tahun ${scheme.fiscalYear}.`)
  return ok(next)
}

export function saveComponent(ctx: OpsCtx, d: Omit<ShuSchemeComponent, 'id' | 'hierarchyLevel' | 'children'> & { id?: string }): Result<ShuSchemeComponent> {
  const s = ctx.getState().shu
  const scheme = s.schemes.find((x) => x.id === d.schemeId)
  if (!scheme) return fail('Skema tidak ditemukan.')
  if (scheme.status === 'APPROVED') return fail('Skema sudah disetujui; komponen tidak dapat diubah.')
  if (!d.name.trim() || !d.code.trim()) return fail('Kode dan nama komponen wajib diisi.')
  if (!(d.percentage > 0 && d.percentage <= 100)) return fail('Persentase harus antara 0 dan 100.')
  const parent = d.parentComponentId ? s.schemeComponents.find((c) => c.id === d.parentComponentId) : undefined
  if (d.parentComponentId && !parent) return fail('Komponen induk tidak ditemukan.')
  if (d.id && d.parentComponentId === d.id) return fail('Komponen tidak boleh menjadi induk dirinya sendiri.')
  if (d.percentageBasis === 'PARENT_ALLOCATION' && !parent) return fail('Basis "alokasi induk" memerlukan komponen induk.')
  const comp: ShuSchemeComponent = { ...d, id: d.id ?? uid('CMP'), name: d.name.trim(), code: d.code.trim(), hierarchyLevel: (parent?.hierarchyLevel ?? 0) + 1 }
  ctx.dispatch(shuActions.componentSaved(comp))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SHU', comp.id, `Komponen SHU ${comp.name} (${comp.percentage}%) ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(comp)
}

export function removeComponent(ctx: OpsCtx, id: string): Result {
  const s = ctx.getState().shu
  const c = s.schemeComponents.find((x) => x.id === id)
  if (!c) return fail('Komponen tidak ditemukan.')
  if (s.schemes.find((x) => x.id === c.schemeId)?.status === 'APPROVED') return fail('Skema sudah disetujui; komponen tidak dapat dihapus.')
  ctx.dispatch(shuActions.componentRemoved(id))
  logAudit(ctx, 'DELETE', 'SHU', id, `Komponen SHU ${c.name} dihapus.`)
  return ok()
}

export function createShuPeriod(ctx: OpsCtx, akuntansiPeriodId: string): Result<ShuPeriod> {
  const s = ctx.getState()
  const ap = s.akuntansi.periods.find((p) => p.id === akuntansiPeriodId)
  if (!ap) return fail('Periode akuntansi tidak ditemukan.')
  if (s.shu.periods.some((p) => p.accountingPeriodId === akuntansiPeriodId)) return fail('Periode SHU untuk periode akuntansi ini sudah ada.')
  const p: ShuPeriod = { id: uid('SHUP'), accountingPeriodId: akuntansiPeriodId, fiscalYear: Number(ap.endDate.slice(0, 4)), startDate: ap.startDate, endDate: ap.endDate, status: 'OPEN' }
  ctx.dispatch(shuActions.periodSaved(p))
  logAudit(ctx, 'CREATE', 'SHU', p.id, `Periode SHU tahun ${p.fiscalYear} dibuka.`)
  return ok(p)
}

export function setShuPeriodStatus(ctx: OpsCtx, id: string, status: ShuPeriod['status'], meeting?: { number: string; date: string }): Result<ShuPeriod> {
  const p = ctx.getState().shu.periods.find((x) => x.id === id)
  if (!p) return fail('Periode SHU tidak ditemukan.')
  if (status === 'CLOSED') {
    const unpaid = ctx.getState().shu.recipients.some((r) => ctx.getState().shu.calculations.find((c) => c.id === r.calculationId && c.shuPeriodId === id && c.status === 'APPROVED') && r.recipientType !== 'FUND' && r.paymentStatus !== 'PAID')
    if (unpaid) return fail('Masih ada hak SHU yang belum lunas dibayarkan.')
  }
  const next: ShuPeriod = { ...p, status, ...(meeting ? { meetingDecisionNumber: meeting.number, decisionDate: meeting.date } : {}) }
  ctx.dispatch(shuActions.periodSaved(next))
  logAudit(ctx, 'UPDATE', 'SHU', id, `Periode SHU ${p.fiscalYear} berstatus ${status}.`)
  return ok(next)
}

/** Basis per anggota ditarik dari transaksi (simpanan, jasa pinjaman = biaya admin, pembelian) pada tahun tersebut. */
export function deriveAnggotaBases(ctx: OpsCtx, year: number): AnggotaBasis[] {
  const s = ctx.getState()
  const inYear = (d: string) => Number(d.slice(0, 4)) <= year // saldo simpanan kumulatif
  return s.anggota.allItems
    .filter((m) => m.status === 'ACTIVE')
    .map((m) => {
      const sv = s.simpanan.allItems.filter((x) => x.memberId === m.id && inYear(x.transactionDate))
      const pinjaman = s.pinjaman.allItems.filter((l) => l.memberId === m.id)
      const pinjamanIds = new Set(pinjaman.map((l) => l.id))
      return {
        memberId: m.id, name: m.fullName ?? m.nama_lengkap ?? '',
        basicSavings: sv.filter((x) => x.type === 'POKOK').reduce((a, x) => a + x.amount, 0),
        mandatorySavings: sv.filter((x) => x.type === 'WAJIB').reduce((a, x) => a + x.amount, 0),
        remainingDebt: pinjaman.filter((l) => ['ACTIVE', 'EXTENDED'].includes(l.status)).reduce((a, l) => a + l.remainingBalance, 0),
        loanService: s.keuangan.cashTransactions
          .filter((c) => c.category === 'BIAYA_ADMIN_PINJAMAN' && c.relatedId && pinjamanIds.has(c.relatedId) && Number(c.date.slice(0, 4)) === year)
          .reduce((a, c) => a + c.amount, 0),
        purchases: s.persediaan.sales
          .filter((x) => x.memberId === m.id && Number(x.date.slice(0, 4)) === year && (x.status === 'COMPLETED' || x.status === 'POSTED'))
          .reduce((a, x) => a + x.total, 0),
        training: 0,
      }
    })
}

/** Basis dari perhitungan terakhir (snapshot) sebagai titik awal yang dapat diedit. */
export function basesFromLatestCalculation(ctx: OpsCtx): AnggotaBasis[] {
  const s = ctx.getState().shu
  const latest = s.calculations.slice().sort((a, b) => b.version - a.version)[0]
  if (!latest) return []
  return s.recipients
    .filter((r) => r.calculationId === latest.id && r.recipientType === 'MEMBER')
    .map((r) => ({
      memberId: r.memberId ?? '', name: r.nameSnapshot, basicSavings: r.basicSavingsSnapshot, mandatorySavings: r.mandatorySavingsSnapshot,
      remainingDebt: r.remainingDebtSnapshot, loanService: r.loanServiceSnapshot, purchases: r.purchasesSnapshot, training: r.trainingSnapshot,
    }))
}

export function calculateShu(
  ctx: OpsCtx,
  d: { periodId: string; schemeId: string; taxAndAdjustments?: number; notes?: string; members: AnggotaBasis[] },
): Result<ShuCalculation> {
  const s = ctx.getState()
  const period = s.shu.periods.find((p) => p.id === d.periodId)
  const scheme = s.shu.schemes.find((x) => x.id === d.schemeId)
  if (!period || !scheme) return fail('Periode atau skema tidak ditemukan.')
  if (scheme.status !== 'APPROVED') return fail('Skema harus berstatus APPROVED.')
  if (scheme.fiscalYear !== period.fiscalYear) return fail(`Skema untuk tahun ${scheme.fiscalYear} tidak boleh dipakai pada SHU tahun ${period.fiscalYear}.`)
  if (['APPROVED', 'CLOSED'].includes(period.status)) return fail('Periode SHU sudah disetujui/ditutup.')
  if (s.shu.calculations.some((c) => c.shuPeriodId === d.periodId && c.status === 'APPROVED')) return fail('Sudah ada perhitungan yang disetujui.')
  if (d.members.length === 0) return fail('Tidak ada data basis anggota.')
  const pnl = buildProfitAndLoss(s.akuntansi.accounts, s.akuntansi.journals, period.fiscalYear, '')
  const before = pnl.shuSebelumPajak
  const tax = d.taxAndAdjustments ?? pnl.pajakPenghasilan
  // Pajak yang sudah dijurnal pada PHU tidak boleh dikurangkan dua kali.
  const basis = before - tax
  if (basis <= 0) return fail(`Dasar pembagian SHU Rp${basis.toLocaleString('id-ID')} tidak positif.`)
  const version = s.shu.calculations.filter((c) => c.shuPeriodId === d.periodId).length + 1
  const id = uid('SHUC')
  const result = runShuCalculation({
    calculationId: id, distributionBasis: basis,
    components: s.shu.schemeComponents.filter((c) => c.schemeId === d.schemeId),
    members: d.members, deductionRules: s.shu.deductionRules,
  })
  if (result.errors.length) return fail(result.errors[0])
  s.shu.calculations.filter((c) => c.shuPeriodId === d.periodId && (c.status === 'DRAFT' || c.status === 'REVIEWED')).forEach((c) =>
    ctx.dispatch(shuActions.calculationSaved({ ...c, status: 'CANCELLED' })),
  )
  const calc: ShuCalculation = {
    id, shuPeriodId: d.periodId, schemeId: d.schemeId, version, operatingSurplusBeforeTax: before, taxesAndAdjustments: tax, distributionBasis: basis,
    totalAllocated: result.totalAllocated, allocationDifference: result.allocationDifference, status: 'DRAFT', calculatedBy: ctx.actor.name, notes: d.notes?.trim(),
  }
  ctx.dispatch(shuActions.calculationResultStored({ calculation: calc, allocations: result.allocations, recipients: result.recipients, recipientComponents: result.recipientComponents, deductions: result.deductions }))
  ctx.dispatch(shuActions.periodSaved({ ...period, status: 'CALCULATING' }))
  logAudit(ctx, 'CALCULATE', 'SHU', id, `Perhitungan SHU ${period.fiscalYear} versi ${version}: dasar Rp${basis.toLocaleString('id-ID')} dibagi ke ${result.recipients.length} penerima.`)
  return ok(calc)
}

export function reviewCalculation(ctx: OpsCtx, id: string, notes?: string): Result<ShuCalculation> {
  const s = ctx.getState().shu
  const c = s.calculations.find((x) => x.id === id)
  if (!c) return fail('Perhitungan tidak ditemukan.')
  if (c.status !== 'DRAFT') return fail('Hanya perhitungan DRAFT yang dapat ditinjau.')
  if (c.calculatedBy === ctx.actor.name && ctx.role !== 'ketua') return fail('Peninjau tidak boleh sama dengan penghitung (pemisahan tugas).')
  const next: ShuCalculation = { ...c, status: 'REVIEWED', reviewedBy: ctx.actor.name, notes: notes?.trim() || c.notes }
  ctx.dispatch(shuActions.calculationSaved(next))
  const p = s.periods.find((x) => x.id === c.shuPeriodId)
  if (p) ctx.dispatch(shuActions.periodSaved({ ...p, status: 'PENDING_APPROVAL' }))
  logAudit(ctx, 'VERIFY', 'SHU', id, `Perhitungan SHU versi ${c.version} ditinjau.`)
  return ok(next)
}

export function cancelCalculation(ctx: OpsCtx, id: string): Result<ShuCalculation> {
  const c = ctx.getState().shu.calculations.find((x) => x.id === id)
  if (!c) return fail('Perhitungan tidak ditemukan.')
  if (c.status === 'APPROVED') return fail('Perhitungan yang disetujui tidak dapat dibatalkan.')
  const next: ShuCalculation = { ...c, status: 'CANCELLED' }
  ctx.dispatch(shuActions.calculationSaved(next))
  logAudit(ctx, 'CANCEL', 'SHU', id, `Perhitungan SHU versi ${c.version} dibatalkan.`)
  return ok(next)
}

/**
 * Persetujuan: menetapkan hak SHU dan memposting JURNAL PENUTUP/ALOKASI:
 *  1) menutup akun pendapatan & beban ke 3401 SHU Tahun Berjalan,
 *  2) mendistribusikan 3401 ke hutang hak SHU (2101), hutang pajak (2102), dan dana/cadangan (ekuitas).
 * Pembayaran SHU kemudian hanya mengurangi 2101 dan kas, bukan beban baru.
 */
export function approveCalculation(ctx: OpsCtx, id: string, notes?: string): Result<ShuCalculation> {
  const s = ctx.getState()
  const c = s.shu.calculations.find((x) => x.id === id)
  if (!c) return fail('Perhitungan tidak ditemukan.')
  if (c.status !== 'REVIEWED') return fail('Perhitungan harus ditinjau terlebih dahulu.')
  const period = s.shu.periods.find((p) => p.id === c.shuPeriodId)
  if (!period) return fail('Periode SHU tidak ditemukan.')
  const alreadyClosed = s.akuntansi.journals.some((j) => j.status === 'POSTED' && j.type === 'CLOSING' && j.accountingPeriodId === period.accountingPeriodId)
  if (alreadyClosed) return fail('Periode akuntansi ini sudah memiliki jurnal penutup.')
  const comps = new Map(s.shu.schemeComponents.map((x) => [x.id, x]))
  const recipients = s.shu.recipients.filter((r) => r.calculationId === id)
  const recComps = s.shu.recipientDetails

  const apStart = period.startDate, apEnd = period.endDate
  const totals = totalsByAccount(s.akuntansi.journals, { from: apStart, to: apEnd, excludeTypes: ['OPENING_BALANCE', 'CLOSING'] })
  const lines: Array<{ accountingAccountId: string; debit: number; credit: number; description?: string }> = []
  let netToCurrent = 0
  for (const a of s.akuntansi.accounts.filter((x) => x.type === 'REVENUE' || x.type === 'EXPENSE')) {
    const b = naturalBalance(a, totals.get(a.id))
    if (b === 0) continue
    if (a.type === 'REVENUE') { lines.push({ accountingAccountId: a.id, debit: b, credit: 0 }); netToCurrent += b }
    else { lines.push({ accountingAccountId: a.id, debit: 0, credit: b }); netToCurrent -= b }
  }
  lines.push({ accountingAccountId: SHU_ACCOUNTS.current, debit: netToCurrent < 0 ? -netToCurrent : 0, credit: netToCurrent > 0 ? netToCurrent : 0, description: 'SHU tahun berjalan setelah pajak' })
  const deductionTotal = s.shu.deductions.filter((d) => recipients.some((r) => r.id === d.recipientResultId)).reduce((a, d) => a + d.deductionAmount, 0)
  let payable = 0
  const funds = new Map<string, number>()
  for (const r of recipients) {
    if (r.recipientType === 'FUND') {
      const comp = comps.get(recComps.find((x) => x.recipientResultId === r.id)?.schemeComponentId ?? '')
      const acc = fundAccountFor(comp?.name ?? r.nameSnapshot)
      funds.set(acc, (funds.get(acc) ?? 0) + r.grossShu)
    } else payable += r.netShu
  }
  lines.push({ accountingAccountId: SHU_ACCOUNTS.current, debit: c.totalAllocated, credit: 0, description: 'Alokasi SHU' })
  if (payable > 0) lines.push({ accountingAccountId: SHU_ACCOUNTS.payable, debit: 0, credit: payable, description: 'Hak SHU anggota (neto) & pengurus/pengawas/karyawan' })
  if (deductionTotal > 0) lines.push({ accountingAccountId: SHU_ACCOUNTS.taxPayable, debit: 0, credit: deductionTotal, description: 'Pajak SHU dipotong' })
  funds.forEach((v, acc) => lines.push({ accountingAccountId: acc, debit: 0, credit: v }))
  const j = postNewJournal(ctx, { date: apEnd, type: 'CLOSING', description: `Penutupan tahun buku ${period.fiscalYear} & alokasi SHU versi ${c.version}`, lines: lines.map((l) => ({ ...l })) })
  if (!j.ok) return j

  const next: ShuCalculation = { ...c, status: 'APPROVED', approvedBy: ctx.actor.name, approvedAt: nowStamp(), notes: notes?.trim() || c.notes }
  ctx.dispatch(shuActions.calculationSaved(next))
  s.shu.deductions.filter((d) => recipients.some((r) => r.id === d.recipientResultId) && d.status === 'DRAFT').forEach((d) => ctx.dispatch(shuActions.deductionSaved({ ...d, status: 'APPROVED' })))
  ctx.dispatch(shuActions.periodSaved({ ...period, status: 'APPROVED', decisionDate: today() }))
  logAudit(ctx, 'APPROVE', 'SHU', id, `Perhitungan SHU ${period.fiscalYear} versi ${c.version} disetujui; jurnal penutup ${j.data.number} diposting.`)
  return ok(next)
}

export function saveDeductionRule(ctx: OpsCtx, d: Omit<ShuDeductionRule, 'id' | 'appointedBy'> & { id?: string }): Result<ShuDeductionRule> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama aturan wajib diisi.')
  if (d.method === 'PERCENTAGE' && !((d.percentageValue ?? 0) > 0 && (d.percentageValue ?? 0) <= 100)) return fail('Persentase harus antara 0 dan 100.')
  if (d.method === 'FIXED_AMOUNT' && !((d.fixedAmount ?? 0) > 0)) return fail('Nominal tetap harus lebih dari 0.')
  const rule: ShuDeductionRule = { ...d, id: d.id ?? uid('DR'), appointedBy: ctx.actor.name }
  ctx.dispatch(shuActions.deductionRuleSaved(rule))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SHU', rule.id, `Aturan potongan SHU ${rule.name} ${d.id ? 'diperbarui' : 'dibuat'}. Berlaku untuk perhitungan baru berikutnya.`)
  return ok(rule)
}

export const paidAmount = (payments: ShuPayment[], recipientId: string) =>
  payments.filter((p) => p.recipientResultId === recipientId && p.status === 'COMPLETED').reduce((a, p) => a + p.amount, 0)

export function payRecipient(
  ctx: OpsCtx,
  recipientId: string,
  d: { amount: number; paymentDate: string; method: 'CASH' | 'TRANSFER'; cashBankAccountId: string; notes?: string },
): Result<ShuPayment> {
  const s = ctx.getState()
  const r = s.shu.recipients.find((x) => x.id === recipientId)
  if (!r) return fail('Penerima tidak ditemukan.')
  const calc = s.shu.calculations.find((x) => x.id === r.calculationId)
  if (!calc || calc.status !== 'APPROVED') return fail('Pembayaran hanya untuk perhitungan yang sudah disetujui.')
  if (r.recipientType === 'FUND') return fail('Dana/cadangan tidak dibayarkan kepada penerima; sudah dicatat sebagai ekuitas.')
  if (!(d.amount > 0)) return fail('Nominal harus lebih dari 0.')
  const paid = paidAmount(s.shu.payments, recipientId)
  const remaining = r.netShu - paid
  if (d.amount > remaining) return fail(`Nominal melebihi sisa hak (Rp${remaining.toLocaleString('id-ID')}).`)
  const acct = s.keuangan.cashBankAccounts.find((a) => a.id === d.cashBankAccountId)
  if (!acct || !acct.accountingAccountId) return fail('Pilih akun kas/bank yang valid.')
  if (cashBalance(s.keuangan.transactions, acct.id, acct.openingBalance, acct.openingBalanceDate) < d.amount) return fail(`Saldo ${acct.name} tidak cukup.`)
  const ftId = uid('FT')
  const j = postNewJournal(ctx, {
    date: d.paymentDate, type: 'TRANSACTION', description: `Pembayaran SHU ${r.nameSnapshot}`, financeTransactionId: ftId,
    lines: [{ accountingAccountId: SHU_ACCOUNTS.payable, debit: d.amount, credit: 0 }, { accountingAccountId: acct.accountingAccountId, debit: 0, credit: d.amount }],
  })
  if (!j.ok) return j
  const ref = `KAS-${d.paymentDate.slice(0, 4)}-${pad(s.keuangan.transactions.length + 1)}`
  ctx.dispatch(keuanganActions.transactionSaved({
    id: ftId, referenceNumber: ref, date: d.paymentDate, direction: 'EXPENSE', categoryId: 'CAT-SHU', cashBankAccountId: d.cashBankAccountId, amount: d.amount,
    description: `Pembayaran SHU ${r.nameSnapshot}`, sourceModule: 'SHU', sourceId: recipientId, status: 'POSTED', createdBy: ctx.actor.name, verifiedBy: ctx.actor.name, postedAt: nowStamp(),
  }))
  const payment: ShuPayment = {
    id: uid('SHUPAY'), recipientResultId: recipientId, paymentDate: d.paymentDate, amount: d.amount, method: d.method, cashBankAccountId: d.cashBankAccountId,
    financeTransactionId: ftId, referenceNumber: ref, status: 'COMPLETED', processedBy: ctx.actor.name, notes: d.notes?.trim(),
  }
  ctx.dispatch(shuActions.paymentSaved(payment))
  const status: ShuRecipient['paymentStatus'] = paid + d.amount >= r.netShu ? 'PAID' : 'PARTIALLY_PAID'
  ctx.dispatch(shuActions.recipientSaved({ ...r, paymentStatus: status }))
  logAudit(ctx, 'PAY', 'SHU', recipientId, `Pembayaran SHU Rp${d.amount.toLocaleString('id-ID')} kepada ${r.nameSnapshot} (${status === 'PAID' ? 'lunas' : 'sebagian'}).`)
  return ok(payment)
}
