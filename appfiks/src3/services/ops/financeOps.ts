import type { CashBankAccount, FinanceTransaction, OperatingExpense } from '../../types/cooperative-modules'
import type { FinanceCategory } from '../../types/cooperative-extra'
import { financeActions } from '../../store/slices/financeSlice'
import { accountingActions } from '../../store/slices/accountingSlice'
import { audit, fail, ok, pad, postNewJournal, today, uid, nowStamp, type OpsCtx, type Result } from './context'

const nextRef = (ctx: OpsCtx, prefix: string, count: number, date: string) => `${prefix}-${date.slice(0, 4)}-${pad(count + 1)}`

/** Saldo kas/bank dari transaksi POSTED. */
export function cashBalance(txs: FinanceTransaction[], accountId: string): number {
  return txs
    .filter((t) => t.status === 'POSTED' && t.cashBankAccountId === accountId)
    .reduce((s, t) => s + (t.direction === 'INCOME' ? t.amount : t.direction === 'EXPENSE' ? -t.amount : 0), 0)
}

export interface FinanceTxDraft {
  date: string
  direction: 'INCOME' | 'EXPENSE'
  categoryId: string
  cashBankAccountId: string
  amount: number
  description: string
  /** Akun lawan; bila kosong dipakai akun pada kategori. */
  counterAccountId?: string
}

/** Catat transaksi kas sebagai DRAFT (belum menggerakkan buku besar). */
export function createFinanceTransaction(ctx: OpsCtx, d: FinanceTxDraft): Result<FinanceTransaction> {
  if (!(d.amount > 0)) return fail('Nominal harus lebih dari 0.')
  if (!d.description.trim()) return fail('Uraian wajib diisi.')
  const s = ctx.getState().finance
  const cat = s.categories.find((c) => c.id === d.categoryId)
  const acct = s.accounts.find((a) => a.id === d.cashBankAccountId)
  if (!cat || !acct) return fail('Kategori atau akun kas/bank tidak valid.')
  if (!acct.isActive) return fail('Akun kas/bank nonaktif.')
  if (cat.direction !== d.direction) return fail('Arah kategori tidak sesuai dengan jenis transaksi.')
  if (!(d.counterAccountId || cat.accountingAccountId)) return fail('Kategori belum dipetakan ke akun akuntansi; pilih akun lawan.')
  const id = uid('FT')
  const tx: FinanceTransaction & { counterAccountId?: string } = {
    id,
    referenceNumber: nextRef(ctx, 'KAS', s.transactions.length, d.date),
    date: d.date,
    direction: d.direction,
    categoryId: d.categoryId,
    cashBankAccountId: d.cashBankAccountId,
    amount: d.amount,
    description: d.description.trim(),
    sourceModule: 'MANUAL',
    sourceId: d.counterAccountId,
    status: 'PENDING_VERIFICATION',
    createdBy: ctx.actor.name,
  }
  ctx.dispatch(financeActions.transactionSaved(tx))
  audit(ctx, 'CREATE', 'KAS', id, `Transaksi kas ${tx.referenceNumber} (${d.direction === 'INCOME' ? 'masuk' : 'keluar'} Rp${d.amount.toLocaleString('id-ID')}) dicatat.`)
  return ok(tx)
}

export function verifyFinanceTransaction(ctx: OpsCtx, id: string): Result<FinanceTransaction> {
  const tx = ctx.getState().finance.transactions.find((t) => t.id === id)
  if (!tx) return fail('Transaksi tidak ditemukan.')
  if (tx.status !== 'PENDING_VERIFICATION' && tx.status !== 'DRAFT') return fail('Transaksi tidak dalam status menunggu verifikasi.')
  if (tx.createdBy === ctx.actor.name && ctx.role !== 'ketua') return fail('Pemeriksa tidak boleh sama dengan pencatat (pemisahan tugas). Mintalah ketua memverifikasi.')
  const next = { ...tx, status: 'VERIFIED' as const, verifiedBy: ctx.actor.name }
  ctx.dispatch(financeActions.transactionSaved(next))
  audit(ctx, 'VERIFY', 'KAS', id, `Transaksi kas ${tx.referenceNumber} diverifikasi.`)
  return ok(next)
}

export function postFinanceTransaction(ctx: OpsCtx, id: string): Result<FinanceTransaction> {
  const s = ctx.getState().finance
  const tx = s.transactions.find((t) => t.id === id)
  if (!tx) return fail('Transaksi tidak ditemukan.')
  if (tx.status !== 'VERIFIED') return fail('Transaksi harus diverifikasi sebelum diposting.')
  const cat = s.categories.find((c) => c.id === tx.categoryId)
  const acct = s.accounts.find((a) => a.id === tx.cashBankAccountId)
  if (!cat || !acct) return fail('Kategori atau akun kas tidak ditemukan.')
  const counter = (tx.sourceModule === 'MANUAL' && tx.sourceId) || cat.accountingAccountId
  if (!counter) return fail('Akun lawan belum ditentukan.')
  if (tx.direction === 'EXPENSE' && cashBalance(s.transactions, acct.id) < tx.amount) return fail(`Saldo ${acct.name} tidak cukup untuk pengeluaran ini.`)
  const lines =
    tx.direction === 'INCOME'
      ? [{ accountingAccountId: acct.accountingAccountId, debit: tx.amount, credit: 0 }, { accountingAccountId: counter, debit: 0, credit: tx.amount }]
      : [{ accountingAccountId: counter, debit: tx.amount, credit: 0 }, { accountingAccountId: acct.accountingAccountId, debit: 0, credit: tx.amount }]
  const j = postNewJournal(ctx, { date: tx.date, type: 'TRANSACTION', description: tx.description, lines, financeTransactionId: tx.id })
  if (!j.ok) return j
  const next = { ...tx, status: 'POSTED' as const, postedAt: nowStamp() }
  ctx.dispatch(financeActions.transactionSaved(next))
  audit(ctx, 'POST', 'KAS', id, `Transaksi kas ${tx.referenceNumber} diposting ke jurnal ${j.data.number}.`)
  return ok(next)
}

export function cancelFinanceTransaction(ctx: OpsCtx, id: string, reason: string): Result<FinanceTransaction> {
  const tx = ctx.getState().finance.transactions.find((t) => t.id === id)
  if (!tx) return fail('Transaksi tidak ditemukan.')
  if (tx.status === 'CANCELLED') return fail('Transaksi sudah dibatalkan.')
  if (!reason.trim()) return fail('Alasan pembatalan wajib diisi.')
  if (tx.status === 'POSTED') {
    const j = ctx.getState().accounting.journals.find((x) => x.financeTransactionId === tx.id && x.status === 'POSTED')
    if (j) {
      const period = ctx.getState().accounting.periods.find((p) => p.id === j.accountingPeriodId)
      if (!period || period.status !== 'OPEN') return fail('Periode jurnal sudah ditutup; transaksi tidak dapat dibatalkan.')
      ctx.dispatch(accountingActions.journalSaved({ ...j, status: 'CANCELLED', description: `${j.description} [DIBATALKAN: ${reason.trim()}]` }))
    }
  }
  const next = { ...tx, status: 'CANCELLED' as const }
  ctx.dispatch(financeActions.transactionSaved(next))
  audit(ctx, 'CANCEL', 'KAS', id, `Transaksi kas ${tx.referenceNumber} dibatalkan. Alasan: ${reason.trim()}`)
  return ok(next)
}

export function saveCashBankAccount(ctx: OpsCtx, data: Omit<CashBankAccount, 'id'> & { id?: string }): Result<CashBankAccount> {
  if (!data.name.trim()) return fail('Nama akun wajib diisi.')
  if (!ctx.getState().accounting.accounts.some((a) => a.id === data.accountingAccountId)) return fail('Akun akuntansi tidak valid.')
  if (data.type === 'BANK' && !data.accountNumber?.trim()) return fail('Nomor rekening bank wajib diisi.')
  const acct: CashBankAccount = { ...data, id: data.id ?? uid('CB'), name: data.name.trim() }
  ctx.dispatch(financeActions.accountSaved(acct))
  audit(ctx, data.id ? 'UPDATE' : 'CREATE', 'KAS', acct.id, `Akun kas/bank ${acct.name} ${data.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(acct)
}

export function saveFinanceCategory(ctx: OpsCtx, data: Omit<FinanceCategory, 'id'> & { id?: string }): Result<FinanceCategory> {
  if (!data.code.trim() || !data.name.trim()) return fail('Kode dan nama kategori wajib diisi.')
  if (ctx.getState().finance.categories.some((c) => c.code === data.code.trim() && c.id !== data.id)) return fail('Kode kategori sudah dipakai.')
  const cat: FinanceCategory = { ...data, id: data.id ?? uid('CAT'), code: data.code.trim(), name: data.name.trim() }
  ctx.dispatch(financeActions.categorySaved(cat))
  audit(ctx, data.id ? 'UPDATE' : 'CREATE', 'KAS', cat.id, `Kategori kas ${cat.name} ${data.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(cat)
}

export interface ExpenseDraft {
  date: string
  categoryId: string
  accountingAccountId: string
  description: string
  amount: number
  payee?: string
  receiptNumber?: string
  notes?: string
}

export function createExpense(ctx: OpsCtx, d: ExpenseDraft): Result<OperatingExpense> {
  if (!(d.amount > 0)) return fail('Nominal harus lebih dari 0.')
  if (!d.description.trim()) return fail('Uraian wajib diisi.')
  const acc = ctx.getState().accounting.accounts.find((a) => a.id === d.accountingAccountId)
  if (!acc || acc.type !== 'EXPENSE') return fail('Pilih akun beban yang valid.')
  const list = ctx.getState().finance.expenses
  const exp: OperatingExpense = {
    id: uid('EXP'),
    referenceNumber: nextRef(ctx, 'BYA', list.length, d.date),
    date: d.date,
    categoryId: d.categoryId,
    description: d.description.trim(),
    amount: d.amount,
    payee: d.payee?.trim(),
    receiptNumber: d.receiptNumber?.trim(),
    notes: d.notes?.trim(),
    accountingAccountId: d.accountingAccountId,
    status: 'PENDING_APPROVAL',
    recordedBy: ctx.actor.name,
  }
  ctx.dispatch(financeActions.expenseSaved(exp))
  audit(ctx, 'CREATE', 'KAS', exp.id, `Pengajuan biaya ${exp.referenceNumber} Rp${d.amount.toLocaleString('id-ID')} (${exp.description}).`)
  return ok(exp)
}

export function approveExpense(ctx: OpsCtx, id: string): Result<OperatingExpense> {
  const e = ctx.getState().finance.expenses.find((x) => x.id === id)
  if (!e) return fail('Biaya tidak ditemukan.')
  if (e.status !== 'PENDING_APPROVAL' && e.status !== 'DRAFT') return fail('Biaya tidak menunggu persetujuan.')
  const next = { ...e, status: 'APPROVED' as const }
  ctx.dispatch(financeActions.expenseSaved(next))
  audit(ctx, 'APPROVE', 'KAS', id, `Biaya ${e.referenceNumber} disetujui.`)
  return ok(next)
}

export function payExpense(ctx: OpsCtx, id: string, cashBankAccountId: string, paymentDate = today()): Result<OperatingExpense> {
  const s = ctx.getState().finance
  const e = s.expenses.find((x) => x.id === id)
  if (!e) return fail('Biaya tidak ditemukan.')
  if (e.status !== 'APPROVED') return fail('Biaya harus disetujui sebelum dibayar.')
  const acct = s.accounts.find((a) => a.id === cashBankAccountId)
  if (!acct) return fail('Pilih akun kas/bank pembayaran.')
  const expenseAcc = e.accountingAccountId ?? s.categories.find((c) => c.id === e.categoryId)?.accountingAccountId
  if (!expenseAcc) return fail('Akun beban belum ditentukan.')
  if (cashBalance(s.transactions, acct.id) < e.amount) return fail(`Saldo ${acct.name} tidak cukup.`)
  const ftId = uid('FT')
  const j = postNewJournal(ctx, {
    date: paymentDate, type: 'TRANSACTION', description: e.description, financeTransactionId: ftId,
    lines: [{ accountingAccountId: expenseAcc, debit: e.amount, credit: 0 }, { accountingAccountId: acct.accountingAccountId, debit: 0, credit: e.amount }],
  })
  if (!j.ok) return j
  ctx.dispatch(financeActions.transactionSaved({
    id: ftId, referenceNumber: nextRef(ctx, 'KAS', s.transactions.length, paymentDate), date: paymentDate, direction: 'EXPENSE',
    categoryId: e.categoryId, cashBankAccountId, amount: e.amount, description: e.description, sourceModule: 'BEBAN', sourceId: e.id,
    status: 'POSTED', createdBy: ctx.actor.name, verifiedBy: ctx.actor.name, postedAt: nowStamp(),
  }))
  const next = { ...e, status: 'PAID' as const, cashBankAccountId, financeTransactionId: ftId }
  ctx.dispatch(financeActions.expenseSaved(next))
  audit(ctx, 'PAY', 'KAS', id, `Biaya ${e.referenceNumber} dibayar dari ${acct.name}; jurnal ${j.data.number}.`)
  return ok(next)
}

export function cancelExpense(ctx: OpsCtx, id: string): Result<OperatingExpense> {
  const e = ctx.getState().finance.expenses.find((x) => x.id === id)
  if (!e) return fail('Biaya tidak ditemukan.')
  if (e.status === 'PAID') return fail('Biaya yang sudah dibayar tidak dapat dibatalkan; batalkan transaksi kasnya.')
  const next = { ...e, status: 'CANCELLED' as const }
  ctx.dispatch(financeActions.expenseSaved(next))
  audit(ctx, 'CANCEL', 'KAS', id, `Biaya ${e.referenceNumber} dibatalkan.`)
  return ok(next)
}
