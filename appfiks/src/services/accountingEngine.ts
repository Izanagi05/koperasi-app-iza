/**
 * Mesin akuntansi (fungsi murni): neraca saldo, PHU, neraca, arus kas, buku besar.
 * Semua laporan dihitung dari jurnal berstatus POSTED sehingga angka selalu bisa ditelusuri ke jurnal sumber.
 * Titik penggantian ke API: lihat hooks useFinancialStatements() di context/ModulesContext.tsx.
 */
import type { AkuntansiAccount, GeneralJournal, TrialBalanceRow } from '../types/cooperative-modules'
import type { CashFlowStatement, FinancialAmount, ProfitAndLossStatement } from '../types/cooperative-reports'

export const CASH_ACCOUNT_IDS = ['1101', '1102']
export const ACC = {
  inventory: '1301',
  receivable: '1201',
  sales: '4101',
  cogs: '5101',
  loanService: '4201',
  bankInterest: '4202',
  incomeTax: '7101',
} as const

export const rupiah = (n: number): string => {
  const sign = n < 0 ? '-' : ''
  return `${sign}Rp${Math.abs(Math.round(n)).toLocaleString('id-ID')}`
}

type Totals = Map<string, { debit: number; credit: number }>

export interface RangeOpts {
  from?: string // inklusif
  to?: string // inklusif
  excludeTypes?: GeneralJournal['type'][]
  onlyTypes?: GeneralJournal['type'][]
}

export const postedJournals = (journals: GeneralJournal[], opts: RangeOpts = {}): GeneralJournal[] =>
  (Array.isArray(journals) ? journals : []).filter(
    (j) =>
      j.status === 'POSTED' &&
      (!opts.from || j.date >= opts.from) &&
      (!opts.to || j.date <= opts.to) &&
      (!opts.excludeTypes || !opts.excludeTypes.includes(j.type)) &&
      (!opts.onlyTypes || opts.onlyTypes.includes(j.type)),
  )

export function totalsByAccount(journals: GeneralJournal[], opts: RangeOpts = {}): Totals {
  const map: Totals = new Map()
  for (const j of postedJournals(journals, opts)) {
    if (!j.lines || !Array.isArray(j.lines)) continue
    for (const l of j.lines) {
      const cur = map.get(l.accountingAccountId) ?? { debit: 0, credit: 0 }
      cur.debit += l.debit
      cur.credit += l.credit
      map.set(l.accountingAccountId, cur)
    }
  }
  return map
}

/** Saldo sesuai sisi normal akun (positif = bertambah di sisi normalnya). */
export const naturalBalance = (a: AkuntansiAccount, t?: { debit: number; credit: number }): number => {
  if (!t) return 0
  return a.normalBalance === 'DEBIT' ? t.debit - t.credit : t.credit - t.debit
}

export function buildTrialBalance(accounts: AkuntansiAccount[], journals: GeneralJournal[], asOfDate: string) {
  const safeAccounts = Array.isArray(accounts) ? accounts : []
  const totals = totalsByAccount(journals, { to: asOfDate })
  const rows: TrialBalanceRow[] = safeAccounts
    .filter((a) => totals.has(a.id) || a.isActive)
    .map((a) => {
      const t = totals.get(a.id) ?? { debit: 0, credit: 0 }
      const net = t.debit - t.credit
      return {
        accountingAccountId: a.id,
        accountCode: a.code,
        accountName: a.name,
        debit: net > 0 ? net : 0,
        credit: net < 0 ? -net : 0,
        balance: naturalBalance(a, t),
      }
    })
    .filter((r) => r.debit !== 0 || r.credit !== 0)
    .sort((a, b) => a.accountCode.localeCompare(b.accountCode))
  return {
    asOfDate,
    rows,
    totalDebit: rows.reduce((s, r) => s + r.debit, 0),
    totalCredit: rows.reduce((s, r) => s + r.credit, 0),
  }
}

const bal = (accounts: AkuntansiAccount[], totals: Totals, id: string): number => {
  const a = (Array.isArray(accounts) ? accounts : []).find((x) => x.id === id)
  return a ? naturalBalance(a, totals.get(id)) : 0
}

export function buildProfitAndLoss(
  accounts: AkuntansiAccount[],
  journals: GeneralJournal[],
  year: number,
  koperasi: string,
): ProfitAndLossStatement {
  const safeAccounts = Array.isArray(accounts) ? accounts : []
  const from = `${year}-01-01`
  const to = `${year}-12-31`
  // Jurnal penutup tidak dihitung supaya PHU tetap terbaca setelah periode ditutup.
  const t = totalsByAccount(journals, { from, to, excludeTypes: ['CLOSING', 'OPENING_BALANCE'] })
  const opening = totalsByAccount(journals, { from, to, onlyTypes: ['OPENING_BALANCE'] })
  const penjualan = bal(safeAccounts, t, ACC.sales)
  const hpp = bal(safeAccounts, t, ACC.cogs)
  const persediaanAwal = bal(safeAccounts, opening, ACC.inventory)
  const allInv = totalsByAccount(journals, { to })
  const persediaanAkhir = bal(safeAccounts, allInv, ACC.inventory)
  const pembelian = persediaanAkhir - persediaanAwal + hpp
  const jasa = bal(safeAccounts, t, ACC.loanService)
  const lain = bal(safeAccounts, t, ACC.bankInterest)
  const bebanAkun = safeAccounts.filter((a) => a.type === 'EXPENSE' && a.id !== ACC.cogs && a.id !== ACC.incomeTax)
  const bebanUsaha: FinancialAmount[] = bebanAkun
    .map((a) => ({ akun: a.name, currentYear: naturalBalance(a, t.get(a.id)), previousYear: 0 }))
    .filter((r) => r.currentYear !== 0)
  const jumlahBeban = bebanUsaha.reduce((s, r) => s + r.currentYear, 0)
  const hasilPerdagangan = penjualan - hpp
  const shuSebelumPajak = hasilPerdagangan + jasa + lain - jumlahBeban
  const pajak = bal(safeAccounts, t, ACC.incomeTax)
  return {
    koperasi,
    startDate: from,
    endDate: to,
    penjualan,
    persediaanAwal,
    pembelian,
    barangSiapDijual: persediaanAwal + pembelian,
    persediaanAkhir,
    hargaPokokPembelian: hpp,
    pendapatanPenjualanBruto: hasilPerdagangan,
    pendapatanJasaSimpanPinjam: jasa,
    partisipasiNetoAnggota: 0,
    pendapatanLain: lain,
    bebanUsaha,
    jumlahBebanUsaha: jumlahBeban,
    shuSebelumPajak,
    pajakPenghasilan: pajak,
    shuSetelahPajak: shuSebelumPajak - pajak,
  }
}

export interface BalanceSheetRow { code: string; name: string; current: number; previous: number }
export interface BalanceSheetSection { title: string; rows: BalanceSheetRow[]; total: number; previousTotal: number }
export interface BalanceSheetView {
  asOfDate: string
  assets: BalanceSheetSection
  liabilities: BalanceSheetSection
  equity: BalanceSheetSection
  totalLiabilitiesAndEquity: number
  previousTotalLiabilitiesAndEquity: number
  isBalanced: boolean
  difference: number
}

export function buildBalanceSheet(accounts: AkuntansiAccount[], journals: GeneralJournal[], asOfDate: string): BalanceSheetView {
  const safeAccounts = Array.isArray(accounts) ? accounts : []
  const safeJournals = Array.isArray(journals) ? journals : []
  const year = Number(asOfDate.slice(0, 4))
  const prevDate = `${year - 1}-12-31`
  const cur = totalsByAccount(safeJournals, { to: asOfDate })
  // Pembanding: posisi akhir tahun sebelumnya = saldo awal (jurnal OPENING_BALANCE) + transaksi sampai 31 Des tahun lalu.
  const prev = totalsByAccount(safeJournals, { to: prevDate })
  const prevOpening = totalsByAccount(safeJournals, { from: `${year}-01-01`, to: `${year}-01-01`, onlyTypes: ['OPENING_BALANCE'] })
  const prevT: Totals = new Map(prev)
  prevOpening.forEach((v, k) => {
    const c = prevT.get(k) ?? { debit: 0, credit: 0 }
    prevT.set(k, { debit: c.debit + v.debit, credit: c.credit + v.credit })
  })
  const rowsFor = (type: AkuntansiAccount['type']): BalanceSheetRow[] =>
    safeAccounts
      .filter((a) => a.type === type && a.reportPosition === 'BALANCE_SHEET')
      .map((a) => ({
        code: a.code,
        name: a.name,
        // Akun kontra (saldo normal berlawanan dengan induknya) ditampilkan negatif
        current: type === 'ASSET' && a.normalBalance === 'CREDIT' ? -naturalBalance(a, cur.get(a.id)) : naturalBalance(a, cur.get(a.id)),
        previous: type === 'ASSET' && a.normalBalance === 'CREDIT' ? -naturalBalance(a, prevT.get(a.id)) : naturalBalance(a, prevT.get(a.id)),
      }))
      .filter((r) => r.current !== 0 || r.previous !== 0)
  const sectionOf = (title: string, rows: BalanceSheetRow[]): BalanceSheetSection => ({
    title,
    rows,
    total: rows.reduce((s, r) => s + r.current, 0),
    previousTotal: rows.reduce((s, r) => s + r.previous, 0),
  })
  // SHU tahun berjalan (setelah pajak) belum ditutup ke ekuitas -> ditampilkan sebagai baris ekuitas.
  const pnl = buildProfitAndLoss(safeAccounts, safeJournals, year, '')
  const equityRows = rowsFor('EQUITY')
  const closed = safeJournals.some((j) => j.status === 'POSTED' && j.type === 'CLOSING' && j.date <= asOfDate)
  if (!closed) equityRows.push({ code: '3999', name: 'SHU Tahun Berjalan (setelah pajak)', current: pnl.shuSetelahPajak, previous: 0 })
  const assets = sectionOf('Aktiva', rowsFor('ASSET'))
  const liabilities = sectionOf('Kewajiban', rowsFor('LIABILITY'))
  const equity = sectionOf('Modal & Ekuitas', equityRows)
  const totalLE = liabilities.total + equity.total
  return {
    asOfDate,
    assets,
    liabilities,
    equity,
    totalLiabilitiesAndEquity: totalLE,
    previousTotalLiabilitiesAndEquity: liabilities.previousTotal + equity.previousTotal,
    isBalanced: Math.abs(assets.total - totalLE) < 0.5,
    difference: assets.total - totalLE,
  }
}

const FINANCING_PREFIX = ['31', '32', '33'] // simpanan, modal, dana
const INVESTING = ['1401', '1402']

export function buildCashFlow(accounts: AkuntansiAccount[], journals: GeneralJournal[], year: number): CashFlowStatement {
  const from = `${year}-01-01`
  const to = `${year}-12-31`
  const beforeTotals = totalsByAccount(journals, { to: `${year - 1}-12-31` })
  const openingJ = totalsByAccount(journals, { from, to: from, onlyTypes: ['OPENING_BALANCE'] })
  const openingCash = CASH_ACCOUNT_IDS.reduce((s, id) => {
    const b = beforeTotals.get(id) ?? { debit: 0, credit: 0 }
    const o = openingJ.get(id) ?? { debit: 0, credit: 0 }
    return s + b.debit - b.credit + o.debit - o.credit
  }, 0)
  const buckets = { operating: new Map<string, number>(), investing: new Map<string, number>(), financing: new Map<string, number>() }
  const name = (id: string) => accounts.find((a) => a.id === id)?.name ?? id
  for (const j of postedJournals(journals, { from, to, excludeTypes: ['OPENING_BALANCE', 'CLOSING'] })) {
    const cashLines = j.lines.filter((l) => CASH_ACCOUNT_IDS.includes(l.accountingAccountId))
    if (cashLines.length === 0) continue
    for (const l of j.lines.filter((x) => !CASH_ACCOUNT_IDS.includes(x.accountingAccountId))) {
      const effect = l.credit - l.debit // kredit pada akun lawan = kas masuk
      if (effect === 0) continue
      const id = l.accountingAccountId
      const bucket = FINANCING_PREFIX.some((p) => id.startsWith(p))
        ? buckets.financing
        : INVESTING.includes(id)
          ? buckets.investing
          : buckets.operating
      bucket.set(id, (bucket.get(id) ?? 0) + effect)
    }
  }
  const toRows = (m: Map<string, number>): FinancialAmount[] =>
    [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, v]) => ({ akun: name(id), currentYear: v, previousYear: 0 }))
  const operating = toRows(buckets.operating)
  const investing = toRows(buckets.investing)
  const financing = toRows(buckets.financing)
  const total = (r: FinancialAmount[]) => r.reduce((s, x) => s + x.currentYear, 0)
  const netChange = total(operating) + total(investing) + total(financing)
  return {
    startDate: from,
    endDate: to,
    openingCash,
    operating,
    investing,
    financing,
    netOperating: total(operating),
    netInvesting: total(investing),
    netFinancing: total(financing),
    netChange,
    closingCash: openingCash + netChange,
  }
}

export function buildLedger(account: AkuntansiAccount, journals: GeneralJournal[], from: string, to: string) {
  const before = totalsByAccount(journals, { to: new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10) })
  const sign = account.normalBalance === 'DEBIT' ? 1 : -1
  const b = before.get(account.id) ?? { debit: 0, credit: 0 }
  const openingBalance = sign * (b.debit - b.credit)
  let running = openingBalance
  const movements = postedJournals(journals, { from, to })
    .flatMap((j) => j.lines.filter((l) => l.accountingAccountId === account.id).map((l) => ({ j, l })))
    .map(({ j, l }) => {
      running += sign * (l.debit - l.credit)
      return { date: j.date, journalId: j.id, journalNumber: j.number, description: l.description || j.description, debit: l.debit, credit: l.credit, balance: running }
    })
  return { account, openingBalance, movements, closingBalance: running }
}

export interface JournalCheck { balanced: boolean; totalDebit: number; totalCredit: number; messages: string[] }
export function validateJournalLines(lines: Array<{ accountingAccountId: string; debit: number; credit: number }>): JournalCheck {
  const messages: string[] = []
  const valid = lines.filter((l) => l.accountingAccountId && (l.debit > 0 || l.credit > 0))
  const totalDebit = valid.reduce((s, l) => s + l.debit, 0)
  const totalCredit = valid.reduce((s, l) => s + l.credit, 0)
  if (valid.length < 2) messages.push('Jurnal minimal memiliki 2 baris akun.')
  if (lines.some((l) => l.debit > 0 && l.credit > 0)) messages.push('Satu baris tidak boleh diisi debit dan kredit sekaligus.')
  if (lines.some((l) => l.debit < 0 || l.credit < 0)) messages.push('Nominal tidak boleh negatif.')
  if (Math.round(totalDebit) !== Math.round(totalCredit)) messages.push(`Debit dan kredit belum seimbang (selisih ${rupiah(totalDebit - totalCredit)}).`)
  return { balanced: messages.length === 0, totalDebit, totalCredit, messages }
}
