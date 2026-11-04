/**
 * Facade untuk modul akuntansi, keuangan, persediaan, inventaris, SHU, konten, dan master.
 * Pola sama dengan AppContext (useApp): komponen memanggil fungsi, fungsi menyusun payload
 * (services/ops/*) lalu men-dispatch aksi slice Redux. Ganti isi fungsi ops dengan pemanggilan
 * API (services/api/*) + dispatch hasilnya saat backend tersedia.
 */
import { useMemo } from 'react'
import { store } from '../store'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import type { OpsCtx } from '../services/ops/context'
import * as accountingOps from '../services/ops/accountingOps'
import * as financeOps from '../services/ops/financeOps'
import * as stockOps from '../services/ops/stockOps'
import * as assetOps from '../services/ops/assetOps'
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
  const actor = useAppSelector((s) => s.auth.currentUser)
  const role = useAppSelector((s) => s.auth.currentRole)
  const accounting = useAppSelector((s) => s.accounting)
  const finance = useAppSelector((s) => s.finance)
  const stock = useAppSelector((s) => s.stock)
  const inventory = useAppSelector((s) => s.inventory)
  const shu = useAppSelector((s) => s.shu)
  const cms = useAppSelector((s) => s.cms)
  const master = useAppSelector((s) => s.master)

  const ops = useMemo(() => {
    const ctx: OpsCtx = { dispatch, getState: store.getState, actor, role }
    return {
      accounting: bind(accountingOps, ctx),
      finance: bind(financeOps, ctx),
      stock: bind(stockOps, ctx),
      asset: bind(assetOps, ctx),
      shu: bind(shuOps, ctx),
      master: bind(masterOps, ctx),
    }
  }, [dispatch, actor, role])

  const can = (permission: Permission) => hasPermission(role, permission)

  return { actor, role, can, accounting, finance, stock, inventory, shu, cms, master, ops }
}

/**
 * Laporan keuangan dihitung dari jurnal POSTED. Satu-satunya titik yang perlu diganti
 * (mis. accountingApi.profitAndLoss / balanceSheet / trialBalance) jika laporan dihitung di backend.
 */
export function useFinancialStatements(year: number, koperasi: string) {
  const { accounts, journals } = useAppSelector((s) => s.accounting)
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
