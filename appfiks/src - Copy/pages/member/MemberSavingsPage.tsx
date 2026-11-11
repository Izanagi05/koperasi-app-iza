import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { StatCard } from '../../components/ui/StatCard'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  IconSavings,
  IconShield,
  IconTrendingUp,
  IconPlus,
  IconSearch,
  IconCheck,
  IconInfo,
  IconClock,
  IconEye,
  IconBuilding,
} from '../../components/ui/Icons'
import { COOPERATIVE_RULES } from '../../constants/rules'

export const MemberSavingsPage: React.FC = () => {
  const { currentUser, members, savings, getMemberSavingsSummary, submitSavingsDeposit } = useApp()
  const memberProfile = members.find(
    (m) =>
      (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
      (currentUser.memberId && String(m.id) === String(currentUser.memberId)) ||
      (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
  )
  const memberId = memberProfile?.id || currentUser.memberId || 'MEM-001'

  // Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
  const [depositType, setDepositType] = useState<'WAJIB' | 'SUKARELA' | 'POKOK'>('WAJIB')
  const [depositMonths, setDepositMonths] = useState(1)
  const [customAmount, setCustomAmount] = useState<number>(50_000)
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'TUNAI'>('QRIS')
  const [proofImage, setProofImage] = useState<string>('')
  const [depositNotes, setDepositNotes] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  // Filter & Search State
  const [filterType, setFilterType] = useState<'ALL' | 'POKOK' | 'WAJIB' | 'SUKARELA'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [previewImageModal, setPreviewImageModal] = useState<string | null>(null)

  const summary = getMemberSavingsSummary(memberId)
  const memberSavingsHistory = savings.filter(
    (s) =>
      (memberId && String(s.memberId) === String(memberId)) ||
      (memberProfile && s.memberName === memberProfile.fullName)
  )

  const pendingDeposits = memberSavingsHistory.filter((s) => s.status === 'PENDING_VERIFIKASI')

  const filteredList = memberSavingsHistory.filter((s) => {
    if (filterType === 'POKOK' && s.type !== 'POKOK') return false
    if (filterType === 'WAJIB' && s.type !== 'WAJIB') return false
    if (filterType === 'SUKARELA' && s.type !== 'SUKARELA') return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        s.referenceNumber.toLowerCase().includes(q) ||
        (s.notes?.toLowerCase().includes(q) ?? false) ||
        s.recordedBy.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran berkas maksimal 5MB.')
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setProofImage(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const getComputedAmount = () => {
    if (depositType === 'WAJIB') return depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS
    if (depositType === 'SUKARELA') return customAmount
    if (depositType === 'POKOK') {
      return memberProfile?.simpananPokokStatus === 'PARTIAL_500K' ? 500_000 : 1_000_000
    }
    return 0
  }

  const handleExecuteDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nominal = getComputedAmount()

    if (nominal <= 0) {
      alert('Mohon tentukan nominal setoran yang valid.')
      return
    }

    if (paymentMethod === 'QRIS' && !proofImage) {
      alert('Mohon unggah foto / tangkapan layar bukti pembayaran QRIS terlebih dahulu.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await submitSavingsDeposit({
        memberId,
        type: depositType,
        amount: nominal,
        paymentMethod,
        proofImage,
        notes: depositNotes || `Setoran ${depositType} via ${paymentMethod}`,
      })
      setStatusNotice(res.message)
      setIsDepositModalOpen(false)
      setProofImage('')
      setDepositNotes('')
    } catch (err: any) {
      alert(err.message || 'Gagal mengirim bukti setoran.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">Simpanan Anggota</h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Laporan kepemilikan Simpanan Pokok, Simpanan Wajib bulanan, dan Simpanan Sukarela Anda.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsDepositModalOpen(true)}
          className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
        >
          <IconPlus size={16} />
          Setor Simpanan & Upload Bukti
        </Button>
      </div>

      {/* Success / Status Notice */}
      {statusNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <IconCheck size={18} className="text-emerald-700 shrink-0" />
            <span>{statusNotice}</span>
          </div>
          <button
            onClick={() => setStatusNotice(null)}
            className="text-emerald-800 font-bold hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Pending Verification Notice */}
      {pendingDeposits.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-amber-200/80 flex items-center justify-center text-amber-800 shrink-0 mt-0.5">
            <IconClock size={20} />
          </div>
          <div className="text-xs sm:text-sm leading-relaxed">
            <strong className="font-bold text-amber-900 block mb-0.5">
              Terdapat {pendingDeposits.length} Setoran Sedang Menunggu Verifikasi Bendahara:
            </strong>
            {pendingDeposits.map((p) => (
              <div key={p.id} className="text-xs text-amber-900/90 mt-1">
                • {p.referenceNumber}: Simpanan {p.type} senilai <strong>Rp{p.amount.toLocaleString('id-ID')}</strong> via {p.paymentMethod || 'QRIS'} ({p.transactionDate}). Bukti pembayaran Anda telah tersimpan dan sedang diverifikasi Bendahara.
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <StatCard
          label="Total Simpanan Keseluruhan"
          value={`Rp${summary.total.toLocaleString('id-ID')}`}
          subValue="Aset tabungan anggota di koperasi"
          icon={<IconSavings size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Simpanan Pokok (1 Kali)"
          value={`Rp${summary.pokok.toLocaleString('id-ID')}`}
          subValue={
            memberProfile?.simpananPokokStatus === 'PARTIAL_500K'
              ? 'Terbayar 50% (Rp500.000) - Hak Pinjaman Terbuka'
              : memberProfile?.simpananPokokPaid
              ? `Lunas penuh pada ${memberProfile.simpananPokokPaidAt || '-'}`
              : 'Belum terbayar'
          }
          icon={<IconShield size={22} />}
        />

        <StatCard
          label="Simpanan Wajib Terkumpul"
          value={`Rp${summary.wajib.toLocaleString('id-ID')}`}
          subValue={`Setoran rutin Rp${COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString('id-ID')}/bulan`}
          icon={<IconTrendingUp size={22} />}
        />
      </div>

      {/* Daftar Riwayat Simpanan */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#DCE3DE] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#F0F3EF] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17211C]">Buku Mutasi Simpanan Anda</h2>
            <p className="text-xs text-[#526158]">
              Catatan mutasi setor simpanan pokok, simpanan wajib, dan simpanan sukarela.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search */}
            <div className="relative">
              <IconSearch size={14} className="absolute left-3 top-2.5 text-[#7A857F]" />
              <input
                type="text"
                placeholder="Cari no. bukti / catatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none w-full sm:w-48"
              />
            </div>

            {/* Filter */}
            <div className="inline-flex rounded-xl border border-[#DCE3DE] p-0.5 text-xs bg-[#F8FAF7]">
              {(['ALL', 'POKOK', 'WAJIB', 'SUKARELA'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                    filterType === t ? 'bg-white font-semibold text-[#17211C] shadow-2xs' : 'text-[#7A857F]'
                  }`}
                >
                  {t === 'ALL' ? 'Semua' : t === 'POKOK' ? 'Pokok' : t === 'WAJIB' ? 'Wajib' : 'Sukarela'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <EmptyState
            title="Belum Ada Riwayat Simpanan"
            description="Anda belum memiliki mutasi setoran untuk filter ini. Silakan klik tombol 'Setor Simpanan & Upload Bukti' untuk menambah simpanan Anda."
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">Tanggal</th>
                    <th className="py-2.5 font-medium">No. Bukti</th>
                    <th className="py-2.5 font-medium">Jenis</th>
                    <th className="py-2.5 font-medium">Metode</th>
                    <th className="py-2.5 font-medium">Status Verifikasi</th>
                    <th className="py-2.5 font-medium">Catatan / Bukti</th>
                    <th className="py-2.5 font-medium text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredList.map((s) => {
                    const isPending = s.status === 'PENDING_VERIFIKASI'
                    const isRejected = s.status === 'DITOLAK'
                    return (
                      <tr key={s.id} className="hover:bg-[#F8FAF7] transition-colors">
                        <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                          {s.transactionDate}
                        </td>
                        <td className="py-3 font-mono font-semibold text-xs text-[#17211C]">
                          {s.referenceNumber}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={s.type === 'POKOK' ? 'info' : s.type === 'WAJIB' ? 'success' : 'neutral'}
                            size="sm"
                          >
                            {s.type === 'POKOK' ? 'Pokok' : s.type === 'WAJIB' ? 'Wajib' : 'Sukarela'}
                          </Badge>
                        </td>
                        <td className="py-3 text-xs text-[#526158]">
                          {s.paymentMethod ? s.paymentMethod.replace('_', ' ') : 'KAS TUNAI'}
                        </td>
                        <td className="py-3">
                          {isPending ? (
                            <Badge variant="warning" size="sm" className="animate-pulse">
                              Menunggu Verifikasi
                            </Badge>
                          ) : isRejected ? (
                            <Badge variant="danger" size="sm">
                              Ditolak
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              Terverifikasi
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 text-xs text-[#526158]">
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[180px]">
                              {s.notes || (s.type === 'POKOK' ? 'Setoran awal anggota' : 'Setoran rutin')}
                            </span>
                            {s.proofImageUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewImageModal(s.proofImageUrl!)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md hover:bg-emerald-100 cursor-pointer shrink-0"
                              >
                                <IconEye size={12} />
                                Bukti
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 font-mono font-bold text-sm text-[#075D20] text-right whitespace-nowrap">
                          +Rp{s.amount.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="sm:hidden space-y-3">
              {filteredList.map((s) => {
                const isPending = s.status === 'PENDING_VERIFIKASI'
                const isRejected = s.status === 'DITOLAK'
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-[#17211C]">
                        {s.referenceNumber}
                      </span>
                      <div className="flex items-center gap-1">
                        <Badge
                          variant={s.type === 'POKOK' ? 'info' : s.type === 'WAJIB' ? 'success' : 'neutral'}
                          size="sm"
                        >
                          {s.type}
                        </Badge>
                        {isPending ? (
                          <Badge variant="warning" size="sm">Pending</Badge>
                        ) : isRejected ? (
                          <Badge variant="danger" size="sm">Ditolak</Badge>
                        ) : (
                          <Badge variant="success" size="sm">Sah</Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-[#526158] flex justify-between items-center">
                      <span>{s.notes || 'Setoran'}</span>
                      {s.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewImageModal(s.proofImageUrl!)}
                          className="text-[11px] font-bold text-emerald-700 underline"
                        >
                          Lihat Struk
                        </button>
                      )}
                    </div>
                    <div className="pt-2 border-t border-[#DCE3DE]/60 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#7A857F]">
                        {s.transactionDate} • {s.paymentMethod || 'KAS TUNAI'}
                      </span>
                      <span className="font-mono font-bold text-sm text-[#075D20]">
                        +Rp{s.amount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Modal Form Setor Simpanan & Unggah Bukti Pembayaran */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Form Setor Simpanan & Pembayaran"
        subtitle="Setor Simpanan Wajib, Sukarela, atau Pokok via QRIS atau Tunai di Kantor"
        maxWidth="lg"
      >
        <form onSubmit={handleExecuteDeposit} className="space-y-4">
          {/* Pilihan Jenis Simpanan */}
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Pilih Jenis Simpanan:
            </label>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setDepositType('WAJIB')}
                className={`py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-medium border cursor-pointer transition-all text-center leading-tight ${
                  depositType === 'WAJIB'
                    ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                    : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                }`}
              >
                Simpanan Wajib
              </button>
              <button
                type="button"
                onClick={() => setDepositType('SUKARELA')}
                className={`py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-medium border cursor-pointer transition-all text-center leading-tight ${
                  depositType === 'SUKARELA'
                    ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                    : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                }`}
              >
                Simpanan Sukarela
              </button>
              <button
                type="button"
                onClick={() => setDepositType('POKOK')}
                className={`py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-medium border cursor-pointer transition-all text-center leading-tight ${
                  depositType === 'POKOK'
                    ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                    : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                }`}
              >
                Simpanan Pokok
              </button>
            </div>
          </div>

          {/* Konfigurasi Nominal Berdasarkan Jenis */}
          {depositType === 'WAJIB' && (
            <div>
              <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
                Jumlah Bulan yang Ingin Dibayarkan (Rp{COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString('id-ID')}/bln):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDepositMonths(m)}
                    className={`py-2 px-2.5 rounded-xl border cursor-pointer transition-all text-center ${
                      depositMonths === m
                        ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                        : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-bold">{m} Bulan</div>
                    <div className="text-[10px] opacity-80 mt-0.5">
                      Rp{(m * COOPERATIVE_RULES.MONTHLY_SAVINGS).toLocaleString('id-ID')}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {depositType === 'SUKARELA' && (
            <div>
              <label className="block text-xs font-semibold text-[#17211C] mb-1">
                Nominal Simpanan Sukarela (Rupiah):
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm font-bold text-[#7A857F]">Rp</span>
                <input
                  type="number"
                  min={10_000}
                  step={10_000}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(Number(e.target.value))}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none font-bold font-mono"
                  required
                />
              </div>
            </div>
          )}

          {depositType === 'POKOK' && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div className="font-bold">Pelunasan Simpanan Pokok:</div>
              <p>
                Nominal: <strong>Rp{getComputedAmount().toLocaleString('id-ID')}</strong> (Syarat utama pembukaan fasilitas pinjaman dan keanggotaan penuh).
              </p>
            </div>
          )}

          {/* Pilihan Metode Pembayaran - Hanya QRIS & Tunai */}
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Pilihan Metode Pembayaran:
            </label>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('QRIS')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  paymentMethod === 'QRIS'
                    ? 'border-[#075D20] bg-emerald-50/80 text-[#075D20] font-bold shadow-xs ring-1 ring-[#075D20]'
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
                onClick={() => setPaymentMethod('TUNAI')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                  paymentMethod === 'TUNAI'
                    ? 'border-[#075D20] bg-emerald-50/80 text-[#075D20] font-bold shadow-xs ring-1 ring-[#075D20]'
                    : 'border-[#DCE3DE] bg-white text-[#526158] hover:bg-stone-50'
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span className="text-base">💵</span> Setor Tunai
                </div>
                <div className="text-[10px] text-[#7A857F] mt-0.5 font-normal">Sekretariat Koperasi</div>
              </button>
            </div>
          </div>

          {/* Detail QRIS */}
          {paymentMethod === 'QRIS' && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-stone-50 border border-stone-200 text-center space-y-2.5 text-xs">
              <div className="font-bold text-[#17211C]">Pindai Kode QRIS Koperasi Peduli PMI:</div>
              <div className="w-32 h-32 sm:w-36 sm:h-36 mx-auto bg-white p-2 rounded-xl border border-[#DCE3DE] flex items-center justify-center shadow-2xs">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=KOPERASI-DESA-PEDULI-PMI-SETORAN"
                  alt="QRIS Setoran Koperasi"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-[11px] text-[#526158] max-w-sm mx-auto leading-relaxed">
                Dapat dipindai menggunakan m-Banking (BCA, BRI, Mandiri, BNI) atau dompet digital (GoPay, OVO, ShopeePay, DANA).
              </p>
            </div>
          )}

          {/* Detail Tunai */}
          {paymentMethod === 'TUNAI' && (
            <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <span>📍</span> Setoran Tunai Langsung di Kantor Koperasi:
              </div>
              <p className="text-[11px] leading-relaxed text-amber-900">
                Silakan datang ke Sekretariat Koperasi di Desa Juntinyuat RT 02/RW 01, Indramayu. Serahkan uang tunai kepada Bendahara untuk pencetakan bukti kuitansi fisik sah.
              </p>
            </div>
          )}

          {/* Upload Bukti Struk (Hanya untuk QRIS) */}
          {paymentMethod === 'QRIS' && (
            <div>
              <label className="block text-xs font-semibold text-[#17211C] mb-1">
                Unggah Bukti Struk / Screenshot QRIS: *
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="w-full text-xs text-[#526158] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-800 hover:file:bg-emerald-100 cursor-pointer"
                required
              />
              {proofImage && (
                <div className="mt-2.5 p-2 rounded-xl bg-stone-50 border border-[#DCE3DE] inline-flex items-center gap-3">
                  <img
                    src={proofImage}
                    alt="Pratinjau Bukti"
                    className="h-14 w-14 sm:h-16 sm:w-16 object-cover rounded-lg border border-[#DCE3DE]"
                  />
                  <div>
                    <span className="text-xs font-bold text-emerald-800 block">Bukti Siap Diunggah ✓</span>
                    <span className="text-[10px] text-[#7A857F]">Pastikan nominal dan tanggal transaksi terlihat jelas.</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Catatan / Keterangan Pengirim */}
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Catatan Pengirim (Opsional):
            </label>
            <input
              type="text"
              placeholder={paymentMethod === 'QRIS' ? "Contoh: QRIS via BCA a.n. Siti Aminah" : "Contoh: Setoran tunai titip Bendahara"}
              value={depositNotes}
              onChange={(e) => setDepositNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none"
            />
          </div>

          {/* Total Ringkasan */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#526158]">
              {paymentMethod === 'QRIS' ? 'Total yang Harus Dipindai (QRIS):' : 'Total Setoran Tunai:'}
            </span>
            <span className="text-base font-mono font-bold text-[#075D20]">
              Rp{getComputedAmount().toLocaleString('id-ID')}
            </span>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => setIsDepositModalOpen(false)}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting
                ? 'Mengirim Bukti...'
                : paymentMethod === 'TUNAI'
                ? 'Konfirmasi Setoran Tunai'
                : 'Kirim Bukti Pembayaran QRIS'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Preview Bukti Transfer Full Size */}
      <Modal
        isOpen={!!previewImageModal}
        onClose={() => setPreviewImageModal(null)}
        title="Bukti Struk Pembayaran"
        subtitle="Dokumen transaksi sah yang diunggah anggota"
      >
        <div className="space-y-4">
          <div className="max-h-[60vh] sm:max-h-[70vh] overflow-auto rounded-xl border border-[#DCE3DE] bg-stone-100 p-2 flex items-center justify-center">
            {previewImageModal && (
              <img
                src={previewImageModal}
                alt="Bukti Pembayaran Penuh"
                className="max-w-full max-h-[50vh] sm:max-h-[60vh] object-contain rounded-lg"
              />
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setPreviewImageModal(null)} className="w-full sm:w-auto">
              Tutup Pratinjau
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
