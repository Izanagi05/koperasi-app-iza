import type { AccountingAccount, AccountingPeriod, GeneralJournal, JournalLine } from '../../types/cooperative-modules'
import { accountingActions } from '../../store/slices/accountingSlice'
import { validateJournalLines, totalsByAccount } from '../accountingEngine'
import { audit, fail, nowStamp, ok, pad, periodFor, uid, nextJournalNumber, type OpsCtx, type Result } from './context'

export interface JournalDraft {
  id?: string
  date: string
  type: GeneralJournal['type']
  description: string
  lines: Array<Omit<JournalLine, 'id'>>
}

/** Simpan jurnal manual sebagai DRAFT (baru atau ubah). Jurnal POSTED tidak boleh diubah. */
export function saveJournalDraft(ctx: OpsCtx, draft: JournalDraft): Result<GeneralJournal> {
  const existing = draft.id ? ctx.getState().accounting.journals.find((j) => j.id === draft.id) : undefined
  if (existing && existing.status !== 'DRAFT') return fail('Hanya jurnal berstatus DRAFT yang dapat diubah. Gunakan pembatalan + jurnal koreksi.')
  if (!draft.description.trim()) return fail('Uraian jurnal wajib diisi.')
  const period = periodFor(ctx, draft.date)
  if (!period) return fail('Tanggal jurnal tidak berada pada periode akuntansi manapun.')
  const check = validateJournalLines(draft.lines)
  if (!check.balanced) return fail(check.messages[0])
  const lines = draft.lines.filter((l) => l.debit > 0 || l.credit > 0)
  const id = existing?.id ?? uid('JRN')
  const journal: GeneralJournal = {
    id,
    number: existing?.number ?? nextJournalNumber(ctx, draft.date),
    accountingPeriodId: period.id,
    date: draft.date,
    type: draft.type,
    description: draft.description.trim(),
    financeTransactionId: existing?.financeTransactionId,
    status: 'DRAFT',
    createdBy: existing?.createdBy ?? ctx.actor.name,
    lines: lines.map((l, i) => ({ ...l, id: `${id}-L${i + 1}` })),
    totalDebit: check.totalDebit,
    totalCredit: check.totalCredit,
  }
  ctx.dispatch(accountingActions.journalSaved(journal))
  audit(ctx, existing ? 'UPDATE' : 'CREATE', 'AKUNTANSI', id, `Jurnal ${journal.number} disimpan sebagai draf.`)
  return ok(journal)
}

export function postJournal(ctx: OpsCtx, id: string): Result<GeneralJournal> {
  const j = ctx.getState().accounting.journals.find((x) => x.id === id)
  if (!j) return fail('Jurnal tidak ditemukan.')
  if (j.status !== 'DRAFT') return fail('Hanya jurnal DRAFT yang dapat diposting.')
  const period = ctx.getState().accounting.periods.find((p) => p.id === j.accountingPeriodId)
  if (!period || period.status !== 'OPEN') return fail('Periode jurnal tidak terbuka.')
  const check = validateJournalLines(j.lines)
  if (!check.balanced) return fail(check.messages[0])
  const posted: GeneralJournal = { ...j, status: 'POSTED', postedBy: ctx.actor.name, postedAt: nowStamp() }
  ctx.dispatch(accountingActions.journalSaved(posted))
  audit(ctx, 'POST', 'AKUNTANSI', id, `Jurnal ${j.number} diposting (${j.description}).`)
  return ok(posted)
}

export function cancelJournal(ctx: OpsCtx, id: string, reason: string): Result<GeneralJournal> {
  const j = ctx.getState().accounting.journals.find((x) => x.id === id)
  if (!j) return fail('Jurnal tidak ditemukan.')
  if (j.status === 'CANCELLED') return fail('Jurnal sudah dibatalkan.')
  if (!reason.trim()) return fail('Alasan pembatalan wajib diisi.')
  if (j.status === 'POSTED') {
    const period = ctx.getState().accounting.periods.find((p) => p.id === j.accountingPeriodId)
    if (!period || period.status !== 'OPEN') return fail('Periode jurnal sudah ditutup; buat jurnal koreksi pada periode terbuka.')
    if (j.financeTransactionId) return fail('Jurnal ini berasal dari transaksi kas. Batalkan lewat transaksi kas terkait.')
  }
  const cancelled: GeneralJournal = { ...j, status: 'CANCELLED', description: `${j.description} [DIBATALKAN: ${reason.trim()}]` }
  ctx.dispatch(accountingActions.journalSaved(cancelled))
  audit(ctx, 'CANCEL', 'AKUNTANSI', id, `Jurnal ${j.number} dibatalkan. Alasan: ${reason.trim()}`)
  return ok(cancelled)
}

export function saveAccount(ctx: OpsCtx, data: Omit<AccountingAccount, 'id'> & { id?: string }): Result<AccountingAccount> {
  const accounts = ctx.getState().accounting.accounts
  if (!/^\d{3,6}$/.test(data.code)) return fail('Kode akun harus 3-6 digit angka.')
  if (!data.name.trim()) return fail('Nama akun wajib diisi.')
  if (accounts.some((a) => a.code === data.code && a.id !== data.id)) return fail(`Kode akun ${data.code} sudah dipakai.`)
  if (data.id) {
    const used = ctx.getState().accounting.journals.some((j) => j.status === 'POSTED' && j.lines.some((l) => l.accountingAccountId === data.id))
    const old = accounts.find((a) => a.id === data.id)
    if (used && old && (old.type !== data.type || old.normalBalance !== data.normalBalance))
      return fail('Akun sudah dipakai jurnal; jenis dan saldo normal tidak boleh diubah.')
  }
  const account: AccountingAccount = { ...data, id: data.id ?? data.code, name: data.name.trim() }
  ctx.dispatch(accountingActions.accountSaved(account))
  audit(ctx, data.id ? 'UPDATE' : 'CREATE', 'AKUNTANSI', account.id, `Akun ${account.code} ${account.name} ${data.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(account)
}

export function savePeriod(ctx: OpsCtx, data: { id?: string; name: string; startDate: string; endDate: string }): Result<AccountingPeriod> {
  if (!data.name.trim() || !data.startDate || !data.endDate) return fail('Nama, tanggal mulai, dan tanggal akhir wajib diisi.')
  if (data.endDate <= data.startDate) return fail('Tanggal akhir harus setelah tanggal mulai.')
  const periods = ctx.getState().accounting.periods
  if (periods.some((p) => p.id !== data.id && data.startDate <= p.endDate && data.endDate >= p.startDate)) return fail('Rentang tanggal bertumpukan dengan periode lain.')
  const existing = periods.find((p) => p.id === data.id)
  if (existing && existing.status !== 'DRAFT' && existing.status !== 'OPEN') return fail('Periode yang sudah ditutup tidak dapat diubah.')
  const period: AccountingPeriod = existing
    ? { ...existing, name: data.name.trim(), startDate: data.startDate, endDate: data.endDate }
    : { id: uid('PER'), name: data.name.trim(), startDate: data.startDate, endDate: data.endDate, status: 'OPEN' }
  ctx.dispatch(accountingActions.periodSaved(period))
  audit(ctx, existing ? 'UPDATE' : 'CREATE', 'AKUNTANSI', period.id, `Periode ${period.name} ${existing ? 'diperbarui' : 'dibuat'}.`)
  return ok(period)
}

export function closePeriod(ctx: OpsCtx, id: string, lock = false): Result<AccountingPeriod> {
  const p = ctx.getState().accounting.periods.find((x) => x.id === id)
  if (!p) return fail('Periode tidak ditemukan.')
  if (p.status === 'LOCKED') return fail('Periode sudah dikunci.')
  const drafts = ctx.getState().accounting.journals.filter((j) => j.accountingPeriodId === id && j.status === 'DRAFT').length
  if (drafts > 0) return fail(`Masih ada ${drafts} jurnal DRAFT pada periode ini. Posting atau batalkan terlebih dahulu.`)
  const tb = totalsByAccount(ctx.getState().accounting.journals, { from: p.startDate, to: p.endDate })
  const d = [...tb.values()].reduce((s, v) => s + v.debit, 0)
  const c = [...tb.values()].reduce((s, v) => s + v.credit, 0)
  if (Math.round(d) !== Math.round(c)) return fail('Neraca saldo periode tidak seimbang.')
  const next: AccountingPeriod = { ...p, status: lock ? 'LOCKED' : 'CLOSED', closedBy: ctx.actor.name, closedAt: nowStamp() }
  ctx.dispatch(accountingActions.periodSaved(next))
  audit(ctx, 'CLOSE', 'AKUNTANSI', id, `Periode ${p.name} ${lock ? 'dikunci' : 'ditutup'}.`)
  return ok(next)
}

export function reopenPeriod(ctx: OpsCtx, id: string): Result<AccountingPeriod> {
  const p = ctx.getState().accounting.periods.find((x) => x.id === id)
  if (!p) return fail('Periode tidak ditemukan.')
  if (p.status !== 'CLOSED') return fail('Hanya periode berstatus CLOSED yang dapat dibuka kembali.')
  const next: AccountingPeriod = { ...p, status: 'OPEN', closedBy: undefined, closedAt: undefined }
  ctx.dispatch(accountingActions.periodSaved(next))
  audit(ctx, 'UPDATE', 'AKUNTANSI', id, `Periode ${p.name} dibuka kembali.`)
  return ok(next)
}

/** Simpan saldo awal: mengganti jurnal OPENING_BALANCE pada periode (hanya bila periode OPEN). */
export function saveOpeningBalances(
  ctx: OpsCtx,
  periodId: string,
  balances: Array<{ accountId: string; debit: number; credit: number }>,
): Result<GeneralJournal> {
  const period = ctx.getState().accounting.periods.find((p) => p.id === periodId)
  if (!period) return fail('Periode tidak ditemukan.')
  if (period.status !== 'OPEN') return fail('Saldo awal hanya dapat diubah pada periode OPEN.')
  const lines = balances.filter((b) => b.debit > 0 || b.credit > 0)
  const check = validateJournalLines(lines.map((b) => ({ accountingAccountId: b.accountId, debit: b.debit, credit: b.credit })))
  if (!check.balanced) return fail(check.messages[0])
  const hasOtherTx = ctx.getState().accounting.journals.some((j) => j.accountingPeriodId === periodId && j.type !== 'OPENING_BALANCE' && j.status === 'POSTED')
  const existing = ctx.getState().accounting.journals.find((j) => j.accountingPeriodId === periodId && j.type === 'OPENING_BALANCE' && j.status !== 'CANCELLED')
  const id = existing?.id ?? uid('JRN')
  const journal: GeneralJournal = {
    id,
    number: existing?.number ?? `JU-${period.startDate.slice(0, 4)}-${pad(ctx.getState().accounting.journals.length + 1)}`,
    accountingPeriodId: periodId,
    date: period.startDate,
    type: 'OPENING_BALANCE',
    description: `Saldo awal ${period.name}`,
    status: 'POSTED',
    createdBy: existing?.createdBy ?? ctx.actor.name,
    postedBy: ctx.actor.name,
    postedAt: nowStamp(),
    lines: lines.map((b, i) => ({ id: `${id}-L${i + 1}`, accountingAccountId: b.accountId, debit: b.debit, credit: b.credit })),
    totalDebit: check.totalDebit,
    totalCredit: check.totalCredit,
  }
  ctx.dispatch(accountingActions.journalSaved(journal))
  audit(ctx, existing ? 'UPDATE' : 'CREATE', 'AKUNTANSI', id, `Saldo awal ${period.name} disimpan${hasOtherTx ? ' (periode sudah memiliki transaksi - laporan ikut berubah)' : ''}.`)
  return ok(journal)
}
