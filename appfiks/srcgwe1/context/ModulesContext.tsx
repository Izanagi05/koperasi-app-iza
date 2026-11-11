/**
 * Facade kompatibilitas untuk modul yang masih memiliki operasi lokal.
 * Data dibaca dari Redux; view yang sudah memiliki API sebaiknya memanggil thunk slice langsung.
 */
import { useMemo } from 'react'
import { store } from '../store'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import type { OpsCtx } from '../services/ops/context'
import * as akuntansiOps from '../services/ops/accountingOps'
import * as keuanganOps from '../services/ops/financeOps'
import * as persediaanOps from '../services/ops/stockOps'
import * as inventarisOps from '../services/operasional/inventaris'
import * as shuOps from '../services/ops/shuOps'
import * as masterOps from '../services/ops/masterOps'
import * as engine from '../services/accountingEngine'
import { hasPermission } from '../services/rbac'
import type { Permission } from '../types'

type Bound<T> = {
  [K in keyof T]: T[K] extends (ctx: OpsCtx, ...args: infer A) => infer R ? (...args: A) => R : T[K]
}

function bind<T extends object>(mod: T, ctx: OpsCtx): Bound<T> {
  const out: Record<string, unknown> = {}
  for (const [key, fn] of Object.entries(mod)) {
    out[key] = typeof fn === 'function' ? (...args: unknown[]) => (fn as (...a: unknown[]) => unknown)(ctx, ...args) : fn
  }
  return out as Bound<T>
}

export function useModules() {
  const dispatch = useAppDispatch()
  const actor = useAppSelector((s) => s.autentikasi.currentUser)
  const role = useAppSelector((s) => s.autentikasi.currentRole)
  const akuntansi = useAppSelector((s) => s.akuntansi)
  const keuangan = useAppSelector((s) => s.keuangan)
  const persediaan = useAppSelector((s) => s.persediaan)
  const aset = useAppSelector((s) => s.aset)
  const shu = useAppSelector((s) => s.shu)
  const konten = useAppSelector((s) => s.konten)
  const referensi = useAppSelector((s) => s.referensi)

  const ops = useMemo(() => {
    const ctx: OpsCtx = { dispatch, getState: store.getState, actor, role }
    return {
      accounting: bind(akuntansiOps, ctx),
      finance: bind(keuanganOps, ctx),
      stock: bind(persediaanOps, ctx),
      aset: inventarisOps,
      shu: bind(shuOps, ctx),
      referensi: bind(masterOps, ctx),
    }
  }, [dispatch, actor, role])

  const can = (permission: Permission) => hasPermission(role, permission)

  return {
    actor,
    role,
    can,
    akuntansi,
    keuangan,
    persediaan,
    aset,
    accounting: akuntansi,
    finance: keuangan,
    stock: persediaan,
    inventaris: aset,
    shu,
    konten,
    referensi,
    ops,
  }
}

/**
 * Laporan keuangan dihitung dari jurnal POSTED. Satu-satunya titik yang perlu diganti
 * (mis. akuntansiApi.profitAndLoss / balanceSheet / trialBalance) jika laporan dihitung di backend.
 */
export function useFinancialStatements(year: number, koperasi: string) {
  const { accounts, journals } = useAppSelector((s) => s.akuntansi)
  return useMemo(() => {
    const asOf = `${year}-12-31`
    return {
      profitAndLoss: engine.buildProfitAndLoss(accounts, journals, year, koperasi),
      balanceSheet: engine.buildBalanceSheet(accounts, journals, asOf),
      cashFlow: engine.buildCashFlow(accounts, journals, year),
      trialBalance: engine.buildTrialBalance(accounts, journals, asOf),
    }
  }, [accounts, journals, year, koperasi])
}
