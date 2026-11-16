import React, { useState, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { submitSavingsDeposit, fetchSimpanan, fetchJenisSimpanan, fetchSimpananAccounts } from '@/store/slices/simpananSlice'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  IconSavings,
  IconShield,
  IconTrendingUp,
  IconPlus,
  IconSearch,
  IconCheck,
  IconClock,
  IconEye,
} from '@/components/ui/Icons'
import { COOPERATIVE_RULES } from '@/config/constants/rules'
import { MemberDepositModal } from '@/components/savings/MemberDepositModal'
import { MemberWithdrawModal } from '@/components/savings/MemberWithdrawModal'
import { useLoading } from '@/context/LoadingContext'
import { MemberSavingsSkeleton } from '@/components/ui/Skeleton'

export const MemberSavingsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { withActionLoading } = useLoading()
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser)
  const savingsLoading = useAppSelector((state) => state.simpanan.loadingAll)
  const members = useAppSelector((state) => state.anggota.allItems)
  const savings = useAppSelector((state) => state.simpanan.allItems)
  const jenisSimpananList = useAppSelector((state) => state.simpanan.jenisSimpananItems)
  const savingsAccounts = useAppSelector((state) => state.simpanan.accounts)

  const jenisWajib = jenisSimpananList.find((j) => (j.kode || '').toUpperCase() === 'WAJIB')
  const monthlySavingsAmount = Number(jenisWajib?.nominal_standar) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000

  const jenisPokok = jenisSimpananList.find((j) => (j.kode || '').toUpperCase() === 'POKOK')
  const targetPokok = Number(jenisPokok?.nominal_standar) || 1_000_000

  // Fetch data simpanan terbaru dari server
  useEffect(() => {
    void dispatch(fetchSimpanan())
    void dispatch(fetchJenisSimpanan())
    void dispatch(fetchSimpananAccounts())
  }, [dispatch])

  const memberProfile = members.find(
    (m) =>
      (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
      (currentUser.memberId && (String(m.id) === String(currentUser.memberId) || String(m.id_anggota) === String(currentUser.memberId))) ||
      (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
  ) || (currentUser.anggota as any)

  const realAnggotaId = currentUser.anggota?.id_anggota || memberProfile?.id_anggota || memberProfile?.id || currentUser.memberId
  const memberId = realAnggotaId ? String(realAnggotaId) : ''

  const memberName =
    memberProfile?.fullName ||
    memberProfile?.nama_lengkap ||
    currentUser.anggota?.nama_lengkap ||
    currentUser.name ||
    'Anggota'

  // Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false)
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  // Filter & Search State
  const [filterType, setFilterType] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [previewImageModal, setPreviewImageModal] = useState<string | null>(null)

  const memberSavingsHistory = savings.filter((s) => {
    const sMemberId = String(s.memberId ?? s.id_anggota ?? '')
    if (memberId && sMemberId) {
      return sMemberId === memberId
    }
    // Jika ID belum terpetakan, karena backend sudah otomatis mengunci data transaksi anggota yang login,
    // tampilkan transaksi tersebut secara aman
    return true
  })

  // Rekening simpanan anggota terisolasi
  const mySavingsAccounts = savingsAccounts.filter((acc) => {
    const accMemberId = String(acc.memberId ?? (acc as any).id_anggota ?? '')
    if (memberId && accMemberId) {
      return accMemberId === memberId
    }
    return true
  })

  const getRowTypeCode = (s: any): string => {
    const code = (
      s.simpanan?.jenis_simpanan?.kode ||
      s.simpanan?.jenisSimpanan?.kode ||
      s.type ||
      s.tipe ||
      s.jenis_simpanan ||
      ''
    ).toString().toUpperCase().trim()

    if (code) return code

    const idJenis = s.id_jenis_simpanan || s.simpanan?.id_jenis_simpanan
    if (idJenis) {
      const found = jenisSimpananList.find((j) => Number(j.id_jenis_simpanan) === Number(idJenis))
      if (found?.kode) return found.kode.toUpperCase()
    }

    return 'WAJIB'
  }

  const getRowTypeName = (s: any): string => {
    const code = getRowTypeCode(s)

    const found = jenisSimpananList.find(
      (j) =>
        (j.kode || '').toUpperCase() === code ||
        Number(j.id_jenis_simpanan) === Number(s.id_jenis_simpanan || s.simpanan?.id_jenis_simpanan)
    )
    if (found?.nama) return found.nama

    if (s.simpanan?.jenis_simpanan?.nama) return s.simpanan.jenis_simpanan.nama
    if (s.simpanan?.jenisSimpanan?.nama) return s.simpanan.jenisSimpanan.nama

    if (code === 'POKOK') return 'Simpanan Pokok'
    if (code === 'WAJIB') return 'Simpanan Wajib'
    if (code === 'SUKARELA') return 'Simpanan Sukarela'

    return code || 'Simpanan'
  }

  const getTypeBadgeVariant = (code: string): 'info' | 'success' | 'warning' | 'neutral' => {
    switch (code) {
      case 'POKOK':
        return 'info'
      case 'WAJIB':
        return 'success'
      case 'SUKARELA':
        return 'neutral'
      default:
        return 'warning'
    }
  }

  const summary = {
    pokok: memberSavingsHistory
      .filter((s) => getRowTypeCode(s) === 'POKOK' && s.status !== 'DITOLAK' && s.status !== 'ditolak')
      .reduce((sum, s) => {
        const amt = Number(s.amount || s.nominal || 0)
        return s.jenis_transaksi === 'tarik' ? sum - amt : sum + amt
      }, 0),
    wajib: memberSavingsHistory
      .filter((s) => getRowTypeCode(s) === 'WAJIB' && s.status !== 'DITOLAK' && s.status !== 'ditolak')
      .reduce((sum, s) => {
        const amt = Number(s.amount || s.nominal || 0)
        return s.jenis_transaksi === 'tarik' ? sum - amt : sum + amt
      }, 0),
    sukarela: memberSavingsHistory
      .filter((s) => getRowTypeCode(s) === 'SUKARELA' && s.status !== 'DITOLAK' && s.status !== 'ditolak')
      .reduce((sum, s) => {
        const amt = Number(s.amount || s.nominal || 0)
        return s.jenis_transaksi === 'tarik' ? sum - amt : sum + amt
      }, 0),
    total: memberSavingsHistory
      .filter((s) => s.status !== 'DITOLAK' && s.status !== 'ditolak')
      .reduce((sum, s) => {
        const amt = Number(s.amount || s.nominal || 0)
        return s.jenis_transaksi === 'tarik' ? sum - amt : sum + amt
      }, 0),
  }

  const pendingDeposits = memberSavingsHistory.filter(
    (s) => s.status === 'PENDING_VERIFIKASI' || s.status === 'menunggu'
  )

  const paidPokok = Math.max(
    Number(memberProfile?.total_simpanan_pokok || 0),
    Number(currentUser.anggota?.total_simpanan_pokok || 0),
    summary.pokok
  )
  const remainingPokok = Math.max(0, targetPokok - paidPokok)
  const isPokokLunas = paidPokok >= targetPokok && targetPokok > 0

  const filterOptions = [
    { key: 'ALL', label: 'Semua' },
    ...(jenisSimpananList.length > 0
      ? jenisSimpananList.map((j) => ({
        key: (j.kode || '').toUpperCase(),
        label: j.nama || j.kode,
      }))
      : [
        { key: 'POKOK', label: 'Pokok' },
        { key: 'WAJIB', label: 'Wajib' },
        { key: 'SUKARELA', label: 'Sukarela' },
      ]),
  ].filter((opt, idx, arr) => arr.findIndex((o) => o.key === opt.key) === idx)

  const filteredList = memberSavingsHistory.filter((s) => {
    const typeCode = getRowTypeCode(s)
    if (filterType !== 'ALL' && typeCode !== filterType.toUpperCase()) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const typeName = getRowTypeName(s).toLowerCase()
      return (
        (s.referenceNumber && s.referenceNumber.toLowerCase().includes(q)) ||
        (s.nomor_referensi && s.nomor_referensi.toLowerCase().includes(q)) ||
        (s.notes && s.notes.toLowerCase().includes(q)) ||
        (s.catatan && s.catatan.toLowerCase().includes(q)) ||
        (s.recordedBy && s.recordedBy.toLowerCase().includes(q)) ||
        typeName.includes(q) ||
        typeCode.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleDepositSubmit = async (data: {
    type: string
    amount: number
    paymentMethod: 'QRIS' | 'TUNAI'
    proofImage?: File | string
    notes?: string
    id_jenis_simpanan?: number | string
    id_simpanan?: number | string
  }) => {
    await withActionLoading(
      async () => {
        const actionResult = await dispatch(
          submitSavingsDeposit({
            memberId: String(memberId),
            memberName,
            type: data.type,
            amount: data.amount,
            paymentMethod: data.paymentMethod,
            id_jenis_simpanan: data.id_jenis_simpanan,
            id_simpanan: data.id_simpanan,
            proofImage: data.proofImage,
            notes: data.notes,
          })
        ).unwrap()

        setStatusNotice(actionResult.message)
        void dispatch(fetchSimpanan())
        return actionResult
      },
      {
        title: "Mengajukan Setoran Simpanan",
        description: "Mengunggah bukti setoran dan mengirimkan transaksi ke antrean verifikasi Bendahara...",
        icon: "cash",
        successMessage: `Setoran ${data.type} sebesar Rp${data.amount.toLocaleString('id-ID')} berhasil diajukan!`,
      }
    )
  }

  const handleWithdrawSubmit = async (data: {
    type: string
    amount: number
    paymentMethod: 'TUNAI' | 'TRANSFER'
    notes?: string
    id_jenis_simpanan: number | string
    id_simpanan?: number | string
  }) => {
    await withActionLoading(
      async () => {
        const actionResult = await dispatch(
          submitSavingsDeposit({
            memberId: String(memberId),
            memberName,
            type: data.type,
            amount: data.amount,
            paymentMethod: data.paymentMethod,
            id_jenis_simpanan: data.id_jenis_simpanan,
            id_simpanan: data.id_simpanan,
            notes: data.notes,
            jenis_transaksi: 'tarik',
          })
        ).unwrap()

        setStatusNotice(actionResult.message)
        void dispatch(fetchSimpanan())
        return actionResult
      },
      {
        title: "Mengajukan Penarikan Simpanan",
        description: "Mengirimkan pengajuan penarikan simpanan ke antrean verifikasi Bendahara...",
        icon: "cash",
        successMessage: `Pengajuan penarikan ${data.type} sebesar Rp${data.amount.toLocaleString('id-ID')} berhasil diajukan!`,
      }
    )
  }

  if (savingsLoading && (!savings || savings.length === 0)) {
    return <MemberSavingsSkeleton />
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

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsWithdrawModalOpen(true)}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto border-rose-300 text-rose-700 hover:bg-rose-50"
          >
            Ajukan Penarikan
          </Button>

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
            {pendingDeposits.map((p) => {
              const pTypeName = getRowTypeName(p)
              const isTarik = p.jenis_transaksi === 'tarik'
              const pAmount = Number(p.amount || p.nominal || 0)
              return (
                <div key={p.id || p.id_transaksi_simpanan} className="text-xs text-amber-900/90 mt-1">
                  • {p.referenceNumber || p.nomor_referensi || 'DEP'}: {isTarik ? 'Penarikan' : 'Setoran'} {pTypeName} senilai{' '}
                  <strong>Rp{pAmount.toLocaleString('id-ID')}</strong> via{' '}
                  {(p.paymentMethod || p.metode_pembayaran || 'QRIS').replace('_', ' ')} ({p.transactionDate || p.tanggal_pembayaran}). Bukti pembayaran Anda telah tersimpan dan sedang diverifikasi Bendahara.
                </div>
              )
            })}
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
          value={`Rp${paidPokok.toLocaleString('id-ID')}`}
          subValue={
            isPokokLunas
              ? 'Lunas'
              : `Sisa yang harus dibayarkan: Rp${remainingPokok.toLocaleString('id-ID')}`
          }
          trend={
            isPokokLunas
              ? { text: `Lunas penuh (Target Rp${targetPokok.toLocaleString('id-ID')} terpenuhi)`, isPositive: true }
              : { text: `Target kewajiban: Rp${targetPokok.toLocaleString('id-ID')}`, isPositive: false }
          }
          icon={<IconShield size={22} />}
        />

        <StatCard
          label="Simpanan Wajib Terkumpul"
          value={`Rp${summary.wajib.toLocaleString('id-ID')}`}
          subValue={`Setoran rutin Rp${monthlySavingsAmount.toLocaleString('id-ID')}/bulan`}
          icon={<IconTrendingUp size={22} />}
        />
      </div>

      {/* Daftar Riwayat Simpanan */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#DCE3DE] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#F0F3EF] pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17211C]">Buku Mutasi Simpanan Anda</h2>
            <p className="text-xs text-[#526158]">
              Catatan mutasi setor dan tarik simpanan pokok, wajib, dan sukarela anggota secara transparan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search */}
            <div className="relative">
              <IconSearch size={14} className="absolute left-3 top-2.5 text-[#7A857F]" />
              <input
                type="text"
                placeholder="Cari no. bukti / catatan / jenis..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none w-full sm:w-52"
              />
            </div>

            {/* Dynamic Filter Tabs */}
            <div className="inline-flex rounded-xl border border-[#DCE3DE] p-0.5 text-xs bg-[#F8FAF7] overflow-x-auto max-w-full">
              {filterOptions.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setFilterType(opt.key)}
                  className={`px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap transition-all ${filterType === opt.key ? 'bg-white font-semibold text-[#17211C] shadow-2xs' : 'text-[#7A857F]'
                    }`}
                >
                  {opt.label}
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
                    <th className="py-2.5 font-medium">Jenis Simpanan</th>
                    <th className="py-2.5 font-medium">Metode</th>
                    <th className="py-2.5 font-medium">Status Verifikasi</th>
                    <th className="py-2.5 font-medium">Catatan / Bukti</th>
                    <th className="py-2.5 font-medium text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredList.map((s) => {
                    const isPending = s.status === 'PENDING_VERIFIKASI' || s.status === 'menunggu'
                    const isRejected = s.status === 'DITOLAK' || s.status === 'ditolak'
                    const isTarik = s.jenis_transaksi === 'tarik'
                    const amount = Number(s.amount || s.nominal || 0)
                    const ref = s.referenceNumber || s.nomor_referensi || '-'
                    const date = s.transactionDate || s.tanggal_pembayaran || '-'
                    const method = (s.paymentMethod || s.metode_pembayaran || 'TUNAI').replace('_', ' ')
                    const typeCode = getRowTypeCode(s)
                    const typeName = getRowTypeName(s)
                    return (
                      <tr key={s.id || s.id_transaksi_simpanan} className="hover:bg-[#F8FAF7] transition-colors">
                        <td className="py-3 text-xs text-[#526158] whitespace-nowrap">
                          {date}
                        </td>
                        <td className="py-3 font-mono font-semibold text-xs text-[#17211C]">
                          {ref}
                        </td>
                        <td className="py-3">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge
                              variant={getTypeBadgeVariant(typeCode)}
                              size="sm"
                            >
                              {typeName}
                            </Badge>
                            {isTarik ? (
                              <span className="inline-flex items-center text-[10px] font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                                Penarikan
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                Setoran
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-xs text-[#526158]">
                          {method}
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
                              {s.notes || s.catatan || (typeCode === 'POKOK' ? 'Setoran awal anggota' : 'Setoran rutin')}
                            </span>
                            {(s.proofImageUrl || s.bukti_pembayaran) && (
                              <button
                                type="button"
                                onClick={() => setPreviewImageModal(s.proofImageUrl || s.bukti_pembayaran || null)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md hover:bg-emerald-100 cursor-pointer shrink-0"
                              >
                                <IconEye size={12} />
                                Bukti
                              </button>
                            )}
                          </div>
                        </td>
                        <td className={`py-3 font-mono font-bold text-sm text-right whitespace-nowrap ${isTarik ? 'text-rose-600' : 'text-[#075D20]'}`}>
                          {isTarik ? `-Rp${amount.toLocaleString('id-ID')}` : `+Rp${amount.toLocaleString('id-ID')}`}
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
                const isPending = s.status === 'PENDING_VERIFIKASI' || s.status === 'menunggu'
                const isRejected = s.status === 'DITOLAK' || s.status === 'ditolak'
                const isTarik = s.jenis_transaksi === 'tarik'
                const amount = Number(s.amount || s.nominal || 0)
                const ref = s.referenceNumber || s.nomor_referensi || '-'
                const date = s.transactionDate || s.tanggal_pembayaran || '-'
                const method = (s.paymentMethod || s.metode_pembayaran || 'TUNAI').replace('_', ' ')
                const typeCode = getRowTypeCode(s)
                const typeName = getRowTypeName(s)
                return (
                  <div
                    key={s.id || s.id_transaksi_simpanan}
                    className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-[#17211C]">
                        {ref}
                      </span>
                      <div className="flex items-center gap-1">
                        <Badge
                          variant={getTypeBadgeVariant(typeCode)}
                          size="sm"
                        >
                          {typeName}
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
                      <div className="flex items-center gap-2">
                        <span>{s.notes || s.catatan || (isTarik ? 'Penarikan Simpanan' : 'Setoran Simpanan')}</span>
                        {isTarik && (
                          <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 px-1 py-0.2 rounded">
                            Tarik
                          </span>
                        )}
                      </div>
                      {(s.proofImageUrl || s.bukti_pembayaran) && (
                        <button
                          type="button"
                          onClick={() => setPreviewImageModal(s.proofImageUrl || s.bukti_pembayaran || null)}
                          className="text-[11px] font-bold text-emerald-700 underline"
                        >
                          Lihat Struk
                        </button>
                      )}
                    </div>
                    <div className="pt-2 border-t border-[#DCE3DE]/60 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#7A857F]">
                        {date} • {method}
                      </span>
                      <span className={`font-mono font-bold text-sm ${isTarik ? 'text-rose-600' : 'text-[#075D20]'}`}>
                        {isTarik ? `-Rp${amount.toLocaleString('id-ID')}` : `+Rp${amount.toLocaleString('id-ID')}`}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Modal Terpisah Komponen Setor Simpanan Dinamis */}
      {isDepositModalOpen && (
        <MemberDepositModal
          isOpen={isDepositModalOpen}
          onClose={() => setIsDepositModalOpen(false)}
          memberId={String(memberId)}
          memberName={memberName}
          memberProfile={memberProfile}
          paidPokokAmount={paidPokok}
          savingsHistory={memberSavingsHistory}
          jenisSimpananList={jenisSimpananList}
          savingsAccounts={mySavingsAccounts.length > 0 ? mySavingsAccounts : savingsAccounts}
          onSubmitDeposit={handleDepositSubmit}
        />
      )}

      {/* Modal Terpisah Komponen Penarikan Simpanan Sukarela/THR */}
      {isWithdrawModalOpen && (
        <MemberWithdrawModal
          isOpen={isWithdrawModalOpen}
          onClose={() => setIsWithdrawModalOpen(false)}
          memberId={String(memberId)}
          memberName={memberName}
          savingsHistory={memberSavingsHistory}
          jenisSimpananList={jenisSimpananList}
          savingsAccounts={mySavingsAccounts.length > 0 ? mySavingsAccounts : savingsAccounts}
          onSubmitWithdraw={handleWithdrawSubmit}
        />
      )}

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

export default MemberSavingsPage
