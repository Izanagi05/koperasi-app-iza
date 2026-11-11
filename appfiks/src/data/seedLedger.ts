/**
 * Data simulasi tahun buku 2026 untuk modul akuntansi, keuangan, persediaan, dan inventaris.
 * Mengikuti pengantar simulasi koperasi (4 anggota, penjualan Rp25 jt, HPP Rp21 jt, SHU sebelum pajak Rp2,6 jt).
 * Ini ANGKA CONTOH, bukan angka aktual koperasi. Ganti dengan hidrasi API saat backend siap.
 *
 * Pemetaan nama pengantar -> anggota demo:
 *   Andi -> MEM-001 Budi Santoso | Budi -> MEM-002 Siti Rahmawati | Citra -> MEM-003 Hendra Setiawan | Deni -> MEM-006
 */
import type {
  AkuntansiAccount,
  AkuntansiPeriod,
  PenyusutanAset,
  CashBankAccount,
  KeuanganTransaksi,
  AsetTetap,
  GeneralJournal,
  JournalLine,
  MerchandiseCategory,
  MerchandiseDocumentLine,
  MerchandiseItem,
  MerchandisePurchase,
  MerchandiseSale,
  OperatingExpense,
  PersediaanMovement,
} from '../types/cooperative-modules'
import type { KeuanganCategory } from '../types/cooperative-extra'

export const PERIOD_2026 = 'PER-2026'
export const PERIOD_2025 = 'PER-2025'

const acc = (
  code: string,
  name: string,
  type: AkuntansiAccount['type'],
  group: string,
  normalBalance: 'DEBIT' | 'CREDIT',
  reportPosition: AkuntansiAccount['reportPosition'],
): AkuntansiAccount => ({ id: code, code, name, type, group, normalBalance, reportPosition, isActive: true })

export const SEED_ACCOUNTS: AkuntansiAccount[] = [
  acc('1101', 'Kas Tunai', 'ASSET', 'Kas & Bank', 'DEBIT', 'BALANCE_SHEET'),
  acc('1102', 'Bank', 'ASSET', 'Kas & Bank', 'DEBIT', 'BALANCE_SHEET'),
  acc('1201', 'Piutang Pinjaman Anggota', 'ASSET', 'Piutang', 'DEBIT', 'BALANCE_SHEET'),
  acc('1301', 'Persediaan Barang Dagangan', 'ASSET', 'Persediaan', 'DEBIT', 'BALANCE_SHEET'),
  acc('1401', 'Inventaris Kantor', 'ASSET', 'Aset Tetap', 'DEBIT', 'BALANCE_SHEET'),
  acc('1402', 'Akumulasi Penyusutan Inventaris', 'ASSET', 'Aset Tetap', 'CREDIT', 'BALANCE_SHEET'),
  acc('2101', 'Hutang Hak SHU Anggota', 'LIABILITY', 'Kewajiban Jangka Pendek', 'CREDIT', 'BALANCE_SHEET'),
  acc('2102', 'Hutang Pajak Dipotong', 'LIABILITY', 'Kewajiban Jangka Pendek', 'CREDIT', 'BALANCE_SHEET'),
  acc('3101', 'Simpanan Pokok', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'),
  acc('3102', 'Simpanan Wajib', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'),
  acc('3201', 'Cadangan Umum & Modal Awal', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'),
  acc('3301', 'Dana Pendidikan', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'),
  acc('3302', 'Dana Sosial', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'),
  acc('3303', 'Dana Pembangunan Wilker', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'),
  acc('3401', 'SHU Tahun Berjalan', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'),
  acc('4101', 'Penjualan Barang', 'REVENUE', 'Pendapatan Usaha', 'CREDIT', 'PHU'),
  acc('4201', 'Pendapatan Jasa Pinjaman', 'REVENUE', 'Pendapatan Jasa Simpan Pinjam', 'CREDIT', 'PHU'),
  acc('4202', 'Pendapatan Bunga Bank', 'REVENUE', 'Pendapatan Lain', 'CREDIT', 'PHU'),
  acc('5101', 'Harga Pokok Penjualan', 'EXPENSE', 'Harga Pokok', 'DEBIT', 'PHU'),
  acc('6101', 'Biaya Admin Bank', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6102', 'Biaya Transportasi', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6103', 'Biaya ATK', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6104', 'Biaya Honor Karyawan', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6105', 'Biaya Legalitas', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6106', 'Beban Rapat', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6107', 'Biaya Sewa', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('6108', 'Beban Penyusutan Peralatan', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'),
  acc('7101', 'Pajak Penghasilan', 'EXPENSE', 'Pajak', 'DEBIT', 'PHU'),
]

export const SEED_PERIODS: AkuntansiPeriod[] = [
  { id: PERIOD_2025, name: 'Tahun Buku 2025', startDate: '2025-01-01', endDate: '2025-12-31', status: 'CLOSED', closedBy: 'Hj. Nurul Hidayati, S.E.', closedAt: '2026-01-05' },
  { id: PERIOD_2026, name: 'Tahun Buku 2026', startDate: '2026-01-01', endDate: '2026-12-31', status: 'OPEN' },
]

export const SEED_CASH_ACCOUNTS: CashBankAccount[] = [
  { id: 'CB-KAS', name: 'Kas Tunai Koperasi', type: 'CASH', accountingAccountId: '1101', isActive: true },
  { id: 'CB-BANK', name: 'Rekening Bank Koperasi', type: 'BANK', bankName: 'Bank Rakyat Indonesia', accountNumber: '0123-01-004567-50-1', accountOwner: 'KSP Berkah Bersama', accountingAccountId: '1102', isActive: true },
]

const cat = (id: string, code: string, name: string, direction: KeuanganCategory['direction'], akuntansiAccountId?: string): KeuanganCategory => ({ id, code, name, direction, reportGroup: direction === 'INCOME' ? 'Pendapatan' : direction === 'EXPENSE' ? 'Beban' : 'Transfer', requiresVerification: false, accountingAccountId: akuntansiAccountId, isActive: true })
export const SEED_FINANCE_CATEGORIES: KeuanganCategory[] = [
  cat('CAT-SP', 'IN-SP', 'Setoran Simpanan Pokok', 'INCOME', '3101'),
  cat('CAT-SW', 'IN-SW', 'Setoran Simpanan Wajib', 'INCOME', '3102'),
  cat('CAT-ANG', 'IN-ANG', 'Pengembalian Pokok Pinjaman', 'INCOME', '1201'),
  cat('CAT-ADM', 'IN-ADM', 'Biaya Administrasi / Jasa Pinjaman', 'INCOME', '4201'),
  cat('CAT-BNG', 'IN-BNG', 'Bunga Bank', 'INCOME', '4202'),
  cat('CAT-JUAL', 'IN-JUAL', 'Penjualan Barang', 'INCOME', '4101'),
  cat('CAT-PJM', 'OUT-PJM', 'Pencairan Pinjaman', 'EXPENSE', '1201'),
  cat('CAT-BELI', 'OUT-BELI', 'Pembelian Barang Dagangan', 'EXPENSE', '1301'),
  cat('CAT-OPS', 'OUT-OPS', 'Beban Operasional', 'EXPENSE'),
  cat('CAT-PJK', 'OUT-PJK', 'Pajak Penghasilan', 'EXPENSE', '7101'),
  cat('CAT-SHU', 'OUT-SHU', 'Pembayaran SHU', 'EXPENSE', '2101'),
  cat('CAT-TRF', 'TRF', 'Mutasi Kas ke Bank / Sebaliknya', 'TRANSFER'),
]

// ───────────────────────── Persediaan ─────────────────────────
export const SEED_MERCH_CATEGORIES: MerchandiseCategory[] = [
  { id: 'MC-BRS', code: 'BRS', name: 'Beras', description: 'Beras berbagai kualitas', isActive: true },
  { id: 'MC-MNY', code: 'MNY', name: 'Minyak & Bumbu', isActive: true },
  { id: 'MC-SMB', code: 'SMB', name: 'Sembako Lain', isActive: true },
]

// [kode, nama, satuan, kategori, biaya(HPP), harga jual, minimal stok]
const ITEM_DEF: Array<[string, string, string, string, number, number, number]> = [
  ['H-001', 'Beras IR 1', 'kg', 'MC-BRS', 12000, 14000, 20],
  ['H-002', 'Beras IR 2', 'kg', 'MC-BRS', 11000, 13000, 20],
  ['H-003', 'Minyak Goreng', 'liter', 'MC-MNY', 15000, 17500, 10],
  ['H-004', 'Gula Pasir', 'kg', 'MC-SMB', 14000, 16000, 10],
  ['H-005', 'Telur Ayam', 'kg', 'MC-SMB', 26000, 29000, 10],
  ['H-006', 'Tepung Terigu', 'kg', 'MC-SMB', 10000, 12000, 20],
]
// Kuantitas hasil perhitungan (solver) agar total sesuai simulasi:
// persediaan awal 5 jt, pembelian 20 jt, HPP 21 jt, penjualan 25 jt, persediaan akhir 4 jt.
const OPEN_QTY = [34, 192, 0, 0, 0, 248]
const PURCHASE_QTY: number[][] = [
  [0, 226, 0, 1, 0, 250],
  [3, 18, 54, 0, 56, 250],
  [0, 70, 116, 0, 0, 249],
  [0, 0, 2, 0, 95, 250],
]
const PURCHASE_DATES = ['2026-01-20', '2026-04-20', '2026-07-20', '2026-10-12']
const PURCHASE_SUPPLIERS = ['UD Sumber Pangan', 'CV Tani Makmur', 'UD Sumber Pangan', 'PT Distribusi Nusantara']
const SALE_QTY: number[][] = [
  [3, 250, 0, 0, 0, 59],
  [30, 0, 0, 0, 0, 215],
  [2, 79, 54, 0, 0, 250],
  [0, 0, 0, 0, 0, 150],
  [0, 153, 2, 0, 0, 248],
  [0, 0, 0, 0, 0, 75],
  [1, 22, 0, 0, 0, 0],
  [1, 2, 112, 0, 0, 250],
]
// [tanggal, memberId | undefined, nama pembeli]
const SALE_META: Array<[string, string | undefined, string]> = [
  ['2026-02-10', undefined, 'Pembeli Umum'],
  ['2026-03-12', 'MEM-001', 'Budi Santoso'],
  ['2026-05-10', undefined, 'Pembeli Umum'],
  ['2026-06-18', 'MEM-002', 'Siti Rahmawati'],
  ['2026-08-10', undefined, 'Pembeli Umum'],
  ['2026-09-22', 'MEM-003', 'Hendra Setiawan'],
  ['2026-10-05', 'MEM-006', 'Deni Pratama'],
  ['2026-11-15', undefined, 'Pembeli Umum'],
]

const USER_BEND = 'Hj. Nurul Hidayati, S.E.'
const pad = (n: number, w = 3) => String(n).padStart(w, '0')

export const SEED_MERCH_ITEMS_BASE = ITEM_DEF.map(([code, name, unit, categoryId, cost, price, min], i): MerchandiseItem => ({
  id: `ITM-${pad(i + 1)}`,
  code,
  categoryId,
  name,
  unit,
  minimumStock: min,
  currentStock: 0,
  averageCost: cost,
  sellingPrice: price,
  isActive: true,
}))

const lines = (qty: number[], mode: 'cost' | 'price'): MerchandiseDocumentLine[] =>
  qty
    .map((q, i) => ({ q, i }))
    .filter((x) => x.q > 0)
    .map(({ q, i }, n) => {
      const it = SEED_MERCH_ITEMS_BASE[i]
      const unitPrice = mode === 'cost' ? it.averageCost : it.sellingPrice
      return {
        id: `L-${pad(n + 1)}`,
        itemId: it.id,
        quantity: q,
        unitPrice,
        subtotal: q * unitPrice,
        ...(mode === 'price'
          ? { costOfGoodsUnit: it.averageCost, subtotalCostOfGoods: q * it.averageCost }
          : {}),
      }
    })

const sum = (ls: MerchandiseDocumentLine[], k: 'subtotal' | 'subtotalCostOfGoods') =>
  ls.reduce((a, l) => a + (l[k] ?? 0), 0)

// ───────────────────────── Pembangun jurnal & transaksi ─────────────────────────
const journals: GeneralJournal[] = []
const keuangan: KeuanganTransaksi[] = []
const expenses: OperatingExpense[] = []
const movements: PersediaanMovement[] = []
let jn = 0
let ftn = 0
let mvn = 0

const L = (accountingAccountId: string, debit: number, credit: number, description?: string): JournalLine => ({
  id: `JL-${Math.random().toString(36).slice(2, 8)}`,
  accountingAccountId,
  debit,
  credit,
  description,
})

function addJournal(
  date: string,
  type: GeneralJournal['type'],
  description: string,
  ls: JournalLine[],
  keuanganTransaksiId?: string,
): string {
  jn += 1
  const id = `JRN-${pad(jn)}`
  journals.push({
    id,
    number: `JU-2026-${pad(jn)}`,
    accountingPeriodId: PERIOD_2026,
    date,
    type,
    description,
    financeTransactionId: keuanganTransaksiId,
    status: 'POSTED',
    createdBy: USER_BEND,
    postedBy: USER_BEND,
    postedAt: `${date} 17:00:00`,
    lines: ls.map((l, i) => ({ ...l, id: `${id}-L${i + 1}` })),
    totalDebit: ls.reduce((a, l) => a + l.debit, 0),
    totalCredit: ls.reduce((a, l) => a + l.credit, 0),
  })
  return id
}

/** Transaksi kas/bank + jurnalnya sekaligus. */
function cashEvent(opts: {
  date: string
  desc: string
  direction: 'INCOME' | 'EXPENSE'
  amount: number
  categoryId: string
  cashAccount: 'CB-KAS' | 'CB-BANK'
  counter: Array<[string, number]> // [akun lawan, nominal]
  sourceModule?: string
  sourceId?: string
}): { ftId: string; journalId: string } {
  ftn += 1
  const ftId = `FT-${pad(ftn)}`
  const cashCode = opts.cashAccount === 'CB-KAS' ? '1101' : '1102'
  const jls: JournalLine[] =
    opts.direction === 'INCOME'
      ? [L(cashCode, opts.amount, 0), ...opts.counter.map(([a, n]) => L(a, 0, n))]
      : [...opts.counter.map(([a, n]) => L(a, n, 0)), L(cashCode, 0, opts.amount)]
  const journalId = addJournal(opts.date, 'TRANSACTION', opts.desc, jls, ftId)
  keuangan.push({
    id: ftId,
    referenceNumber: `KAS-2026-${pad(ftn)}`,
    date: opts.date,
    direction: opts.direction,
    categoryId: opts.categoryId,
    cashBankAccountId: opts.cashAccount,
    amount: opts.amount,
    description: opts.desc,
    sourceModule: opts.sourceModule,
    sourceId: opts.sourceId,
    status: 'POSTED',
    createdBy: USER_BEND,
    verifiedBy: 'Drs. H. Bambang Soedirman, M.M.',
    postedAt: `${opts.date} 17:00:00`,
  })
  return { ftId, journalId }
}

// Saldo awal (1 Jan 2026)
addJournal('2026-01-01', 'OPENING_BALANCE', 'Saldo awal tahun buku 2026', [
  L('1101', 3_000_000, 0), L('1102', 7_000_000, 0), L('1301', 5_000_000, 0),
  L('1401', 1_200_000, 0), L('1402', 0, 400_000), L('3201', 0, 15_800_000),
])

// Persediaan awal
SEED_MERCH_ITEMS_BASE.forEach((it, i) => {
  if (OPEN_QTY[i] > 0) {
    mvn += 1
    movements.push({
      id: `MV-${pad(mvn)}`, itemId: it.id, date: '2026-01-01', type: 'OPENING_STOCK',
      quantityIn: OPEN_QTY[i], quantityOut: 0, unitCost: it.averageCost, value: OPEN_QTY[i] * it.averageCost,
      sourceModule: 'OPENING', sourceId: 'OPENING-2026', createdBy: USER_BEND,
    })
  }
})

// Simpanan pokok: 4 anggota
;[['2026-01-08', 'Budi Santoso'], ['2026-03-05', 'Siti Rahmawati'], ['2026-06-04', 'Hendra Setiawan'], ['2026-09-03', 'Deni Pratama']].forEach(([d, n]) =>
  cashEvent({ date: d, desc: `Setoran Simpanan Pokok ${n}`, direction: 'INCOME', amount: 1_000_000, categoryId: 'CAT-SP', cashAccount: 'CB-KAS', counter: [['3101', 1_000_000]], sourceModule: 'SIMPANAN' }),
)

// Simpanan wajib bulanan (jumlah anggota aktif x Rp5.000)
;[2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4].forEach((_, m) => {
  const active = m < 2 ? 1 : m < 5 ? 2 : m < 8 ? 3 : 4
  const amt = active * 5_000
  cashEvent({ date: `2026-${pad(m + 1, 2)}-05`, desc: `Setoran Simpanan Wajib ${active} anggota - bulan ${m + 1}`, direction: 'INCOME', amount: amt, categoryId: 'CAT-SW', cashAccount: 'CB-KAS', counter: [['3102', amt]], sourceModule: 'SIMPANAN' })
})

// Pencairan pinjaman
;[['2026-01-15', 3_000_000, 'Budi Santoso'], ['2026-04-15', 2_000_000, 'Siti Rahmawati'], ['2026-07-15', 1_000_000, 'Hendra Setiawan']].forEach(([d, a, n]) =>
  cashEvent({ date: d as string, desc: `Pencairan pinjaman ${n}`, direction: 'EXPENSE', amount: a as number, categoryId: 'CAT-PJM', cashAccount: 'CB-KAS', counter: [['1201', a as number]], sourceModule: 'PINJAMAN' }),
)

// Pengembalian pokok
;[['2026-03-15', 400_000], ['2026-06-15', 500_000], ['2026-09-15', 600_000], ['2026-12-15', 400_000]].forEach(([d, a]) =>
  cashEvent({ date: d as string, desc: 'Pengembalian pokok pinjaman anggota', direction: 'INCOME', amount: a as number, categoryId: 'CAT-ANG', cashAccount: 'CB-KAS', counter: [['1201', a as number]], sourceModule: 'PINJAMAN' }),
)

// Admin fee / jasa pinjaman
;[['2026-01-15', 30_000], ['2026-04-15', 60_000], ['2026-07-15', 90_000], ['2026-10-15', 90_000]].forEach(([d, a]) =>
  cashEvent({ date: d as string, desc: 'Biaya administrasi periode pinjaman (Rp30.000/periode)', direction: 'INCOME', amount: a as number, categoryId: 'CAT-ADM', cashAccount: 'CB-KAS', counter: [['4201', a as number]], sourceModule: 'PINJAMAN' }),
)

// Bunga bank
;['2026-03-31', '2026-06-30', '2026-09-30', '2026-12-31'].forEach((d) =>
  cashEvent({ date: d, desc: 'Bunga jasa giro bank', direction: 'INCOME', amount: 7_500, categoryId: 'CAT-BNG', cashAccount: 'CB-BANK', counter: [['4202', 7_500]] }),
)

// Pembelian barang
export const SEED_PURCHASES: MerchandisePurchase[] = PURCHASE_QTY.map((q, d) => {
  const ls = lines(q, 'cost')
  const total = sum(ls, 'subtotal')
  const id = `PUR-${pad(d + 1)}`
  const { ftId } = cashEvent({
    date: PURCHASE_DATES[d], desc: `Pembelian barang dagangan ${PURCHASE_SUPPLIERS[d]}`, direction: 'EXPENSE', amount: total,
    categoryId: 'CAT-BELI', cashAccount: 'CB-KAS', counter: [['1301', total]], sourceModule: 'PERSEDIAAN', sourceId: id,
  })
  ls.forEach((l) => {
    mvn += 1
    movements.push({
      id: `MV-${pad(mvn)}`, itemId: l.itemId, date: PURCHASE_DATES[d], type: 'PURCHASE_IN',
      quantityIn: l.quantity, quantityOut: 0, unitCost: l.unitPrice, value: l.subtotal,
      sourceModule: 'PURCHASE', sourceId: id, createdBy: USER_BEND,
    })
  })
  return {
    id, number: `PB-2026-${pad(d + 1)}`, date: PURCHASE_DATES[d], supplierName: PURCHASE_SUPPLIERS[d],
    invoiceNumber: `INV/${d + 1}/2026`, lines: ls, total, status: 'POSTED', financeTransactionId: ftId, recordedBy: USER_BEND,
  }
})

// Penjualan barang
export const SEED_SALES: MerchandiseSale[] = SALE_QTY.map((q, d) => {
  const ls = lines(q, 'price')
  const total = sum(ls, 'subtotal')
  const cogs = sum(ls, 'subtotalCostOfGoods')
  const id = `SAL-${pad(d + 1)}`
  const [date, anggotaId, buyerName] = SALE_META[d]
  const { ftId } = cashEvent({
    date, desc: `Penjualan barang kepada ${buyerName}`, direction: 'INCOME', amount: total,
    categoryId: 'CAT-JUAL', cashAccount: 'CB-KAS', counter: [['4101', total]], sourceModule: 'PERSEDIAAN', sourceId: id,
  })
  addJournal(date, 'TRANSACTION', `HPP penjualan ${buyerName}`, [L('5101', cogs, 0), L('1301', 0, cogs)])
  ls.forEach((l) => {
    mvn += 1
    movements.push({
      id: `MV-${pad(mvn)}`, itemId: l.itemId, date, type: 'SALE_OUT',
      quantityIn: 0, quantityOut: l.quantity, unitCost: l.costOfGoodsUnit ?? 0, value: l.subtotalCostOfGoods ?? 0,
      sourceModule: 'SALE', sourceId: id, createdBy: USER_BEND,
    })
  })
  return { id, number: `PJ-2026-${pad(d + 1)}`, date, memberId: anggotaId, buyerName, lines: ls, total, status: 'POSTED', financeTransactionId: ftId, recordedBy: USER_BEND }
})

// Beban operasional tunai (Rp1.500.000)
const EXP: Array<[string, string, string, number, 'CB-KAS' | 'CB-BANK', string]> = [
  ['2026-01-05', '6107', 'Sewa kantor sekretariat', 300_000, 'CB-KAS', 'Pemilik Gedung'],
  ['2026-01-25', '6105', 'Pengurusan legalitas koperasi', 100_000, 'CB-KAS', 'Notaris'],
  ['2026-02-14', '6103', 'Pembelian alat tulis kantor', 200_000, 'CB-KAS', 'Toko Sinar'],
  ['2026-03-31', '6101', 'Biaya administrasi rekening bank', 100_000, 'CB-BANK', 'Bank Rakyat Indonesia'],
  ['2026-05-20', '6102', 'Transportasi pengurus', 150_000, 'CB-KAS', 'Pengurus'],
  ['2026-06-30', '6104', 'Honor karyawan', 500_000, 'CB-KAS', 'Karyawan'],
  ['2026-12-10', '6106', 'Konsumsi Rapat Anggota Tahunan', 150_000, 'CB-KAS', 'Katering'],
]
EXP.forEach(([date, accCode, desc, amount, cb, payee], i) => {
  const id = `EXP-${pad(i + 1)}`
  const { ftId } = cashEvent({ date, desc, direction: 'EXPENSE', amount, categoryId: 'CAT-OPS', cashAccount: cb, counter: [[accCode, amount]], sourceModule: 'BEBAN', sourceId: id })
  expenses.push({
    id, referenceNumber: `BYA-2026-${pad(i + 1)}`, date, categoryId: 'CAT-OPS', description: desc, amount,
    cashBankAccountId: cb, payee, receiptNumber: `KW/${pad(i + 1)}/2026`, status: 'PAID', financeTransactionId: ftId, recordedBy: USER_BEND,
  })
})

// Penyusutan & pajak (akhir tahun)
const depJournalId = addJournal('2026-12-31', 'DEPRECIATION', 'Penyusutan inventaris kantor tahun 2026', [L('6108', 200_000, 0), L('1402', 0, 200_000)])
cashEvent({ date: '2026-12-31', desc: 'Pajak penghasilan tahun 2026 (angka contoh simulasi)', direction: 'EXPENSE', amount: 200_000, categoryId: 'CAT-PJK', cashAccount: 'CB-KAS', counter: [['7101', 200_000]] })

// ───────────────────────── Ekspor ─────────────────────────
const persediaanNow = (itemId: string) =>
  movements.filter((m) => m.itemId === itemId).reduce((a, m) => a + m.quantityIn - m.quantityOut, 0)

export const SEED_MERCH_ITEMS: MerchandiseItem[] = SEED_MERCH_ITEMS_BASE.map((it) => ({ ...it, currentStock: persediaanNow(it.id) }))
export const SEED_MOVEMENTS: PersediaanMovement[] = movements
export const SEED_JOURNALS: GeneralJournal[] = journals.slice().sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number))
export const SEED_FINANCE_TX: KeuanganTransaksi[] = keuangan.slice().sort((a, b) => b.date.localeCompare(a.date))
export const SEED_EXPENSES: OperatingExpense[] = expenses.slice().reverse()

export const SEED_ASET_TETAP: AsetTetap[] = [
  {
    id: 'AST-001', code: 'INV-001', name: 'Komputer Kantor (PC)', purchaseDate: '2024-01-15', quantity: 1,
    unitPrice: 1_200_000, acquisitionCost: 1_200_000, residualValue: 0, usefulLifeMonths: 72,
    depreciationMethod: 'STRAIGHT_LINE', assetAccountId: '1401', accumulatedDepreciationAccountId: '1402',
    depreciationExpenseAccountId: '6108', depreciationStartDate: '2024-01-15', status: 'ACTIVE',
    openingAccumulatedDepreciation: 400_000, location: 'Sekretariat', responsiblePerson: 'Ahmad Fauzi, S.Kom.',
  },
]
export const SEED_PENYUSUTAN_ASET: PenyusutanAset[] = [
  {
    id: 'DEP-2026-001', assetId: 'AST-001', accountingPeriodId: PERIOD_2026, calculationDate: '2026-12-31',
    acquisitionCostSnapshot: 1_200_000, openingAccumulatedDepreciation: 400_000, periodDepreciation: 200_000,
    closingAccumulatedDepreciation: 600_000, closingBookValue: 600_000, status: 'POSTED', journalId: depJournalId, calculatedBy: USER_BEND,
  },
]
