import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { StatCard } from '../../components/ui/StatCard'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  IconLoans,
  IconShield,
  IconClock,
  IconCheck,
  IconPlus,
  IconCalendar,
} from '../../components/ui/Icons'
import { COOPERATIVE_RULES } from '../../constants/rules'
import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
} from '../../services/loanCalculator'
import { InstallmentSchedule } from '../../types'

export const MemberLoanPage: React.FC = () => {
  const {
    currentUser,
    members,
    loans,
    submitLoanApplication,
    payInstallment,
    submitInstallmentPayment,
    installmentPayments,
  } = useApp()

  const memberProfile = members.find(
    (m) =>
      (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
      (currentUser.memberId && String(m.id) === String(currentUser.memberId)) ||
      (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
  )
  const memberId = memberProfile?.id || currentUser.memberId || 'MEM-001'

  const memberLoans = loans.filter(
    (l) =>
      (memberId && String(l.memberId) === String(memberId)) ||
      (memberProfile && l.memberNumber === memberProfile.memberNumber)
  )
  const activeLoan = memberLoans.find((l) => l.status === 'ACTIVE' || l.status === 'EXTENDED')
  const completedLoans = memberLoans.filter((l) => l.status === 'PAID_OFF' || l.status === 'REJECTED')

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [amount, setAmount] = useState<number>(5_000_000)
  const [tenor, setTenor] = useState<number>(6)
  const [purpose, setPurpose] = useState<string>('')
  const [installmentFilter, setInstallmentFilter] = useState<'ALL' | 'UNPAID' | 'PAID'>('ALL')

  // Modal Pembayaran Angsuran (QRIS vs Tunai)
  const [payModal, setPayModal] = useState<{
    installment: InstallmentSchedule
    amount: number
    method: 'QRIS' | 'TUNAI'
    proofImage?: string
    notes: string
  } | null>(null)

  const [previewProofModal, setPreviewProofModal] = useState<string | null>(null)
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null)

  const estMonthly = calculateMonthlyInstallment(amount, tenor)
  const estAdminFees = calculateTotalAdminFees(tenor)
  const numPeriods = Math.ceil(tenor / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS)

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault()
    if (!purpose.trim()) return
    submitLoanApplication({
      principalAmount: amount,
      tenorMonths: tenor,
      purpose,
    })
    setIsApplyModalOpen(false)
    setPurpose('')
  }

  const handleOpenPayModal = (ins: InstallmentSchedule) => {
    setPayModal({
      installment: ins,
      amount: ins.amount,
      method: 'QRIS',
      proofImage: undefined,
      notes: `Angsuran Bulan ke-${ins.monthNumber}`,
    })
  }

  const handleConfirmPay = () => {
    if (!payModal || !activeLoan) return

    if (payModal.method === 'QRIS' && !payModal.proofImage) {
      alert('Mohon lampirkan foto / screenshot bukti QRIS terlebih dahulu sebelum mengirim.')
      return
    }

    if (payModal.method === 'TUNAI') {
      submitInstallmentPayment({
        loanId: activeLoan.id,
        amount: payModal.amount,
        method: 'TUNAI',
        notes: payModal.notes || `Angsuran Bulan ke-${payModal.installment.monthNumber} Tunai di Kantor`,
      })
      setPayModal(null)
      setSubmittedNotice('Permintaan pembayaran tunai dicatat! Silakan temui Bendahara di kantor koperasi untuk kuitansi sah.')
    } else {
      submitInstallmentPayment({
        loanId: activeLoan.id,
        amount: payModal.amount,
        method: payModal.method,
        proofImage: payModal.proofImage,
        notes: payModal.notes || `Angsuran Bulan ke-${payModal.installment.monthNumber} via ${payModal.method}`,
      })
      setPayModal(null)
      setSubmittedNotice('Bukti pembayaran QRIS berhasil dikirim! Menunggu konfirmasi verifikasi dari Bendahara.')
    }
  }

  const filteredInstallments = activeLoan?.installments.filter((ins) => {
    if (installmentFilter === 'UNPAID') return ins.status !== 'PAID'
    if (installmentFilter === 'PAID') return ins.status === 'PAID'
    return true
  }) || []

  // Antrean pembayaran QRIS anggota untuk pinjaman ini
  const myPendingQris = installmentPayments.filter(
    (p) => p.loanId === activeLoan?.id && p.status === 'PENDING_VERIFIKASI'
  )

  const isLoanUnlocked = memberProfile?.isLoanFeatureUnlocked ?? true

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">Fasilitas Pinjaman Anggota</h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Dukungan pembiayaan modal produktif dengan prinsip transparansi penuh dan tanpa denda bunga majemuk.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsApplyModalOpen(true)}
          disabled={!!activeLoan || !isLoanUnlocked}
          className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
        >
          <IconPlus size={16} />
          {activeLoan
            ? 'Pinjaman Masih Berjalan'
            : !isLoanUnlocked
            ? 'Simpanan Pokok Belum Cukup'
            : 'Ajukan Pinjaman Baru'}
        </Button>
      </div>

      {/* Lock Notice if Simpanan Pokok < 500k */}
      {!isLoanUnlocked && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-amber-200/80 flex items-center justify-center text-amber-800 shrink-0">
            <IconShield size={20} />
          </div>
          <div className="text-xs sm:text-sm leading-relaxed">
            <strong className="font-bold text-amber-900 block mb-0.5">Fasilitas Pinjaman Belum Aktif:</strong>
            Berdasarkan ketentuan AD/ART Koperasi Konsumen Desa Peduli Buruh Migran Indramayu, anggota wajib menyetor minimal 50% Simpanan Pokok (Rp500.000) atau lunas penuh (Rp1.000.000) sebelum dapat mengajukan pinjaman modal. Hubungi Bendahara koperasi untuk pelunasan Simpanan Pokok Anda.
          </div>
        </div>
      )}

      {/* Reassurance Banner: Zero Penalty Rule */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#054919] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-800/80 text-emerald-200 flex items-center justify-center shrink-0">
            <IconShield size={22} />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-emerald-100 flex items-center gap-2">
              Prinsip Gotong Royong: Bebas Denda Keterlambatan
            </h3>
            <p className="text-xs text-emerald-200/90 leading-relaxed mt-1 max-w-3xl">
              Koperasi kami <strong>tidak pernah membebani anggota dengan bunga majemuk atau denda penalti</strong>. Pinjaman dikelola dalam siklus <strong>periode 3 bulan</strong> dengan biaya administrasi terjangkau <strong>Rp30.000 per periode</strong>. Jika pinjaman belum selesai, masa pembayaran cukup diperpanjang ke periode berikutnya secara transparan.
            </p>
          </div>
        </div>
      </div>

      {/* Notice Message if payment submitted */}
      {submittedNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconCheck size={16} className="text-emerald-700 shrink-0" />
            <span>{submittedNotice}</span>
          </div>
          <button
            onClick={() => setSubmittedNotice(null)}
            className="text-emerald-800 font-bold hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Active Loan Details */}
      {activeLoan ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Sisa Pokok Pinjaman"
              value={`Rp${activeLoan.remainingBalance.toLocaleString('id-ID')}`}
              subValue={`Dari total pokok Rp${activeLoan.principalAmount.toLocaleString('id-ID')}`}
              variant="highlight"
              icon={<IconLoans size={20} />}
            />
            <StatCard
              label="Angsuran Bulanan"
              value={`Rp${activeLoan.monthlyInstallment.toLocaleString('id-ID')}`}
              subValue="Dihitung proporsional murni"
              icon={<IconCalendar size={20} />}
            />
            <StatCard
              label="Status Periode"
              value={activeLoan.status === 'EXTENDED' ? 'Perpanjangan' : 'Periode Normal'}
              subValue={`Periode ke-${activeLoan.periods.length} (Biaya: Rp30.000)`}
              icon={<IconClock size={20} />}
            />
            <StatCard
              label="Total Telah Dibayar"
              value={`Rp${activeLoan.paidBalance.toLocaleString('id-ID')}`}
              subValue={`${Math.round((activeLoan.paidBalance / activeLoan.principalAmount) * 100)}% lunas`}
              icon={<IconCheck size={20} />}
            />
          </div>

          {/* Antrean Verifikasi QRIS Anda */}
          {myPendingQris.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                Pembayaran Anda Sedang Diverifikasi oleh Bendahara ({myPendingQris.length} Transaksi):
              </div>
              {myPendingQris.map((p) => (
                <div key={p.id} className="text-[11px] text-[#526158] flex items-center justify-between">
                  <span>• {p.paymentNumber}: Rp{p.amount.toLocaleString('id-ID')} via {p.method} ({p.submittedAt})</span>
                  {p.proofImage && (
                    <button
                      type="button"
                      onClick={() => setPreviewProofModal(p.proofImage!)}
                      className="font-bold text-emerald-800 underline ml-2 cursor-pointer"
                    >
                      Lihat Bukti
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Timeline Periode 3 Bulanan */}
          <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#17211C]">
                  Perjalanan Siklus Periode Pinjaman ({activeLoan.loanNumber})
                </h2>
                <p className="text-xs text-[#526158]">
                  Setiap periode mencakup durasi 3 bulan dengan biaya administrasi Rp30.000.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeLoan.periods.map((p) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border ${
                    p.status === 'ACTIVE'
                      ? 'border-[#075D20] bg-emerald-50/40'
                      : p.status === 'EXTENDED'
                      ? 'border-amber-300 bg-amber-50/40'
                      : 'border-[#DCE3DE] bg-[#F8FAF7]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold mb-1">
                    <span className="text-sm">Periode {p.periodNumber}</span>
                    <Badge size="sm" variant={p.status === 'ACTIVE' ? 'success' : 'neutral'}>
                      {p.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-[#526158]">
                    {p.startDate} s/d {p.endDate}
                  </div>
                  <div className="text-xs text-[#075D20] font-semibold mt-2">
                    Biaya Admin: Rp{p.adminFee.toLocaleString('id-ID')} {p.adminFeePaid ? '(Lunas)' : ''}
                  </div>
                  <div className="text-[11px] text-[#7A857F] mt-1">{p.notes}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabel Jadwal Angsuran & Opsi Pembayaran QRIS / Tunai */}
          <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#F0F3EF] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#17211C]">
                  Jadwal Angsuran & Pembayaran Mandiri
                </h2>
                <p className="text-xs text-[#526158]">
                  Pilih angsuran untuk membayar via QRIS atau catat pelunasan tunai di kantor.
                </p>
              </div>

              {/* Filter */}
              <div className="inline-flex rounded-xl border border-[#DCE3DE] p-0.5 text-xs bg-[#F8FAF7]">
                <button
                  onClick={() => setInstallmentFilter('ALL')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                    installmentFilter === 'ALL' ? 'bg-white font-semibold text-[#17211C] shadow-2xs' : 'text-[#7A857F]'
                  }`}
                >
                  Semua ({activeLoan.installments.length})
                </button>
                <button
                  onClick={() => setInstallmentFilter('UNPAID')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                    installmentFilter === 'UNPAID' ? 'bg-white font-semibold text-amber-800 shadow-2xs' : 'text-[#7A857F]'
                  }`}
                >
                  Belum Lunas
                </button>
                <button
                  onClick={() => setInstallmentFilter('PAID')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                    installmentFilter === 'PAID' ? 'bg-white font-semibold text-emerald-800 shadow-2xs' : 'text-[#7A857F]'
                  }`}
                >
                  Sudah Lunas
                </button>
              </div>
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">Bulan Ke</th>
                    <th className="py-2.5 font-medium">Periode</th>
                    <th className="py-2.5 font-medium">Jatuh Tempo</th>
                    <th className="py-2.5 font-medium">Nominal Angsuran</th>
                    <th className="py-2.5 font-medium">Status</th>
                    <th className="py-2.5 font-medium text-right">Opsi Pembayaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredInstallments.map((ins) => {
                    const isPaid = ins.status === 'PAID'
                    return (
                      <tr key={ins.id} className="hover:bg-[#F8FAF7] transition-colors">
                        <td className="py-3 font-semibold text-[#17211C]">
                          Bulan ke-{ins.monthNumber}
                        </td>
                        <td className="py-3 text-xs text-[#526158]">
                          Periode {ins.periodNumber}
                        </td>
                        <td className="py-3 text-xs text-[#526158]">
                          {ins.dueDate}
                        </td>
                        <td className="py-3 font-semibold font-mono text-[#17211C] tabular-nums">
                          Rp{ins.amount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3">
                          <Badge variant={isPaid ? 'success' : ins.status === 'DUE' ? 'warning' : 'neutral'} size="sm">
                            {isPaid ? 'Lunas' : ins.status === 'DUE' ? 'Jatuh Tempo' : 'Menunggu'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {!isPaid ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenPayModal(ins)}
                              className="border-[#075D20] text-[#075D20] hover:bg-[#F0F7F4] text-xs font-semibold"
                            >
                              Bayar (QRIS / Tunai)
                            </Button>
                          ) : (
                            <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <IconCheck size={14} /> Selesai
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden space-y-3">
              {filteredInstallments.map((ins) => {
                const isPaid = ins.status === 'PAID'
                return (
                  <div
                    key={ins.id}
                    className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-sm text-[#17211C]">
                          Bulan ke-{ins.monthNumber}
                        </span>
                        <span className="text-xs text-[#7A857F] ml-2">
                          (Periode {ins.periodNumber})
                        </span>
                      </div>
                      <Badge variant={isPaid ? 'success' : ins.status === 'DUE' ? 'warning' : 'neutral'} size="sm">
                        {isPaid ? 'Lunas' : ins.status === 'DUE' ? 'Jatuh Tempo' : 'Menunggu'}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#DCE3DE]/60">
                      <span className="text-[#526158]">Jatuh Tempo: {ins.dueDate}</span>
                      <span className="font-mono font-bold text-sm text-[#17211C]">
                        Rp{ins.amount.toLocaleString('id-ID')}
                      </span>
                    </div>

                    {!isPaid ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenPayModal(ins)}
                        className="w-full justify-center mt-1 text-xs font-semibold"
                      >
                        Bayar Angsuran (QRIS / Tunai)
                      </Button>
                    ) : (
                      <div className="text-center text-xs text-emerald-700 font-semibold py-1 bg-emerald-50 rounded-lg border border-emerald-200 flex items-center justify-center gap-1">
                        <IconCheck size={14} /> Angsuran Telah Lunas
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-2xl p-8 sm:p-12 text-center border border-[#DCE3DE] shadow-xs max-w-2xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#075D20] flex items-center justify-center mx-auto shadow-2xs">
            <IconLoans size={32} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#17211C]">
              Anda Belum Memiliki Pinjaman Aktif
            </h3>
            <p className="text-xs sm:text-sm text-[#526158] mt-1 max-w-md mx-auto leading-relaxed">
              Manfaatkan fasilitas pinjaman modal kerja koperasi dengan biaya administrasi terjangkau Rp30.000 per 3 bulan dan tanpa denda keterlambatan.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => setIsApplyModalOpen(true)}
            className="flex items-center gap-1.5 mx-auto"
          >
            <IconPlus size={16} />
            Ajukan Pinjaman Sekarang
          </Button>
        </div>
      )}

      {/* Riwayat Pinjaman Terdahulu */}
      {completedLoans.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#17211C]">
            Riwayat Pinjaman Terdahulu
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">No. Pinjaman</th>
                  <th className="py-2.5 font-medium">Keperluan</th>
                  <th className="py-2.5 font-medium">Pokok</th>
                  <th className="py-2.5 font-medium">Tenor</th>
                  <th className="py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3EF]">
                {completedLoans.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAF7] transition-colors">
                    <td className="py-3 font-mono text-xs text-[#075D20] font-semibold">{l.loanNumber}</td>
                    <td className="py-3 text-xs text-[#17211C]">{l.purpose}</td>
                    <td className="py-3 text-xs font-semibold font-mono tabular-nums">Rp{l.principalAmount.toLocaleString('id-ID')}</td>
                    <td className="py-3 text-xs text-[#526158]">{l.tenorMonths} Bulan</td>
                    <td className="py-3">
                      <Badge variant={l.status === 'PAID_OFF' ? 'success' : 'neutral'} size="sm">
                        {l.status === 'PAID_OFF' ? 'Lunas Selesai' : 'Ditolak'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Pembayaran Angsuran (Tunai vs QRIS) */}
      <Modal
        isOpen={!!payModal}
        onClose={() => setPayModal(null)}
        title="Pembayaran Angsuran Pinjaman"
        subtitle={payModal ? `Bulan ke-${payModal.installment.monthNumber} (Periode ${payModal.installment.periodNumber})` : ''}
        maxWidth="lg"
      >
        {payModal && (
          <div className="space-y-4 text-xs">
            {/* Pilihan Metode: QRIS vs Tunai */}
            <div>
              <label className="block font-semibold text-[#17211C] mb-1.5">Pilih Metode Pembayaran:</label>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setPayModal({ ...payModal, method: 'QRIS' })}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    payModal.method === 'QRIS'
                      ? 'border-[#075D20] bg-[#F0F7F4] text-[#075D20] font-semibold ring-1 ring-[#075D20] shadow-xs'
                      : 'border-[#DCE3DE] bg-white text-[#526158] hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span className="text-base">📲</span> QRIS Dinamis
                  </div>
                  <div className="text-[10px] text-[#7A857F] mt-0.5 font-normal">m-Banking & e-Wallet</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPayModal({ ...payModal, method: 'TUNAI' })}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    payModal.method === 'TUNAI'
                      ? 'border-[#075D20] bg-[#F0F7F4] text-[#075D20] font-semibold ring-1 ring-[#075D20] shadow-xs'
                      : 'border-[#DCE3DE] bg-white text-[#526158] hover:bg-stone-50'
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span className="text-base">💵</span> Setor Tunai
                  </div>
                  <div className="text-[10px] text-[#7A857F] mt-0.5 font-normal">Kantor Koperasi</div>
                </button>
              </div>
            </div>

            {/* Input Nominal Fleksibel */}
            <div>
              <label className="block font-semibold text-[#17211C] mb-1">
                Nominal yang Ingin Dibayarkan (Rupiah):
              </label>
              <input
                type="number"
                min={50_000}
                step={50_000}
                value={payModal.amount}
                onChange={(e) => setPayModal({ ...payModal, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-sm sm:text-base font-bold rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none font-mono tabular-nums"
              />
              <p className="text-[11px] text-[#7A857F] mt-1">
                Tagihan angsuran bulan ini: <strong>Rp{payModal.installment.amount.toLocaleString('id-ID')}</strong>. Anda dapat mencicil sesuai kemampuan finansial.
              </p>
            </div>

            {payModal.method === 'QRIS' && (
              /* QRIS Details */
              <div className="p-3.5 sm:p-4 rounded-xl bg-gray-50 border border-[#DCE3DE] space-y-3">
                <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
                  <div className="p-3 bg-white rounded-xl border border-[#DCE3DE] text-center shrink-0 shadow-2xs">
                    <img
                      src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=KOPERASI-PMI-ANGSURAN"
                      alt="QRIS Angsuran"
                      className="w-28 h-28 object-contain mx-auto"
                    />
                    <span className="text-[10px] font-bold text-stone-700 block mt-1 tracking-wider">
                      QRIS RESMI KOPERASI
                    </span>
                  </div>

                  <div className="space-y-1 text-xs flex-1">
                    <div className="font-bold text-[#17211C]">Cara Pembayaran QRIS:</div>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-[#526158]">
                      <li>Buka aplikasi m-Banking (BCA, BRI, Livin) atau e-Wallet (GoPay, OVO, ShopeePay, DANA).</li>
                      <li>Scan QR code di samping dan masukkan nominal yang sesuai.</li>
                      <li>Simpan tangkapan layar (screenshot) bukti pembayaran Anda.</li>
                    </ol>
                  </div>
                </div>

                {/* Upload Bukti QRIS */}
                <div>
                  <label className="block font-semibold text-[#17211C] mb-1">
                    Unggah Bukti Struk / Screenshot QRIS: *
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onloadend = () => {
                          setPayModal({ ...payModal, proofImage: reader.result as string })
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                    className="w-full text-xs text-[#526158] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-800 hover:file:bg-emerald-100 cursor-pointer"
                    required
                  />
                  {payModal.proofImage && (
                    <div className="mt-2.5 p-2 rounded-xl bg-white border border-[#DCE3DE] inline-flex items-center gap-2.5">
                      <img
                        src={payModal.proofImage}
                        alt="Bukti QRIS"
                        className="h-14 w-14 sm:h-16 sm:w-16 object-cover rounded-lg border border-[#DCE3DE]"
                      />
                      <div>
                        <span className="text-xs font-bold text-emerald-800 block">Bukti QRIS Terlampir ✓</span>
                        <span className="text-[10px] text-[#7A857F]">Siap dikirim untuk verifikasi.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {payModal.method === 'TUNAI' && (
              /* Tunai Info */
              <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <span>📍</span> Pembayaran Tunai Langsung di Sekretariat:
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  Silakan serahkan uang tunai sebesar <strong>Rp{payModal.amount.toLocaleString('id-ID')}</strong> kepada Bendahara di kantor koperasi pada jam kerja. Bukti kuitansi fisik akan langsung diterbitkan.
                </p>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
              <Button variant="secondary" size="sm" onClick={() => setPayModal(null)} className="w-full sm:w-auto">
                Batal
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmPay} className="w-full sm:w-auto">
                {payModal.method === 'TUNAI'
                  ? 'Konfirmasi Pembayaran Tunai'
                  : `Kirim Bukti Pembayaran (Rp${payModal.amount.toLocaleString('id-ID')})`}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Form Pengajuan Pinjaman */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title="Form Pengajuan Pinjaman Modal Koperasi"
        subtitle="Simulasi cicilan dihitung otomatis secara transparan"
        maxWidth="lg"
      >
        <form onSubmit={handleApply} className="space-y-4 sm:space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Nominal Pinjaman yang Diajukan (Rupiah):
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm font-bold text-[#7A857F]">
                Rp
              </span>
              <input
                type="number"
                min={COOPERATIVE_RULES.MIN_LOAN_AMOUNT}
                max={COOPERATIVE_RULES.MAX_LOAN_AMOUNT}
                step={500_000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none font-bold font-mono tabular-nums"
                required
              />
            </div>
            <p className="text-[11px] text-[#7A857F] mt-1">
              Batas pinjaman: Rp{COOPERATIVE_RULES.MIN_LOAN_AMOUNT.toLocaleString('id-ID')} s/d Rp{COOPERATIVE_RULES.MAX_LOAN_AMOUNT.toLocaleString('id-ID')}.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Pilihan Jangka Waktu (Tenor):
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[3, 6, 9, 12].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenor(t)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer transition-all text-center ${
                    tenor === t
                      ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                      : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                  }`}
                >
                  {t} Bulan
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Keperluan / Rencana Usaha:
            </label>
            <textarea
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Contoh: Pembelian etalase baru dan bahan baku kedai makanan..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none resize-none"
              required
            />
          </div>

          {/* Kalkulasi Ringkasan */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-2 text-xs">
            <div className="font-bold text-[#17211C] mb-1 border-b border-[#DCE3DE] pb-1.5 flex items-center justify-between">
              <span>Ringkasan Simulasi Pembayaran</span>
              <span className="text-[10px] text-emerald-800 font-normal">Bebas Bunga Majemuk</span>
            </div>
            <div className="flex justify-between text-[#526158]">
              <span>Angsuran Pokok per Bulan:</span>
              <span className="font-semibold font-mono tabular-nums text-[#17211C]">
                Rp{estMonthly.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-[#526158]">
              <span>Jumlah Siklus Periode (3 bulanan):</span>
              <span>{numPeriods} Periode</span>
            </div>
            <div className="flex justify-between text-[#526158]">
              <span>Biaya Admin per Periode:</span>
              <span>Rp{COOPERATIVE_RULES.LOAN_ADMIN_FEE.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between font-bold text-[#17211C] border-t border-[#DCE3DE] pt-1.5 text-sm">
              <span>Total Estimasi Pengembalian:</span>
              <span className="text-[#075D20] tabular-nums">
                Rp{(amount + estAdminFees).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
            <Button variant="secondary" size="sm" type="button" onClick={() => setIsApplyModalOpen(false)} className="w-full sm:w-auto">
              Batal
            </Button>
            <Button variant="primary" size="sm" type="submit" className="w-full sm:w-auto">
              Kirim Pengajuan Pinjaman
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Preview Bukti Struk Angsuran Full Size */}
      <Modal
        isOpen={!!previewProofModal}
        onClose={() => setPreviewProofModal(null)}
        title="Bukti Struk Pembayaran Angsuran"
        subtitle="Dokumen bukti pembayaran sah yang diunggah anggota"
      >
        <div className="space-y-4">
          <div className="max-h-[60vh] sm:max-h-[70vh] overflow-auto rounded-xl border border-[#DCE3DE] bg-stone-100 p-2 flex items-center justify-center">
            {previewProofModal && (
              <img
                src={previewProofModal}
                alt="Bukti Angsuran Penuh"
                className="max-w-full max-h-[50vh] sm:max-h-[60vh] object-contain rounded-lg"
              />
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setPreviewProofModal(null)} className="w-full sm:w-auto">
              Tutup Pratinjau
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
