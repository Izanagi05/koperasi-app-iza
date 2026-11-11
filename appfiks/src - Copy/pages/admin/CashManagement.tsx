import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { StatCard } from '../../components/ui/StatCard'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  IconCash,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconPlus,
  IconSearch,
  IconCheck,
} from '../../components/ui/Icons'
import { hasPermission } from '../../services/rbac'
import { CashTransactionCategory, InstallmentPayment } from '../../types'

export const CashManagement: React.FC = () => {
  const {
    currentUser,
    cashTransactions,
    addCashTransaction,
    recordOperationalExpense,
    installmentPayments,
    verifyInstallmentPayment,
    importLegacyData,
  } = useApp()

  const [activeTab, setActiveTab] = useState<'buku_kas' | 'verifikasi_qris'>('buku_kas')

  // Modal Pengeluaran Operasional Mandiri
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false)
  const [expenseForm, setExpenseForm] = useState({
    category: 'BIAYA_OPERASIONAL_ATK' as CashTransactionCategory,
    amount: 150_000,
    source: 'KAS_TUNAI' as 'KAS_TUNAI' | 'BANK',
    recipientOrVendor: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  })

  // Modal Pemasukan/Pengeluaran Umum
  const [isGeneralModalOpen, setIsGeneralModalOpen] = useState(false)
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('INCOME')
  const [category, setCategory] = useState<CashTransactionCategory>('OPERASIONAL_MASUK')
  const [amount, setAmount] = useState<number>(50_000)
  const [description, setDescription] = useState('')

  // Modal Verifikasi Bukti QRIS
  const [selectedProofPayment, setSelectedProofPayment] = useState<InstallmentPayment | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')

  // Modal Impor Saldo Awal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [initialCashAmount, setInitialCashAmount] = useState(15_000_000)

  const [filterType, setFilterType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  const canMutate = hasPermission(currentUser.role, 'cash.create') || currentUser.role === 'ketua'

  const totalIn = cashTransactions
    .filter((c) => c.type === 'INCOME')
    .reduce((sum, c) => sum + c.amount, 0)
  const totalOut = cashTransactions
    .filter((c) => c.type === 'EXPENSE')
    .reduce((sum, c) => sum + c.amount, 0)
  const saldoKas = totalIn - totalOut

  const pendingQrisPayments = installmentPayments.filter(
    (p) => p.status === 'PENDING_VERIFIKASI'
  )

  const filteredCash = cashTransactions.filter((c) => {
    if (filterType === 'INCOME' && c.type !== 'INCOME') return false
    if (filterType === 'EXPENSE' && c.type !== 'EXPENSE') return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        c.referenceNumber.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.recordedBy.toLowerCase().includes(q) ||
        (c.recipientOrVendor && c.recipientOrVendor.toLowerCase().includes(q))
      )
    }
    return true
  })

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!expenseForm.recipientOrVendor || expenseForm.amount <= 0 || !expenseForm.description) return
    recordOperationalExpense(expenseForm)
    setIsExpenseModalOpen(false)
    setExpenseForm({
      category: 'BIAYA_OPERASIONAL_ATK',
      amount: 150_000,
      source: 'KAS_TUNAI',
      recipientOrVendor: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
    })
  }

  const handleGeneralSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!description.trim() || amount <= 0) return
    addCashTransaction({
      type,
      category,
      amount,
      date: new Date().toISOString().split('T')[0],
      description,
    })
    setIsGeneralModalOpen(false)
    setDescription('')
    setAmount(50_000)
  }

  const handleVerifyQris = (isApproved: boolean) => {
    if (!selectedProofPayment) return
    verifyInstallmentPayment(selectedProofPayment.id, isApproved, isApproved ? undefined : rejectionReason)
    setSelectedProofPayment(null)
    setRejectionReason('')
  }

  const handleImportInitialCash = (e: React.FormEvent) => {
    e.preventDefault()
    if (initialCashAmount <= 0) return
    importLegacyData([], initialCashAmount)
    setIsImportModalOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200/60 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              Siklus Keuangan & Kas Koperasi
            </div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Buku Kas & Jurnal Operasional</h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
              Pencatatan real-time kas masuk, beban operasional kantor non-anggota, serta verifikasi bukti transfer QRIS dan bank.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canMutate && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsImportModalOpen(true)}
                  className="border-stone-300 text-stone-700 hover:bg-stone-50 hover:border-stone-400 font-semibold"
                >
                  + Saldo Kas Awal Mitra
                </Button>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setIsExpenseModalOpen(true)}
                  icon={<IconPlus size={16} />}
                  className="shadow-xs font-semibold"
                >
                  Catat Beban Operasional
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Tab Navigation Navigation Bar */}
        <div className="flex items-center gap-2 mt-6 pt-5 border-t border-stone-100">
          <button
            onClick={() => setActiveTab('buku_kas')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'buku_kas'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
            }`}
          >
            <IconCash size={15} />
            <span>Buku Kas Mutasi</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                activeTab === 'buku_kas'
                  ? 'bg-emerald-950/40 text-emerald-100'
                  : 'bg-stone-200 text-stone-700'
              }`}
            >
              {cashTransactions.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('verifikasi_qris')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all relative ${
              activeTab === 'verifikasi_qris'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
            }`}
          >
            <IconCheck size={15} />
            <span>Verifikasi QRIS & Bank</span>
            {pendingQrisPayments.length > 0 ? (
              <span className="px-2 py-0.5 bg-amber-500 text-white rounded-full text-[11px] font-bold shadow-xs animate-pulse">
                {pendingQrisPayments.length} perlu tinjau
              </span>
            ) : (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === 'verifikasi_qris'
                    ? 'bg-emerald-950/40 text-emerald-100'
                    : 'bg-stone-200 text-stone-700'
                }`}
              >
                0
              </span>
            )}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          label="Saldo Kas Tunai & Bank"
          value={`Rp${saldoKas.toLocaleString('id-ID')}`}
          subValue="Likuiditas kas siap pakai di rekening bank / kas tunai"
          variant="highlight"
          icon={<IconCash size={22} />}
        />

        <StatCard
          label="Total Kas Masuk (Inflow)"
          value={`Rp${totalIn.toLocaleString('id-ID')}`}
          subValue="Simpanan pokok, wajib, angsuran cicilan, fee admin"
          trend={{ text: 'Penerimaan tercatat tertib', isPositive: true }}
          icon={<IconArrowDownLeft size={22} className="text-emerald-600" />}
        />

        <StatCard
          label="Total Kas Keluar (Outflow)"
          value={`Rp${totalOut.toLocaleString('id-ID')}`}
          subValue="Pencairan pinjaman dan biaya operasional kantor"
          icon={<IconArrowUpRight size={22} className="text-amber-600" />}
        />
      </div>

      {/* Tab 1: Buku Kas */}
      {activeTab === 'buku_kas' && (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
          {/* Filter & Search Bar */}
          <div className="p-5 border-b border-stone-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-stone-50/40">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">Filter Arus:</span>
              <div className="inline-flex rounded-xl border border-stone-200 p-1 text-xs bg-white shadow-2xs">
                <button
                  onClick={() => setFilterType('ALL')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-all ${
                    filterType === 'ALL'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                  }`}
                >
                  Semua ({cashTransactions.length})
                </button>
                <button
                  onClick={() => setFilterType('INCOME')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-all ${
                    filterType === 'INCOME'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-stone-600 hover:text-emerald-700 hover:bg-stone-50'
                  }`}
                >
                  Masuk (+)
                </button>
                <button
                  onClick={() => setFilterType('EXPENSE')}
                  className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-all ${
                    filterType === 'EXPENSE'
                      ? 'bg-rose-700 text-white shadow-xs'
                      : 'text-stone-600 hover:text-rose-700 hover:bg-stone-50'
                  }`}
                >
                  Keluar (-)
                </button>
              </div>
            </div>

            <div className="relative min-w-[280px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari transaksi, vendor, atau no ref..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none bg-white placeholder-stone-400"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                <IconSearch size={15} />
              </span>
            </div>
          </div>

          {filteredCash.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<IconCash size={28} />}
                title="Tidak Ada Data Mutasi Kas"
                description="Belum ada transaksi kas yang sesuai dengan kriteria filter."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200/80 text-xs font-bold text-stone-600 uppercase tracking-wider">
                    <th className="px-5 py-3.5 min-w-[150px]">No. Referensi</th>
                    <th className="px-5 py-3.5 min-w-[110px]">Tanggal</th>
                    <th className="px-5 py-3.5 min-w-[200px]">Kategori & Sumber</th>
                    <th className="px-5 py-3.5 min-w-[280px]">Uraian / Vendor Penerima</th>
                    <th className="px-5 py-3.5 min-w-[130px]">Pencatat</th>
                    <th className="px-5 py-3.5 min-w-[150px] text-right">Nominal Arus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredCash.map((c) => {
                    const isIncome = c.type === 'INCOME'
                    return (
                      <tr key={c.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono text-xs text-emerald-800 font-bold">
                          {c.referenceNumber}
                        </td>
                        <td className="px-5 py-4 text-xs text-stone-600 font-medium whitespace-nowrap">
                          {c.date}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge variant={isIncome ? 'emerald' : 'danger'} size="sm">
                              {c.category.replace(/_/g, ' ')}
                            </Badge>
                            {c.source && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-stone-500 font-medium px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200/60">
                                {c.source === 'BANK' ? '🏦 Rekening Bank' : '💵 Kas Tunai'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 max-w-sm">
                          <div className="font-semibold text-stone-900 leading-snug">{c.description}</div>
                          {c.recipientOrVendor && (
                            <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                              <span>Penerima / Vendor:</span>
                              <strong className="text-stone-700 font-semibold">{c.recipientOrVendor}</strong>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-stone-600 font-medium whitespace-nowrap">
                          {c.recordedBy}
                        </td>
                        <td
                          className={`px-5 py-4 text-right font-bold text-sm tabular-nums whitespace-nowrap ${
                            isIncome ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isIncome ? '+' : '-'}Rp{c.amount.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Verifikasi Pembayaran QRIS / Bank Transfer Anggota */}
      {activeTab === 'verifikasi_qris' && (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-stone-100 bg-stone-50/40">
            <h2 className="text-base font-bold text-stone-900">
              Antrean Verifikasi Pembayaran Angsuran QRIS / Transfer Bank
            </h2>
            <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-relaxed">
              Tinjau bukti pembayaran yang diunggah anggota secara mandiri. Setelah diverifikasi sah, dana akan otomatis dicatat ke Buku Kas dan memotong sisa pokok/margin pinjaman anggota.
            </p>
          </div>

          {installmentPayments.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<IconCheck size={28} />}
                title="Tidak Ada Pembayaran QRIS"
                description="Belum ada transaksi pembayaran angsuran mandiri yang diajukan oleh anggota."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200/80 text-xs font-bold text-stone-600 uppercase tracking-wider">
                    <th className="px-5 py-3.5 min-w-[150px]">No. Pembayaran</th>
                    <th className="px-5 py-3.5 min-w-[180px]">Nama Anggota</th>
                    <th className="px-5 py-3.5 min-w-[170px]">Metode & Nominal</th>
                    <th className="px-5 py-3.5 min-w-[130px]">Waktu Submit</th>
                    <th className="px-5 py-3.5 min-w-[130px]">Bukti Bayar</th>
                    <th className="px-5 py-3.5 min-w-[160px]">Status Verifikasi</th>
                    <th className="px-5 py-3.5 min-w-[180px] text-right">Aksi Bendahara</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {installmentPayments.map((p) => {
                    const isPending = p.status === 'PENDING_VERIFIKASI'
                    return (
                      <tr key={p.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono text-xs text-emerald-800 font-bold whitespace-nowrap">
                          {p.paymentNumber}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-stone-900">{p.memberName}</div>
                          <div className="text-xs text-stone-500 font-mono mt-0.5">ID: {p.loanId}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-bold text-stone-900 tabular-nums">
                            Rp{p.amount.toLocaleString('id-ID')}
                          </div>
                          <div className="mt-1">
                            <Badge variant="info" size="sm">
                              {p.method}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs text-stone-600 font-medium whitespace-nowrap">
                          {p.submittedAt}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {p.proofImage ? (
                            <button
                              type="button"
                              onClick={() => setSelectedProofPayment(p)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200/80 cursor-pointer transition-colors"
                            >
                              <span>👁️</span>
                              <span>Buka Bukti</span>
                            </button>
                          ) : (
                            <span className="text-xs text-stone-400 font-mono">-</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={
                              p.status === 'TERVERIFIKASI'
                                ? 'success'
                                : p.status === 'DITOLAK'
                                ? 'danger'
                                : 'warning'
                            }
                            size="sm"
                          >
                            {p.status}
                          </Badge>
                          {p.rejectionReason && (
                            <div className="text-[11px] text-rose-600 mt-1 font-medium bg-rose-50 p-1.5 rounded border border-rose-100 leading-tight">
                              {p.rejectionReason}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          {isPending ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedProofPayment(p)}
                              className="text-xs border-emerald-700 text-emerald-800 hover:bg-emerald-50 font-semibold shadow-2xs"
                            >
                              Tinjau & Konfirmasi
                            </Button>
                          ) : (
                            <span className="text-xs text-stone-500 font-medium">
                              Oleh: {p.verifiedBy || '-'}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Tinjau & Verifikasi Bukti QRIS */}
      <Modal
        isOpen={!!selectedProofPayment}
        onClose={() => setSelectedProofPayment(null)}
        title="Verifikasi Bukti Pembayaran QRIS"
        subtitle={
          selectedProofPayment
            ? `${selectedProofPayment.memberName} - Rp${selectedProofPayment.amount.toLocaleString('id-ID')} (${selectedProofPayment.method})`
            : ''
        }
      >
        {selectedProofPayment && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl overflow-hidden border border-stone-200 bg-stone-900/5 flex items-center justify-center p-3">
              <img
                src={selectedProofPayment.proofImage || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&fit=crop'}
                alt="Bukti Transfer QRIS"
                className="max-h-80 object-contain rounded-lg shadow-sm"
              />
            </div>

            <div className="p-4 bg-stone-50 rounded-xl space-y-1.5 text-xs border border-stone-200/80">
              <div className="flex justify-between">
                <span className="text-stone-500">Anggota Pemohon:</span>
                <strong className="text-stone-900 font-semibold">{selectedProofPayment.memberName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Nominal Transfer:</span>
                <strong className="text-emerald-700 font-bold text-sm tabular-nums">Rp{selectedProofPayment.amount.toLocaleString('id-ID')}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Metode & ID Pinjaman:</span>
                <span className="font-mono text-stone-700">{selectedProofPayment.method} ({selectedProofPayment.loanId})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Waktu Pengajuan:</span>
                <span className="text-stone-700 font-medium">{selectedProofPayment.submittedAt}</span>
              </div>
              {selectedProofPayment.notes && (
                <div className="pt-1.5 border-t border-stone-200/60 text-stone-600 italic">
                  "{selectedProofPayment.notes}"
                </div>
              )}
            </div>

            {selectedProofPayment.status === 'PENDING_VERIFIKASI' ? (
              <div className="space-y-3 pt-3 border-t border-stone-200/70">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Alasan Penolakan <span className="font-normal text-stone-400">(Hanya jika transfer tidak sah/belum masuk)</span>:
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Contoh: Dana belum masuk mutasi rekening / struk tidak terbaca"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-xs focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleVerifyQris(false)}
                    className="border-rose-300 text-rose-700 hover:bg-rose-50 font-semibold"
                  >
                    Tolak Pembayaran
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleVerifyQris(true)}
                    className="bg-emerald-800 hover:bg-emerald-900 font-semibold shadow-xs"
                  >
                    ✓ Konfirmasi Dana Masuk & Sahkan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end pt-2">
                <Button variant="secondary" size="sm" onClick={() => setSelectedProofPayment(null)}>
                  Tutup
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Catat Pengeluaran Operasional Non-Anggota */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Catat Pengeluaran Beban Operasional Non-Anggota"
        subtitle="Formulir khusus Bendahara untuk mencatat beban biaya kantor, utilitas, ATK, dan perawatan"
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">Kategori Beban Operasional: *</label>
            <select
              value={expenseForm.category}
              onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as any })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none bg-white text-stone-800 font-medium"
            >
              <option value="BIAYA_OPERASIONAL_ATK">ATK & Perlengkapan Kantor</option>
              <option value="BIAYA_OPERASIONAL_LISTRIK_AIR">Listrik, Air & Internet</option>
              <option value="BIAYA_OPERASIONAL_SEWA">Sewa Tempat / Kantor</option>
              <option value="BIAYA_OPERASIONAL_PERAWATAN">Perawatan Gedung & Aset Fisik</option>
              <option value="BIAYA_OPERASIONAL_LAINNYA">Konsumsi Rapat / Biaya Jasa Lainnya</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-stone-800 mb-1.5">Nominal Biaya (Rp): *</label>
              <input
                type="number"
                min={1000}
                step={1000}
                required
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2 font-bold text-sm rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-800 mb-1.5">Tanggal Pengeluaran: *</label>
              <input
                type="date"
                required
                value={expenseForm.date}
                onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none text-stone-800 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">Sumber Pengeluaran Kas: *</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExpenseForm({ ...expenseForm, source: 'KAS_TUNAI' })}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  expenseForm.source === 'KAS_TUNAI'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-semibold ring-1 ring-emerald-700/40 shadow-2xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <div className="font-bold">💵 Kas Tunai Brankas</div>
                <div className="text-[11px] text-stone-500 mt-0.5">Dibayar fisik di kantor</div>
              </button>
              <button
                type="button"
                onClick={() => setExpenseForm({ ...expenseForm, source: 'BANK' })}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  expenseForm.source === 'BANK'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-semibold ring-1 ring-emerald-700/40 shadow-2xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <div className="font-bold">🏦 Rekening Bank Koperasi</div>
                <div className="text-[11px] text-stone-500 mt-0.5">Transfer bank / Giro</div>
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">Penerima Dana / Vendor Toko: *</label>
            <input
              type="text"
              required
              value={expenseForm.recipientOrVendor}
              onChange={(e) => setExpenseForm({ ...expenseForm, recipientOrVendor: e.target.value })}
              placeholder="Contoh: Toko Buku Gramedia / PT PLN Persero"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">Deskripsi & Keperluan: *</label>
            <textarea
              required
              rows={2}
              value={expenseForm.description}
              onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              placeholder="Contoh: Pembelian tinta printer, kertas A4 5 rim, dan buku kas folio"
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
            <Button variant="secondary" size="sm" type="button" onClick={() => setIsExpenseModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" size="sm" type="submit" className="bg-rose-700 hover:bg-rose-800 text-white font-semibold shadow-xs">
              Simpan Pengeluaran (Rp{expenseForm.amount.toLocaleString('id-ID')})
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Saldo Awal Mitra */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Pencatatan Saldo Awal Keuangan Mitra"
        subtitle="Masukkan saldo kas awal yang telah dimiliki mitra koperasi sebelum sistem ini dibuat"
      >
        <form onSubmit={handleImportInitialCash} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">Nominal Saldo Awal (Rp):</label>
            <input
              type="number"
              min={1000000}
              step={500000}
              required
              value={initialCashAmount}
              onChange={(e) => setInitialCashAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-base font-bold rounded-xl border border-stone-200 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700/20 focus:outline-none tabular-nums"
            />
            <p className="text-[11px] text-stone-500 mt-1.5">
              Saldo ini akan dicatat ke arus kas masuk sebagai modal awal kas/bank koperasi mitra.
            </p>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
            <Button variant="secondary" size="sm" type="button" onClick={() => setIsImportModalOpen(false)}>
              Batal
            </Button>
            <Button variant="primary" size="sm" type="submit" className="bg-emerald-800 hover:bg-emerald-900 font-semibold shadow-xs">
              Simpan Saldo Awal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
