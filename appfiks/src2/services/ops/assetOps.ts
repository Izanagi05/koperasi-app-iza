import type { AssetDepreciation, FixedAsset } from '../../types/cooperative-modules'
import { inventoryActions } from '../../store/slices/inventorySlice'
import { audit, fail, ok, postNewJournal, uid, type OpsCtx, type Result } from './context'

const monthsBetween = (fromDate: string, toDate: string): number => {
  const a = new Date(fromDate), b = new Date(toDate)
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1)
}

export function saveAsset(ctx: OpsCtx, d: Partial<FixedAsset> & Pick<FixedAsset, 'code' | 'name' | 'purchaseDate' | 'quantity' | 'unitPrice' | 'usefulLifeMonths'>): Result<FixedAsset> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama wajib diisi.')
  const assets = ctx.getState().inventory.assets
  if (assets.some((a) => a.code.toLowerCase() === d.code.trim().toLowerCase() && a.id !== d.id)) return fail('Kode inventaris sudah dipakai.')
  if (!(d.quantity > 0) || !(d.unitPrice > 0)) return fail('Jumlah dan harga satuan harus lebih dari 0.')
  if (!(d.usefulLifeMonths > 0)) return fail('Masa manfaat harus lebih dari 0 bulan.')
  const acquisitionCost = Math.round(d.quantity * d.unitPrice)
  const residual = d.residualValue ?? 0
  if (residual >= acquisitionCost) return fail('Nilai residu harus lebih kecil dari harga perolehan.')
  const opening = d.openingAccumulatedDepreciation ?? 0
  if (opening > acquisitionCost - residual) return fail('Akumulasi penyusutan awal melebihi nilai yang dapat disusutkan.')
  const old = assets.find((a) => a.id === d.id)
  const asset: FixedAsset = {
    id: d.id ?? uid('AST'), code: d.code.trim().toUpperCase(), name: d.name.trim(), purchaseDate: d.purchaseDate, quantity: d.quantity,
    unitPrice: d.unitPrice, acquisitionCost, residualValue: residual, usefulLifeMonths: d.usefulLifeMonths,
    depreciationMethod: 'STRAIGHT_LINE', assetAccountId: d.assetAccountId ?? '1401', accumulatedDepreciationAccountId: d.accumulatedDepreciationAccountId ?? '1402',
    depreciationExpenseAccountId: d.depreciationExpenseAccountId ?? '6108', depreciationStartDate: d.depreciationStartDate ?? d.purchaseDate,
    status: d.status ?? 'ACTIVE', openingAccumulatedDepreciation: opening, location: d.location?.trim(), responsiblePerson: d.responsiblePerson?.trim(),
  }
  ctx.dispatch(inventoryActions.assetSaved(asset))
  audit(ctx, old ? 'UPDATE' : 'CREATE', 'INVENTARIS', asset.id, `Inventaris ${asset.code} ${asset.name} ${old ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(asset)
}

/** Hitung penyusutan garis lurus untuk semua aset aktif pada periode (draf, belum dijurnal). */
export function calculateDepreciation(ctx: OpsCtx, periodId: string, assetIds?: string[]): Result<AssetDepreciation[]> {
  const s = ctx.getState()
  const period = s.accounting.periods.find((p) => p.id === periodId)
  if (!period) return fail('Periode tidak ditemukan.')
  if (period.status !== 'OPEN') return fail('Penyusutan hanya dapat dihitung pada periode OPEN.')
  const created: AssetDepreciation[] = []
  for (const a of s.inventory.assets.filter((x) => x.status === 'ACTIVE' && (!assetIds || assetIds.includes(x.id)))) {
    if (s.inventory.depreciations.some((d) => d.assetId === a.id && d.accountingPeriodId === periodId && d.status !== 'CANCELLED')) continue
    if (a.depreciationStartDate > period.endDate) continue
    const base = a.acquisitionCost - a.residualValue
    const priorPosted = s.inventory.depreciations
      .filter((d) => d.assetId === a.id && d.status === 'POSTED' && d.calculationDate < period.startDate)
      .reduce((sum, d) => sum + d.periodDepreciation, 0)
    const opening = a.openingAccumulatedDepreciation + priorPosted
    const startMonthIdx = a.depreciationStartDate > period.startDate ? a.depreciationStartDate : period.startDate
    const months = monthsBetween(startMonthIdx, period.endDate)
    const monthly = base / a.usefulLifeMonths
    const dep = Math.max(0, Math.min(Math.round(monthly * months), base - opening))
    const d: AssetDepreciation = {
      id: uid('DEP'), assetId: a.id, accountingPeriodId: periodId, calculationDate: period.endDate, acquisitionCostSnapshot: a.acquisitionCost,
      openingAccumulatedDepreciation: opening, periodDepreciation: dep, closingAccumulatedDepreciation: opening + dep,
      closingBookValue: a.acquisitionCost - (opening + dep), status: 'DRAFT', calculatedBy: ctx.actor.name,
    }
    ctx.dispatch(inventoryActions.depreciationSaved(d))
    created.push(d)
  }
  if (created.length === 0) return fail('Tidak ada aset baru yang perlu dihitung (semua sudah dihitung atau tidak aktif).')
  audit(ctx, 'CALCULATE', 'INVENTARIS', periodId, `Penyusutan ${created.length} aset dihitung untuk ${period.name}.`)
  return ok(created)
}

export function postDepreciation(ctx: OpsCtx, id: string): Result<AssetDepreciation> {
  const s = ctx.getState()
  const d = s.inventory.depreciations.find((x) => x.id === id)
  if (!d) return fail('Data penyusutan tidak ditemukan.')
  if (d.status !== 'DRAFT') return fail('Hanya penyusutan DRAFT yang dapat diposting.')
  const a = s.inventory.assets.find((x) => x.id === d.assetId)
  if (!a) return fail('Aset tidak ditemukan.')
  if (d.periodDepreciation <= 0) return fail('Nilai penyusutan 0; tidak ada yang diposting.')
  const j = postNewJournal(ctx, {
    date: d.calculationDate, type: 'DEPRECIATION', description: `Penyusutan ${a.name} (${a.code})`,
    lines: [
      { accountingAccountId: a.depreciationExpenseAccountId, debit: d.periodDepreciation, credit: 0 },
      { accountingAccountId: a.accumulatedDepreciationAccountId, debit: 0, credit: d.periodDepreciation },
    ],
  })
  if (!j.ok) return j
  const next: AssetDepreciation = { ...d, status: 'POSTED', journalId: j.data.id }
  ctx.dispatch(inventoryActions.depreciationSaved(next))
  audit(ctx, 'POST', 'INVENTARIS', id, `Penyusutan ${a.code} Rp${d.periodDepreciation.toLocaleString('id-ID')} diposting ke jurnal ${j.data.number}.`)
  return ok(next)
}

export function cancelDepreciation(ctx: OpsCtx, id: string): Result<AssetDepreciation> {
  const d = ctx.getState().inventory.depreciations.find((x) => x.id === id)
  if (!d) return fail('Data tidak ditemukan.')
  if (d.status !== 'DRAFT') return fail('Hanya draf yang dapat dibatalkan.')
  const next: AssetDepreciation = { ...d, status: 'CANCELLED' }
  ctx.dispatch(inventoryActions.depreciationSaved(next))
  audit(ctx, 'CANCEL', 'INVENTARIS', id, 'Draf penyusutan dibatalkan.')
  return ok(next)
}

/** Daftar inventaris sesuai kolom DAFTAR INVENTARIS pada Excel. */
export function inventoryRegister(assets: FixedAsset[], depreciations: AssetDepreciation[], year: number) {
  return assets.map((a) => {
    const posted = depreciations.filter((d) => d.assetId === a.id && d.status === 'POSTED')
    const prior = a.openingAccumulatedDepreciation + posted.filter((d) => Number(d.calculationDate.slice(0, 4)) < year).reduce((s, d) => s + d.periodDepreciation, 0)
    const current = posted.filter((d) => Number(d.calculationDate.slice(0, 4)) === year).reduce((s, d) => s + d.periodDepreciation, 0)
    return {
      id: a.id, kodeBarang: a.code, namaBarang: a.name, tanggalPembelian: a.purchaseDate, jumlahBarang: a.quantity,
      hargaSatuan: a.unitPrice, jumlahHargaPembelian: a.acquisitionCost, taksiranUmurTahun: a.usefulLifeMonths / 12,
      akumulasiPenyusutanTahunLalu: prior, penyusutanTahunBerjalan: current, jumlahAkumulasiPenyusutan: prior + current,
      nilaiBuku: a.acquisitionCost - prior - current,
    }
  })
}
