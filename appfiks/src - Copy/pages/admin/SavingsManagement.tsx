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
  IconEye,
  IconClock,
} from '../../components/ui/Icons'
import { COOPERATIVE_RULES } from '../../constants/rules'
import { hasPermission } from '../../services/rbac'
import { SavingsTransaction } from '../../types'

export const SavingsManagement: React.FC = () => {
  const { currentUser, members, savings, depositSimpananWajib, verifySavingsDeposit } = useApp()

  const [activeMainTab, setActiveMainTab] = useState<'verified' | 'pending'>('verified')
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id || '')
  const [depositMonths, setDepositMonths] = useState(1)
  const [filterType, setFilterType] = useState<'ALL' | 'POKOK' | 'WAJIB' | 'SUKARELA'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [previewProofModal, setPreviewProofModal] = useState<string | null>(null)

  // Modal Penolakan Setoran
  const [rejectModalItem, setRejectModalItem] = useState<SavingsTransaction | null>(null)
  const [rejectionReason, setRejectionReason] = useState('Bukti transfer tidak valid atau dana belum masuk rekening.')

  const canMutate = hasPermission(currentUser.role, 'savings.create') || currentUser.role === 'ketua'
  const activeMembers = members.filter((m) => m.status === 'ACTIVE')

  const pendingDeposits = savings.filter((s) => s.status === 'PENDING_VERIFIKASI')
  const confirmedSavings = savings.filter((s) => s.status !== 'PENDING_VERIFIKASI' && s.status !== 'DITOLAK')

  const totalPokok = confirmedSavings
    .filter((s) => s.type === 'POKOK')
    .reduce((sum, s) => sum + s.amount, 0)
  const totalWajib = confirmedSavings
    .filter((s) => s.type === 'WAJIB')
    .reduce((sum, s) => sum + s.amount, 0)
  const totalSukarela = confirmedSavings
    .filter((s) => s.type === 'SUKARELA')
    .reduce((sum, s) => sum + s.amount, 0)

  const filteredConfirmedSavings = confirmedSavings.filter((s) => {
    if (filterType === 'POKOK' && s.type !== 'POKOK') return false
    if (filterType === 'WAJIB' && s.type !== 'WAJIB') return false
    if (filterType === 'SUKARELA' && s.type !== 'SUKARELA') return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        s.memberName.toLowerCase().includes(q) ||
        s.referenceNumber.toLowerCase().includes(q) ||
        (s.notes?.toLowerCase().includes(q) ?? false) ||
        s.recordedBy.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleDeposit = () => {
    if (!selectedMemberId) return
    depositSimpananWajib(selectedMemberId, depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS)
    setIsDepositModalOpen(false)
  }

  const handleApproveDeposit = async (s: SavingsTransaction) => {
    if (!confirm(`Konfirmasi penerimaan setoran Simpanan ${s.type} Rp${s.amount.toLocaleString('id-ID')} dari ${s.memberName}? Dana akan dibukukan ke Buku Kas Koperasi.`)) {
      return
    }
    await verifySavingsDeposit(s.id, true)
  }

  const handleExecuteReject = async () => {
    if (!rejectModalItem) return
    await verifySavingsDeposit(rejectModalItem.id, false, rejectionReason)
    setRejectModalItem(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">Pengelolaan Simpanan Koperasi</h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Buku besar Simpanan Pokok (Rp1.000.000), Simpanan Wajib rutin (Rp50.000/bulan), dan verifikasi bukti transfer setoran anggota.
          </p>
        </div>

        {canMutate && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsDepositModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <IconPlus size={16} />
            Catat Setoran Manual Bendahara
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          label="Total Simpanan Terkumpul"
          value={`Rp${(totalPokok + totalWajib + totalSukarela).toLocaleString('id-ID')}`}
          subValue="Saldo tabungan anggota sah di neraca kas"
          variant="highlight"
          icon={<IconSavings size={22} />}
        />

        <StatCard
          label="Total Simpanan Pokok"
          value={`Rp${totalPokok.toLocaleString('id-ID')}`}
          subValue="Modal dasar kepemilikan anggota"
          icon={<IconShield size={22} />}
        />

        <StatCard
          label="Total Simpanan Wajib"
          value={`Rp${totalWajib.toLocaleString('id-ID')}`}
          subValue={`Akumulasi setoran rutin (@Rp${COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString('id-ID')})`}
          icon={<IconTrendingUp size={22} />}
        />
      </div>

      {/* Main Navigation Tabs: Mutasi Sah vs Antrean Verifikasi Bukti Transfer */}
      <div className="flex border-b border-[#DCE3DE] gap-4 text-sm font-semibold">
        <button
          onClick={() => setActiveMainTab('verified')}
          className={`pb-3 px-1 border-b-2 cursor-pointer transition-all flex items-center gap-2 ${
            activeMainTab === 'verified'
              ? 'border-[#075D20] text-[#075D20]'
              : 'border-transparent text-[#7A857F] hover:text-[#17211C]'
          }`}
        >
          <span>Mutasi Simpanan Sah</span>
          <span className="text-xs py-0.5 px-2 rounded-full bg-stone-100 text-[#526158]">
            {confirmedSavings.length}
          </span>
        </button>

        <button
          onClick={() => setActiveMainTab('pending')}
          className={`pb-3 px-1 border-b-2 cursor-pointer transition-all flex items-center gap-2 ${
            activeMainTab === 'pending'
              ? 'border-[#075D20] text-[#075D20]'
              : 'border-transparent text-[#7A857F] hover:text-[#17211C]'
          }`}
        >
          <span>Verifikasi Bukti Transfer Setoran</span>
          {pendingDeposits.length > 0 ? (
            <span className="text-xs py-0.5 px-2 rounded-full bg-amber-500 text-white font-bold animate-pulse">
              {pendingDeposits.length} Menunggu
            </span>
          ) : (
            <span className="text-xs py-0.5 px-2 rounded-full bg-stone-100 text-[#526158]">0</span>
          )}
        </button>
      </div>

      {/* TAB 1: MUTASI SIMPANAN RESMI TERVERIFIKASI */}
      {activeMainTab === 'verified' && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#17211C]">
              Catatan Mutasi Simpanan Sah ({filteredConfirmedSavings.length})
            </h2>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari anggota / bukti..."
                  className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none bg-[#F8FAF7]"
                />
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                  <IconSearch size={14} />
                </span>
              </div>

              <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
                {(['ALL', 'POKOK', 'WAJIB', 'SUKARELA'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                      filterType === t
                        ? 'bg-white text-[#17211C] font-semibold shadow-xs'
                        : 'text-[#526158] hover:text-[#17211C]'
                    }`}
                  >
                    {t === 'ALL' ? 'Semua' : t === 'POKOK' ? 'Pokok' : t === 'WAJIB' ? 'Wajib' : 'Sukarela'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredConfirmedSavings.length === 0 ? (
            <EmptyState
              icon={<IconSavings size={28} />}
              title="Tidak Ada Mutasi Simpanan"
              description={
                searchQuery
                  ? 'Tidak ditemukan catatan mutasi simpanan yang cocok dengan pencarian.'
                  : 'Belum ada data simpanan yang tercatat.'
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">No. Bukti Kuitansi</th>
                    <th className="py-2.5 font-medium">Nama Anggota</th>
                    <th className="py-2.5 font-medium">Jenis</th>
                    <th className="py-2.5 font-medium">Metode</th>
                    <th className="py-2.5 font-medium">Tanggal</th>
                    <th className="py-2.5 font-medium">Petugas</th>
                    <th className="py-2.5 font-medium">Bukti Transfer</th>
                    <th className="py-2.5 font-medium text-right">Nominal Masuk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredConfirmedSavings.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 font-mono text-xs text-[#075D20] font-semibold">
                        {s.referenceNumber}
                      </td>
                      <td className="py-3 font-semibold text-[#17211C]">{s.memberName}</td>
                      <td className="py-3">
                        <Badge variant={s.type === 'POKOK' ? 'info' : s.type === 'WAJIB' ? 'success' : 'neutral'} size="sm">
                          {s.type === 'POKOK' ? 'Pokok' : s.type === 'WAJIB' ? 'Wajib' : 'Sukarela'}
                        </Badge>
                      </td>
                      <td className="py-3 text-xs text-[#526158]">
                        {s.paymentMethod ? s.paymentMethod.replace('_', ' ') : (s.source || 'KAS TUNAI')}
                      </td>
                      <td className="py-3 text-xs text-[#526158]">{s.transactionDate}</td>
                      <td className="py-3 text-xs text-[#526158]">{s.recordedBy}</td>
                      <td className="py-3 text-xs">
                        {s.proofImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProofModal(s.proofImageUrl!)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md hover:bg-emerald-100 cursor-pointer"
                          >
                            <IconEye size={12} />
                            Lihat Struk
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#7A857F]">-</span>
                        )}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-[#075D20] tabular-nums">
                        +Rp{s.amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANTREAN VERIFIKASI BUKTI TRANSFER ANGGOTA */}
      {activeMainTab === 'pending' && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#17211C]">
                Antrean Bukti Transfer Setoran Anggota ({pendingDeposits.length})
              </h2>
              <p className="text-xs text-[#526158]">
                Periksa kesesuaian struk transfer yang dikirim anggota sebelum menyetujui mutasi kas masuk.
              </p>
            </div>
          </div>

          {pendingDeposits.length === 0 ? (
            <EmptyState
              icon={<IconCheck size={28} className="text-emerald-700" />}
              title="Semua Setoran Telah Diverifikasi"
              description="Tidak ada antrean bukti transfer simpanan yang perlu diproses saat ini."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">Tanggal</th>
                    <th className="py-2.5 font-medium">No. Pengajuan</th>
                    <th className="py-2.5 font-medium">Nama Anggota</th>
                    <th className="py-2.5 font-medium">Jenis Simpanan</th>
                    <th className="py-2.5 font-medium">Nominal</th>
                    <th className="py-2.5 font-medium">Metode</th>
                    <th className="py-2.5 font-medium">Bukti Struk</th>
                    <th className="py-2.5 font-medium text-right">Tindakan Bendahara</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3EF]">
                  {pendingDeposits.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                        {s.transactionDate}
                      </td>
                      <td className="py-3 font-mono text-xs text-[#17211C] font-semibold">
                        {s.referenceNumber}
                      </td>
                      <td className="py-3 font-semibold text-[#17211C]">
                        {s.memberName}
                        {s.notes && <span className="block text-[11px] font-normal text-[#526158]">{s.notes}</span>}
                      </td>
                      <td className="py-3">
                        <Badge variant={s.type === 'POKOK' ? 'info' : s.type === 'WAJIB' ? 'success' : 'neutral'} size="sm">
                          {s.type === 'POKOK' ? 'Simpanan Pokok' : s.type === 'WAJIB' ? 'Simpanan Wajib' : 'Sukarela'}
                        </Badge>
                      </td>
                      <td className="py-3 font-mono font-bold text-sm text-[#075D20] tabular-nums whitespace-nowrap">
                        Rp{s.amount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 text-xs text-[#526158]">
                        {s.paymentMethod ? s.paymentMethod.replace('_', ' ') : 'TRANSFER BANK'}
                      </td>
                      <td className="py-3 text-xs">
                        {s.proofImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewProofModal(s.proofImageUrl!)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg hover:bg-emerald-100 cursor-pointer shadow-2xs"
                          >
                            <IconEye size={14} />
                            Periksa Bukti
                          </button>
                        ) : (
                          <span className="text-xs text-amber-700 font-medium">Tanpa Bukti (Tunai)</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleApproveDeposit(s)}
                            className="bg-emerald-700 hover:bg-emerald-800 text-xs py-1 px-3"
                          >
                            <IconCheck size={14} />
                            Terima & Bukukan
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRejectModalItem(s)}
                            className="border-red-300 text-red-700 hover:bg-red-50 text-xs py-1 px-2.5"
                          >
                            Tolak
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Catat Simpanan Manual oleh Bendahara */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Catat Setoran Simpanan Wajib (Manual)"
        subtitle="Hanya dilakukan oleh Bendahara saat menerima uang langsung"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Pilih Anggota:
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none bg-white"
            >
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNumber} - {m.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Jumlah Bulan Setoran:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDepositMonths(m)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                    depositMonths === m
                      ? 'border-[#075D20] bg-emerald-50 text-[#075D20] font-bold shadow-xs'
                      : 'border-[#DCE3DE] text-[#526158] hover:bg-stone-50'
                  }`}
                >
                  {m} Bulan
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#526158]">
              <span>Tarif per bulan:</span>
              <span className="font-mono tabular-nums">Rp{COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-[#526158]">
              <span>Periode:</span>
              <span>{depositMonths} Bulan</span>
            </div>
            <div className="border-t border-[#DCE3DE] pt-2 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Diterima:</span>
              <span className="text-[#075D20] font-mono tabular-nums">
                Rp{(depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsDepositModalOpen(false)}
            >
              Batal
            </Button>
            <Button variant="primary" size="sm" onClick={handleDeposit}>
              Simpan & Bukukan Kas
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Tolak Setoran */}
      <Modal
        isOpen={!!rejectModalItem}
        onClose={() => setRejectModalItem(null)}
        title="Tolak Pengajuan Setoran Simpanan"
        subtitle={`Setoran ${rejectModalItem?.referenceNumber} milik ${rejectModalItem?.memberName}`}
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Alasan Penolakan: *
            </label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-red-300 focus:border-red-500 focus:outline-none"
              placeholder="Jelaskan alasan bukti transfer ditolak..."
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRejectModalItem(null)}>
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExecuteReject}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Konfirmasi Penolakan
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Preview Bukti Transfer Full Size */}
      <Modal
        isOpen={!!previewProofModal}
        onClose={() => setPreviewProofModal(null)}
        title="Bukti Struk Transfer Pembayaran"
        subtitle="Dokumen sah yang diunggah anggota untuk diverifikasi"
      >
        <div className="space-y-4">
          <div className="max-h-[70vh] overflow-auto rounded-xl border border-[#DCE3DE] bg-stone-100 p-2 flex items-center justify-center">
            {previewProofModal && (
              <img
                src={previewProofModal}
                alt="Bukti Struk Penuh"
                className="max-w-full max-h-[60vh] object-contain rounded-lg"
              />
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setPreviewProofModal(null)}>
              Tutup Pratinjau
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
