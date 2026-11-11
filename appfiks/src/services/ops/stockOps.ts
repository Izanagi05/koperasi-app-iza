import type {
  MerchandiseCategory, MerchandiseDocumentLine, MerchandiseItem, MerchandisePurchase, MerchandiseSale, PersediaanMovement,
} from '../../types/cooperative-modules'
import { persediaanActions } from '../../store/slices/persediaanSlice'
import type { MonthlyPersediaanRecapRow } from '../api/unitUsahaApi'
import { keuanganActions } from '../../store/slices/keuanganSlice'
import { ACC } from '../accountingEngine'
import { cashBalance } from './financeOps'
import { logAudit, fail, ok, pad, postNewJournal, today, uid, nowStamp, type OpsCtx, type Result } from './context'

export interface DocLineDraft { itemId: string; quantity: number; unitPrice: number }

const buildLines = (ctx: OpsCtx, lines: DocLineDraft[], sale: boolean): Result<MerchandiseDocumentLine[]> => {
  const items = ctx.getState().persediaan.items
  const valid = lines.filter((l) => l.itemId && l.quantity > 0)
  if (valid.length === 0) return fail('Tambahkan minimal satu baris barang dengan jumlah > 0.')
  const out: MerchandiseDocumentLine[] = []
  for (const [i, l] of valid.entries()) {
    const it = items.find((x) => x.id === l.itemId)
    if (!it) return fail('Barang tidak ditemukan.')
    if (!Number.isInteger(l.quantity) && it.unit === 'pcs') return fail(`Jumlah ${it.name} harus bulat.`)
    if (!(l.unitPrice >= 0)) return fail('Harga tidak valid.')
    out.push({
      id: `L-${i + 1}`, itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice, subtotal: Math.round(l.quantity * l.unitPrice),
      ...(sale ? { costOfGoodsUnit: it.averageCost, subtotalCostOfGoods: Math.round(l.quantity * it.averageCost) } : {}),
    })
  }
  return ok(out)
}
const total = (ls: MerchandiseDocumentLine[]) => ls.reduce((s, l) => s + l.subtotal, 0)

export function saveMerchCategory(ctx: OpsCtx, data: Omit<MerchandiseCategory, 'id'> & { id?: string }): Result<MerchandiseCategory> {
  if (!data.code.trim() || !data.name.trim()) return fail('Kode dan nama kategori wajib diisi.')
  if (ctx.getState().persediaan.categories.some((c) => c.code.toLowerCase() === data.code.trim().toLowerCase() && c.id !== data.id)) return fail('Kode kategori sudah dipakai.')
  const cat = { ...data, id: data.id ?? uid('MC'), code: data.code.trim().toUpperCase(), name: data.name.trim() }
  ctx.dispatch(persediaanActions.categorySaved(cat))
  logAudit(ctx, data.id ? 'UPDATE' : 'CREATE', 'PERSEDIAAN', cat.id, `Kategori barang ${cat.name} ${data.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(cat)
}

export function saveItem(ctx: OpsCtx, data: Omit<MerchandiseItem, 'id' | 'currentStock' | 'averageCost'> & { id?: string; averageCost?: number }): Result<MerchandiseItem> {
  if (!data.code.trim() || !data.name.trim() || !data.unit.trim()) return fail('Kode, nama, dan satuan wajib diisi.')
  const items = ctx.getState().persediaan.items
  if (items.some((i) => i.code.toLowerCase() === data.code.trim().toLowerCase() && i.id !== data.id)) return fail('Kode barang sudah dipakai.')
  if (!(data.sellingPrice >= 0)) return fail('Harga jual tidak valid.')
  const old = items.find((i) => i.id === data.id)
  const item: MerchandiseItem = {
    ...data,
    id: data.id ?? uid('ITM'),
    code: data.code.trim().toUpperCase(),
    name: data.name.trim(),
    currentStock: old?.currentStock ?? 0,
    averageCost: old?.averageCost ?? data.averageCost ?? 0,
  }
  ctx.dispatch(persediaanActions.itemSaved(item))
  logAudit(ctx, old ? 'UPDATE' : 'CREATE', 'PERSEDIAAN', item.id, `Barang ${item.code} ${item.name} ${old ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(item)
}

export function createPurchase(ctx: OpsCtx, d: { date: string; supplierName: string; invoiceNumber?: string; notes?: string; lines: DocLineDraft[] }): Result<MerchandisePurchase> {
  if (!d.supplierName.trim()) return fail('Nama pemasok wajib diisi.')
  const ls = buildLines(ctx, d.lines, false)
  if (!ls.ok) return ls
  const list = ctx.getState().persediaan.purchases
  const p: MerchandisePurchase = {
    id: uid('PUR'), number: `PB-${d.date.slice(0, 4)}-${pad(list.length + 1)}`, date: d.date, supplierName: d.supplierName.trim(),
    invoiceNumber: d.invoiceNumber?.trim(), lines: ls.data, total: total(ls.data), status: 'DRAFT', recordedBy: ctx.actor.name, notes: d.notes?.trim(),
  }
  ctx.dispatch(persediaanActions.purchaseSaved(p))
  logAudit(ctx, 'CREATE', 'PERSEDIAAN', p.id, `Pembelian ${p.number} dari ${p.supplierName} Rp${p.total.toLocaleString('id-ID')} (draf).`)
  return ok(p)
}

/** Barang diterima: stok bertambah, harga pokok rata-rata (moving average) dihitung ulang. */
export function receivePurchase(ctx: OpsCtx, id: string): Result<MerchandisePurchase> {
  const p = ctx.getState().persediaan.purchases.find((x) => x.id === id)
  if (!p) return fail('Pembelian tidak ditemukan.')
  if (p.status !== 'DRAFT') return fail('Hanya pembelian DRAFT yang dapat diterima.')
  const movements: PersediaanMovement[] = []
  for (const l of p.lines) {
    const it = ctx.getState().persediaan.items.find((x) => x.id === l.itemId)
    if (!it) return fail('Barang pada baris pembelian tidak ditemukan.')
    const newPersediaan = it.currentStock + l.quantity
    const avg = newPersediaan > 0 ? (it.currentStock * it.averageCost + l.quantity * l.unitPrice) / newPersediaan : l.unitPrice
    ctx.dispatch(persediaanActions.itemSaved({ ...it, currentStock: newPersediaan, averageCost: Math.round(avg * 100) / 100 }))
    movements.push({
      id: uid('MV'), itemId: l.itemId, date: p.date, type: 'PURCHASE_IN', quantityIn: l.quantity, quantityOut: 0,
      unitCost: l.unitPrice, value: l.subtotal, sourceModule: 'PURCHASE', sourceId: p.id, createdBy: ctx.actor.name,
    })
  }
  ctx.dispatch(persediaanActions.movementsAdded(movements))
  ctx.dispatch(persediaanActions.purchaseSaved({ ...p, status: 'RECEIVED' }))
  logAudit(ctx, 'UPDATE', 'PERSEDIAAN', id, `Barang pembelian ${p.number} diterima; stok diperbarui.`)
  return ok({ ...p, status: 'RECEIVED' })
}

export function postPurchase(ctx: OpsCtx, id: string, cashBankAccountId: string): Result<MerchandisePurchase> {
  const s = ctx.getState()
  const p = s.persediaan.purchases.find((x) => x.id === id)
  if (!p) return fail('Pembelian tidak ditemukan.')
  if (p.status !== 'RECEIVED') return fail('Terima barang terlebih dahulu sebelum diposting.')
  const acct = s.keuangan.cashBankAccounts.find((a) => a.id === cashBankAccountId)
  if (!acct || !acct.accountingAccountId) return fail('Pilih akun kas/bank pembayaran yang valid.')
  if (cashBalance(s.keuangan.transactions, acct.id, acct.openingBalance, acct.openingBalanceDate) < p.total) return fail(`Saldo ${acct.name} tidak cukup.`)
  const ftId = uid('FT')
  const j = postNewJournal(ctx, {
    date: p.date, type: 'TRANSACTION', description: `Pembelian barang dagangan ${p.supplierName} (${p.number})`, financeTransactionId: ftId,
    lines: [{ accountingAccountId: ACC.inventory, debit: p.total, credit: 0 }, { accountingAccountId: acct.accountingAccountId, debit: 0, credit: p.total }],
  })
  if (!j.ok) return j
  ctx.dispatch(keuanganActions.transactionSaved({
    id: ftId, referenceNumber: `KAS-${p.date.slice(0, 4)}-${pad(s.keuangan.transactions.length + 1)}`, date: p.date, direction: 'EXPENSE',
    categoryId: 'CAT-BELI', cashBankAccountId, amount: p.total, description: `Pembelian ${p.number}`, sourceModule: 'PERSEDIAAN', sourceId: p.id,
    status: 'POSTED', createdBy: ctx.actor.name, verifiedBy: ctx.actor.name, postedAt: nowStamp(),
  }))
  const next = { ...p, status: 'POSTED' as const, financeTransactionId: ftId }
  ctx.dispatch(persediaanActions.purchaseSaved(next))
  logAudit(ctx, 'POST', 'PERSEDIAAN', id, `Pembelian ${p.number} diposting ke kas & jurnal ${j.data.number}.`)
  return ok(next)
}

export function cancelPurchase(ctx: OpsCtx, id: string): Result<MerchandisePurchase> {
  const p = ctx.getState().persediaan.purchases.find((x) => x.id === id)
  if (!p) return fail('Pembelian tidak ditemukan.')
  if (p.status !== 'DRAFT') return fail('Hanya pembelian DRAFT yang dapat dibatalkan.')
  ctx.dispatch(persediaanActions.purchaseSaved({ ...p, status: 'CANCELLED' }))
  logAudit(ctx, 'CANCEL', 'PERSEDIAAN', id, `Pembelian ${p.number} dibatalkan.`)
  return ok({ ...p, status: 'CANCELLED' as const })
}

export function createSale(ctx: OpsCtx, d: { date: string; memberId?: string; buyerName?: string; notes?: string; lines: DocLineDraft[] }): Result<MerchandiseSale> {
  const s = ctx.getState()
  const anggota = d.memberId ? s.anggota.allItems.find((m) => m.id === d.memberId) : undefined
  if (d.memberId && !anggota) return fail('Anggota pembeli tidak ditemukan.')
  if (anggota && anggota.status !== 'ACTIVE') return fail('Pembeli bukan anggota aktif.')
  const buyer = anggota?.fullName ?? d.buyerName?.trim()
  if (!buyer) return fail('Isi nama pembeli atau pilih anggota.')
  const ls = buildLines(ctx, d.lines, true)
  if (!ls.ok) return ls
  for (const l of ls.data) {
    const it = s.persediaan.items.find((x) => x.id === l.itemId)!
    const requested = ls.data.filter((x) => x.itemId === l.itemId).reduce((a, x) => a + x.quantity, 0)
    if (requested > it.currentStock) return fail(`Stok ${it.name} tidak cukup (tersedia ${it.currentStock} ${it.unit}).`)
  }
  const list = s.persediaan.sales
  const sale: MerchandiseSale = {
    id: uid('SAL'), number: `PJ-${d.date.slice(0, 4)}-${pad(list.length + 1)}`, date: d.date, memberId: d.memberId, buyerName: buyer,
    lines: ls.data, total: total(ls.data), status: 'DRAFT', recordedBy: ctx.actor.name, notes: d.notes?.trim(),
  }
  ctx.dispatch(persediaanActions.saleSaved(sale))
  logAudit(ctx, 'CREATE', 'PERSEDIAAN', sale.id, `Penjualan ${sale.number} kepada ${buyer} Rp${sale.total.toLocaleString('id-ID')} (draf).`)
  return ok(sale)
}

/** Serah barang: stok berkurang pada harga pokok rata-rata saat itu. */
export function completeSale(ctx: OpsCtx, id: string): Result<MerchandiseSale> {
  const sale = ctx.getState().persediaan.sales.find((x) => x.id === id)
  if (!sale) return fail('Penjualan tidak ditemukan.')
  if (sale.status !== 'DRAFT') return fail('Hanya penjualan DRAFT yang dapat diselesaikan.')
  for (const l of sale.lines) {
    const it = ctx.getState().persediaan.items.find((x) => x.id === l.itemId)
    if (!it || it.currentStock < l.quantity) return fail(`Stok ${it?.name ?? 'barang'} tidak cukup.`)
  }
  const lines = sale.lines.map((l) => {
    const it = ctx.getState().persediaan.items.find((x) => x.id === l.itemId)!
    return { ...l, costOfGoodsUnit: it.averageCost, subtotalCostOfGoods: Math.round(l.quantity * it.averageCost) }
  })
  const movements: PersediaanMovement[] = []
  for (const l of lines) {
    const it = ctx.getState().persediaan.items.find((x) => x.id === l.itemId)!
    ctx.dispatch(persediaanActions.itemSaved({ ...it, currentStock: it.currentStock - l.quantity }))
    movements.push({
      id: uid('MV'), itemId: l.itemId, date: sale.date, type: 'SALE_OUT', quantityIn: 0, quantityOut: l.quantity,
      unitCost: l.costOfGoodsUnit ?? 0, value: l.subtotalCostOfGoods ?? 0, sourceModule: 'SALE', sourceId: sale.id, createdBy: ctx.actor.name,
    })
  }
  ctx.dispatch(persediaanActions.movementsAdded(movements))
  const next = { ...sale, lines, status: 'COMPLETED' as const }
  ctx.dispatch(persediaanActions.saleSaved(next))
  logAudit(ctx, 'UPDATE', 'PERSEDIAAN', id, `Penjualan ${sale.number} diselesaikan; stok berkurang.`)
  return ok(next)
}

export function postSale(ctx: OpsCtx, id: string, cashBankAccountId: string): Result<MerchandiseSale> {
  const s = ctx.getState()
  const sale = s.persediaan.sales.find((x) => x.id === id)
  if (!sale) return fail('Penjualan tidak ditemukan.')
  if (sale.status !== 'COMPLETED') return fail('Selesaikan penjualan (serah barang) terlebih dahulu.')
  const acct = s.keuangan.cashBankAccounts.find((a) => a.id === cashBankAccountId)
  if (!acct || !acct.accountingAccountId) return fail('Pilih akun kas/bank penerimaan yang valid.')
  const cogs = sale.lines.reduce((a, l) => a + (l.subtotalCostOfGoods ?? 0), 0)
  const ftId = uid('FT')
  const j1 = postNewJournal(ctx, {
    date: sale.date, type: 'TRANSACTION', description: `Penjualan barang kepada ${sale.buyerName} (${sale.number})`, financeTransactionId: ftId,
    lines: [{ accountingAccountId: acct.accountingAccountId, debit: sale.total, credit: 0 }, { accountingAccountId: ACC.sales, debit: 0, credit: sale.total }],
  })
  if (!j1.ok) return j1
  const j2 = postNewJournal(ctx, {
    date: sale.date, type: 'TRANSACTION', description: `HPP penjualan ${sale.number}`,
    lines: [{ accountingAccountId: ACC.cogs, debit: cogs, credit: 0 }, { accountingAccountId: ACC.inventory, debit: 0, credit: cogs }],
  })
  if (!j2.ok) return j2
  ctx.dispatch(keuanganActions.transactionSaved({
    id: ftId, referenceNumber: `KAS-${sale.date.slice(0, 4)}-${pad(s.keuangan.transactions.length + 1)}`, date: sale.date, direction: 'INCOME',
    categoryId: 'CAT-JUAL', cashBankAccountId, amount: sale.total, description: `Penjualan ${sale.number}`, sourceModule: 'PERSEDIAAN', sourceId: sale.id,
    status: 'POSTED', createdBy: ctx.actor.name, verifiedBy: ctx.actor.name, postedAt: nowStamp(),
  }))
  const next = { ...sale, status: 'POSTED' as const, financeTransactionId: ftId }
  ctx.dispatch(persediaanActions.saleSaved(next))
  logAudit(ctx, 'POST', 'PERSEDIAAN', id, `Penjualan ${sale.number} diposting (jurnal ${j1.data.number} & HPP ${j2.data.number}).`)
  return ok(next)
}

export function cancelSale(ctx: OpsCtx, id: string): Result<MerchandiseSale> {
  const sale = ctx.getState().persediaan.sales.find((x) => x.id === id)
  if (!sale) return fail('Penjualan tidak ditemukan.')
  if (sale.status !== 'DRAFT') return fail('Hanya penjualan DRAFT yang dapat dibatalkan.')
  ctx.dispatch(persediaanActions.saleSaved({ ...sale, status: 'CANCELLED' }))
  logAudit(ctx, 'CANCEL', 'PERSEDIAAN', id, `Penjualan ${sale.number} dibatalkan.`)
  return ok({ ...sale, status: 'CANCELLED' as const })
}

/** Penyesuaian stok (stok opname). */
export function adjustPersediaan(ctx: OpsCtx, itemId: string, newQuantity: number, notes: string): Result<MerchandiseItem> {
  const it = ctx.getState().persediaan.items.find((x) => x.id === itemId)
  if (!it) return fail('Barang tidak ditemukan.')
  if (!(newQuantity >= 0)) return fail('Jumlah hasil hitung tidak valid.')
  if (!notes.trim()) return fail('Catatan penyesuaian wajib diisi.')
  const diff = newQuantity - it.currentStock
  if (diff === 0) return fail('Jumlah sama dengan stok sistem.')
  ctx.dispatch(persediaanActions.itemSaved({ ...it, currentStock: newQuantity }))
  ctx.dispatch(persediaanActions.movementsAdded([{
    id: uid('MV'), itemId, date: today(), type: 'ADJUSTMENT', quantityIn: diff > 0 ? diff : 0, quantityOut: diff < 0 ? -diff : 0,
    unitCost: it.averageCost, value: Math.abs(diff) * it.averageCost, sourceModule: 'ADJUSTMENT', sourceId: itemId, createdBy: ctx.actor.name, notes: notes.trim(),
  }]))
  logAudit(ctx, 'UPDATE', 'PERSEDIAAN', itemId, `Stok ${it.name} disesuaikan ${it.currentStock} -> ${newQuantity} (${notes.trim()}). Selisih nilai belum dijurnal.`)
  return ok({ ...it, currentStock: newQuantity })
}

/** Rekap persediaan per bulan dari mutasi (stok awal, masuk, keluar, akhir). */
export function monthlyRecap(items: MerchandiseItem[], movements: PersediaanMovement[], year: number, month: number): MonthlyPersediaanRecapRow[] {
  const start = `${year}-${pad(month, 2)}-01`
  const end = `${year}-${pad(month, 2)}-31`
  return items.map((it) => {
    const mv = movements.filter((m) => m.itemId === it.id)
    const before = mv.filter((m) => m.date < start)
    const within = mv.filter((m) => m.date >= start && m.date <= end)
    const q = (l: PersediaanMovement[], k: 'quantityIn' | 'quantityOut') => l.reduce((a, m) => a + m[k], 0)
    const v = (l: PersediaanMovement[], k: 'quantityIn' | 'quantityOut') => l.filter((m) => m[k] > 0).reduce((a, m) => a + m.value, 0)
    const openingQuantity = q(before, 'quantityIn') - q(before, 'quantityOut')
    const openingValue = v(before, 'quantityIn') - v(before, 'quantityOut')
    const quantityIn = q(within, 'quantityIn'), quantityOut = q(within, 'quantityOut')
    const valueIn = v(within, 'quantityIn'), valueOut = v(within, 'quantityOut')
    return {
      itemId: it.id, itemCode: it.code, itemName: it.name, openingQuantity, openingValue, quantityIn, valueIn, quantityOut, valueOut,
      closingQuantity: openingQuantity + quantityIn - quantityOut, unitCost: it.averageCost, closingValue: openingValue + valueIn - valueOut,
    }
  })
}
