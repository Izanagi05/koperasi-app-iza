/**
 * Konteks operasi domain. Operasi (services/ops/*) adalah fungsi biasa yang menyusun payload,
 * memvalidasi aturan bisnis, lalu men-dispatch aksi slice Redux. Pola ini sama dengan AppContext
 * -> cooperativeService -> cooperativeSlice, hanya dipecah per modul.
 */
import type { AppDispatch, RootState } from '../../store'
import type { LogAuditLog, Pengguna, PenggunaRole } from '../../types'
import type { GeneralJournal, JournalLine } from '../../types/cooperative-modules'
import { akuntansiActions } from '../../store/slices/akuntansiSlice'
import { koperasiActions } from '../../store/slices/koperasiSlice'
import { createLogAuditLog } from '../cooperativeService'

export interface OpsCtx {
  dispatch: AppDispatch
  getState: () => RootState
  actor: Pengguna
  role: PenggunaRole
}

export type Result<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; message: string }
export const ok = <T = undefined>(data?: T, message?: string): Result<T> => ({ ok: true, data: data as T, message })
export const fail = (message: string): { ok: false; message: string } => ({ ok: false, message })

export const today = (): string => new Date().toISOString().slice(0, 10)
export const nowStamp = (): string => new Date().toISOString().replace('T', ' ').slice(0, 19)
export const uid = (prefix: string): string => `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`
export const pad = (n: number, w = 3): string => String(n).padStart(w, '0')

export function logAudit(
  ctx: OpsCtx,
  action: LogAuditLog['action'],
  module: LogAuditLog['module'],
  entityId: string,
  description: string,
): void {
  ctx.dispatch(koperasiActions.auditRecorded(createLogAuditLog(ctx.actor, ctx.role, action, module, entityId, description)))
}

/** Periode akuntansi yang memuat tanggal. */
export const periodFor = (ctx: OpsCtx, date: string) =>
  ctx.getState().akuntansi.periods.find((p) => date >= p.startDate && date <= p.endDate)

export function nextJournalNumber(ctx: OpsCtx, date: string): string {
  const year = date.slice(0, 4)
  const count = ctx.getState().akuntansi.journals.filter((j) => j.number.startsWith(`JU-${year}-`)).length
  return `JU-${year}-${pad(count + 1)}`
}

/** Membuat jurnal berstatus POSTED. Menolak bila periode tidak ada/tertutup atau jurnal tidak seimbang. */
export function postNewJournal(
  ctx: OpsCtx,
  input: {
    date: string
    type: GeneralJournal['type']
    description: string
    lines: Array<Omit<JournalLine, 'id'>>
    financeTransactionId?: string
  },
): Result<GeneralJournal> {
  const period = periodFor(ctx, input.date)
  if (!period) return fail(`Tidak ada periode akuntansi untuk tanggal ${input.date}.`)
  if (period.status !== 'OPEN') return fail(`Periode "${period.name}" berstatus ${period.status}; jurnal baru tidak dapat diposting.`)
  const lines = input.lines.filter((l) => l.debit > 0 || l.credit > 0)
  const totalDebit = lines.reduce((s, l) => s + l.debit, 0)
  const totalCredit = lines.reduce((s, l) => s + l.credit, 0)
  if (lines.length < 2 || Math.round(totalDebit) !== Math.round(totalCredit)) return fail('Jurnal tidak seimbang atau kurang dari 2 baris.')
  const id = uid('JRN')
  const journal: GeneralJournal = {
    id,
    number: nextJournalNumber(ctx, input.date),
    accountingPeriodId: period.id,
    date: input.date,
    type: input.type,
    description: input.description,
    financeTransactionId: input.financeTransactionId,
    status: 'POSTED',
    createdBy: ctx.actor.name,
    postedBy: ctx.actor.name,
    postedAt: nowStamp(),
    lines: lines.map((l, i) => ({ ...l, id: `${id}-L${i + 1}` })),
    totalDebit,
    totalCredit,
  }
  ctx.dispatch(akuntansiActions.journalSaved(journal))
  return ok(journal)
}
