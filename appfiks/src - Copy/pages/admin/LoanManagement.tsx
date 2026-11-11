import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  IconLoans,
  IconSearch,
  IconShield,
  IconCheck,
  IconDollar,
} from '../../components/ui/Icons'
import { Loan } from '../../types'

export const LoanManagement: React.FC = () => {
  const {
    currentUser,
    loans,
    verifyLoanByBendahara,
    approveLoanByKetua,
    disburseLoanWithSource,
    extendLoan,
    getCooperativeFinancialOverview,
  } = useApp()

  const financialOverview = getCooperativeFinancialOverview()

  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'completed'>('active')
  const [searchQuery, setSearchQuery] = useState('')

  // Modal Verifikasi Bendahara
  const [verifyModalLoan, setVerifyModalLoan] = useState<Loan | null>(null)
  const [bendaharaNotes, setBendaharaNotes] = useState('Likuiditas kas mencukupi dan kelayakan data anggota telah diperiksa.')

  // Modal Approval Ketua
  const [approveModalLoan, setApproveModalLoan] = useState<Loan | null>(null)
  const [ketuaNotes, setKetuaNotes] = useState('Disetujui untuk dicairkan oleh Bendahara sesuai ketentuan.')

  // Modal Pencairan Kas/Bank Bendahara
  const [disburseModalLoan, setDisburseModalLoan] = useState<Loan | null>(null)
  const [fundSource, setFundSource] = useState<'KAS_TUNAI' | 'BANK'>('KAS_TUNAI')

  const isBendahara = currentUser.role === 'bendahara' || currentUser.role === 'ketua'
  const isKetua = currentUser.role === 'ketua'
  const canExtend = isBendahara || isKetua

  const pendingLoans = loans.filter(
    (l) =>
      l.status === 'SUBMITTED' ||
      l.status === 'UNDER_REVIEW' ||
      l.status === 'VERIFIED_BENDAHARA' ||
      l.status === 'APPROVED_KETUA' ||
      l.status === 'APPROVED'
  )
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE' || l.status === 'EXTENDED')
  const completedLoans = loans.filter((l) => l.status === 'PAID_OFF' || l.status === 'REJECTED')

  const baseList =
    activeTab === 'pending'
      ? pendingLoans
      : activeTab === 'active'
      ? activeLoans
      : completedLoans

  const currentDisplayList = baseList.filter((l) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      l.loanNumber.toLowerCase().includes(q) ||
      l.memberName.toLowerCase().includes(q) ||
      l.purpose.toLowerCase().includes(q)
    )
  })

  const handleExecuteVerify = () => {
    if (!verifyModalLoan) return
    verifyLoanByBendahara(verifyModalLoan.id, bendaharaNotes)
    setVerifyModalLoan(null)
  }

  const handleExecuteApprove = () => {
    if (!approveModalLoan) return
    approveLoanByKetua(approveModalLoan.id, ketuaNotes)
    setApproveModalLoan(null)
  }

  const handleExecuteDisburse = () => {
    if (!disburseModalLoan) return
    disburseLoanWithSource(disburseModalLoan.id, fundSource)
    setDisburseModalLoan(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">Manajemen Pinjaman Koperasi</h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Alur persetujuan ganda (Bendahara ➔ Ketua ➔ Pencairan Kas/Bank) dan monitoring angsuran tanpa bunga denda.
          </p>
        </div>

        {/* Tab Filter */}
        <div className="flex items-center gap-1.5 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === 'active'
                ? 'bg-white text-[#17211C] font-semibold shadow-xs'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            Pinjaman Aktif ({activeLoans.length})
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors relative ${
              activeTab === 'pending'
                ? 'bg-white text-[#17211C] font-semibold shadow-xs'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            Antrean Pengajuan ({pendingLoans.length})
            {pendingLoans.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[10px]">
                {pendingLoans.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === 'completed'
                ? 'bg-white text-[#17211C] font-semibold shadow-xs'
                : 'text-[#526158] hover:text-[#17211C]'
            }`}
          >
            Lunas ({completedLoans.length})
          </button>
        </div>
      </div>

      {/* Box Alur Dual Approval Mitra */}
      <div className="p-4 rounded-xl bg-[#E8F5ED] border border-[#BDE3C8] text-emerald-950 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-2.5">
          <IconShield size={20} className="text-[#075D20] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <strong>Alur Persetujuan Ganda (Dual-Approval SOP):</strong>
            <div className="text-[#526158]">
              1. Anggota Ajukan ➔ 2. <strong>Bendahara</strong> Verifikasi Likuiditas Kas ➔ 3. <strong>Ketua</strong> Persetujuan Final ➔ 4. <strong>Bendahara</strong> Eksekusi Pencairan (Kas Tunai/Bank).
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <span className="text-[11px] text-[#7A857F]">Saldo Kas Siap Pakai:</span>
          <div className="font-bold text-sm text-[#075D20] tabular-nums">
            Rp{financialOverview.saldoKas.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#17211C]">
            Daftar Pinjaman ({currentDisplayList.length})
          </h2>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari peminjam / nomor..."
              className="w-full sm:w-60 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none bg-[#F8FAF7]"
            />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
              <IconSearch size={14} />
            </span>
          </div>
        </div>

        {currentDisplayList.length === 0 ? (
          <EmptyState
            icon={<IconLoans size={28} />}
            title="Tidak Ada Data Pinjaman"
            description={
              searchQuery
                ? 'Tidak ditemukan pinjaman yang cocok dengan pencarian.'
                : 'Tidak ada pinjaman pada kategori ini.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">No. Pinjaman</th>
                  <th className="py-2.5 font-medium">Nama Anggota</th>
                  <th className="py-2.5 font-medium">Pokok Pinjaman</th>
                  <th className="py-2.5 font-medium">Tenor / Angsuran</th>
                  <th className="py-2.5 font-medium">Sisa Pokok</th>
                  <th className="py-2.5 font-medium">Status & Persetujuan</th>
                  <th className="py-2.5 font-medium text-right">Aksi Pengurus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3EF]">
                {currentDisplayList.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#F8FAF7] transition-colors">
                    <td className="py-3 font-mono text-xs text-[#075D20] font-semibold">
                      {loan.loanNumber}
                    </td>
                    <td className="py-3">
                      <div className="font-semibold text-[#17211C]">{loan.memberName}</div>
                      <div className="text-xs text-[#7A857F] truncate max-w-xs">{loan.purpose}</div>
                    </td>
                    <td className="py-3 font-semibold text-[#17211C] tabular-nums">
                      Rp{loan.principalAmount.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 text-xs text-[#526158]">
                      <div>{loan.tenorMonths} Bulan ({loan.periods?.length || 1} Periode)</div>
                      <div className="text-[11px] text-[#7A857F]">
                        @Rp{(loan.monthlyInstallment || 0).toLocaleString('id-ID')}/bln
                      </div>
                    </td>
                    <td className="py-3 font-bold text-[#17211C] tabular-nums">
                      Rp{loan.remainingBalance.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3">
                      {loan.status === 'SUBMITTED' || loan.status === 'UNDER_REVIEW' ? (
                        <div>
                          <Badge variant="warning" size="sm">
                            1. Menunggu Bendahara
                          </Badge>
                          <div className="text-[10px] text-amber-700 mt-0.5">Verifikasi Kas Masuk</div>
                        </div>
                      ) : loan.status === 'VERIFIED_BENDAHARA' ? (
                        <div>
                          <Badge variant="info" size="sm">
                            2. Menunggu Ketua
                          </Badge>
                          <div className="text-[10px] text-blue-700 mt-0.5">Kas Lolos, Approval Ketua</div>
                        </div>
                      ) : loan.status === 'APPROVED_KETUA' || loan.status === 'APPROVED' ? (
                        <div>
                          <Badge variant="emerald" size="sm">
                            3. Siap Dicairkan
                          </Badge>
                          <div className="text-[10px] text-emerald-700 mt-0.5">Ketua Setuju ➔ Cairkan</div>
                        </div>
                      ) : loan.status === 'ACTIVE' ? (
                        <Badge variant="success" size="sm">
                          Pinjaman Berjalan
                        </Badge>
                      ) : loan.status === 'EXTENDED' ? (
                        <Badge variant="warning" size="sm">
                          Periode Diperpanjang
                        </Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">
                          Lunas Selesai
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 1. Step Bendahara: Verifikasi Kas */}
                        {(loan.status === 'SUBMITTED' || loan.status === 'UNDER_REVIEW') && (
                          isBendahara ? (
                            <Button
                              variant="subtle-amber"
                              size="sm"
                              onClick={() => {
                                setVerifyModalLoan(loan)
                                setBendaharaNotes('Likuiditas kas mencukupi dan kelayakan data anggota telah diperiksa.')
                              }}
                              icon={<IconCheck size={14} />}
                            >
                              Verifikasi Kas (Bendahara)
                            </Button>
                          ) : (
                            <span className="text-[11px] text-[#7A857F]">Antrean Bendahara</span>
                          )
                        )}

                        {/* 2. Step Ketua: Persetujuan Final */}
                        {loan.status === 'VERIFIED_BENDAHARA' && (
                          isKetua ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setApproveModalLoan(loan)
                                setKetuaNotes('Disetujui untuk dicairkan oleh Bendahara sesuai ketentuan.')
                              }}
                              icon={<IconCheck size={14} />}
                            >
                              Setujui Final (Ketua)
                            </Button>
                          ) : (
                            <span className="text-[11px] text-[#7A857F]">Menunggu Ketua</span>
                          )
                        )}

                        {/* 3. Step Bendahara: Pencairan Kas/Bank */}
                        {(loan.status === 'APPROVED_KETUA' || loan.status === 'APPROVED') && (
                          isBendahara ? (
                            <Button
                              variant="emerald"
                              size="sm"
                              onClick={() => {
                                setDisburseModalLoan(loan)
                                setFundSource('KAS_TUNAI')
                              }}
                              icon={<IconDollar size={14} />}
                            >
                              Cairkan Dana (Bendahara)
                            </Button>
                          ) : (
                            <span className="text-[11px] text-[#7A857F]">Menunggu Pencairan</span>
                          )
                        )}

                        {/* Perpanjangan Periode (Nihil Denda) */}
                        {(loan.status === 'ACTIVE' || loan.status === 'EXTENDED') && canExtend && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => extendLoan(loan.id)}
                            title="Perpanjang 3 bulan ke depan & catat biaya admin Rp30.000 (tanpa denda)"
                          >
                            Perpanjang (+3 Bln)
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedLoan(loan)
                            setIsDetailOpen(true)
                          }}
                        >
                          Detail ↗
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

      {/* Modal 1: Verifikasi Kelayakan Kas oleh Bendahara */}
      <Modal
        isOpen={!!verifyModalLoan}
        onClose={() => setVerifyModalLoan(null)}
        title="Verifikasi Likuiditas Kas Pinjaman"
        subtitle={verifyModalLoan ? `Pengajuan oleh ${verifyModalLoan.memberName} (${verifyModalLoan.loanNumber})` : ''}
      >
        {verifyModalLoan && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Nominal Pengajuan Pokok:</span>
                <span className="font-bold text-sm text-[#075D20]">
                  Rp{verifyModalLoan.principalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Keperluan Pinjaman:</span>
                <span className="font-semibold text-[#17211C]">{verifyModalLoan.purpose}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Tenor:</span>
                <span>{verifyModalLoan.tenorMonths} Bulan (Angsuran: Rp{verifyModalLoan.monthlyInstallment.toLocaleString('id-ID')}/bln)</span>
              </div>
              <div className="flex justify-between border-t border-[#E8ECE9] pt-2">
                <span className="text-[#7A857F]">Saldo Kas Koperasi Saat Ini:</span>
                <span className="font-bold text-[#17211C]">
                  Rp{financialOverview.saldoKas.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#17211C] mb-1">Catatan Analisa Bendahara: *</label>
              <textarea
                value={bendaharaNotes}
                onChange={(e) => setBendaharaNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none"
                placeholder="Catatan ketersediaan dana dan kelayakan peminjam"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
              <Button variant="secondary" size="sm" onClick={() => setVerifyModalLoan(null)}>
                Batal
              </Button>
              <Button variant="primary" size="sm" onClick={handleExecuteVerify}>
                ✓ Konfirmasi Kas Lolos & Teruskan ke Ketua
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 2: Persetujuan Final Pinjaman oleh Ketua */}
      <Modal
        isOpen={!!approveModalLoan}
        onClose={() => setApproveModalLoan(null)}
        title="Persetujuan Final Pinjaman (Ketua Koperasi)"
        subtitle={approveModalLoan ? `Pengajuan ${approveModalLoan.loanNumber} - ${approveModalLoan.memberName}` : ''}
      >
        {approveModalLoan && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
              <div className="font-bold text-blue-900">Rekam Hasil Verifikasi Bendahara:</div>
              <div>Diverifikasi Oleh: <strong>{approveModalLoan.bendaharaVerifiedBy || 'Hj. Nurul Hidayati, S.E.'}</strong></div>
              <div>Catatan Bendahara: <em>"{approveModalLoan.bendaharaNotes || 'Likuiditas kas mencukupi'}"</em></div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Peminjam:</span>
                <span className="font-semibold text-[#17211C]">{approveModalLoan.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Plafon Pokok:</span>
                <span className="font-bold text-sm text-[#075D20]">
                  Rp{approveModalLoan.principalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Tenor & Cicilan:</span>
                <span>{approveModalLoan.tenorMonths} Bulan (@Rp{approveModalLoan.monthlyInstallment.toLocaleString('id-ID')})</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#17211C] mb-1">Catatan / Arahan Ketua:</label>
              <textarea
                value={ketuaNotes}
                onChange={(e) => setKetuaNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
              <Button variant="secondary" size="sm" onClick={() => setApproveModalLoan(null)}>
                Batal
              </Button>
              <Button variant="primary" size="sm" onClick={handleExecuteApprove}>
                ✓ Setujui Pinjaman (Sah untuk Dicairkan)
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 3: Pencairan Dana Pinjaman oleh Bendahara */}
      <Modal
        isOpen={!!disburseModalLoan}
        onClose={() => setDisburseModalLoan(null)}
        title="Pencairan Dana Pinjaman Anggota"
        subtitle={disburseModalLoan ? `Nomor: ${disburseModalLoan.loanNumber} (${disburseModalLoan.memberName})` : ''}
      >
        {disburseModalLoan && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-[#7A857F]">Nominal yang Dicairkan:</span>
                <span className="font-bold text-base text-[#075D20]">
                  Rp{disburseModalLoan.principalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-2">
                <span className="text-[#7A857F]">Biaya Admin Periode 1 (Didebit):</span>
                <span className="font-semibold text-[#17211C]">Rp30.000</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#17211C] mb-1.5">Pilih Sumber Rekening / Kas Pencairan: *</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFundSource('KAS_TUNAI')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    fundSource === 'KAS_TUNAI'
                      ? 'border-[#075D20] bg-[#F0F7F4] text-[#075D20] font-semibold ring-1 ring-[#075D20]'
                      : 'border-[#DCE3DE] bg-white text-[#526158]'
                  }`}
                >
                  <div>💵 Kas Tunai Kantor</div>
                  <div className="text-[10px] text-[#7A857F]">Diserahkan tunai di kantor</div>
                </button>
                <button
                  type="button"
                  onClick={() => setFundSource('BANK')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    fundSource === 'BANK'
                      ? 'border-[#075D20] bg-[#F0F7F4] text-[#075D20] font-semibold ring-1 ring-[#075D20]'
                      : 'border-[#DCE3DE] bg-white text-[#526158]'
                  }`}
                >
                  <div>🏦 Rekening Bank Koperasi</div>
                  <div className="text-[10px] text-[#7A857F]">Transfer langsung ke bank anggota</div>
                </button>
              </div>
            </div>

            <div className="text-[11px] text-[#7A857F] bg-[#F8FAF7] p-3 rounded-xl">
              ℹ️ Pencairan dana akan otomatis memotong saldo kas/bank koperasi sebesar Rp{disburseModalLoan.principalAmount.toLocaleString('id-ID')} dan membukukan pendapatan admin fee Rp30.000.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
              <Button variant="secondary" size="sm" onClick={() => setDisburseModalLoan(null)}>
                Batal
              </Button>
              <Button variant="primary" size="sm" onClick={handleExecuteDisburse}>
                Eksekusi Pencairan Dana
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Detail & Timeline Pinjaman */}
      <Modal
        isOpen={isDetailOpen && !!selectedLoan}
        onClose={() => setIsDetailOpen(false)}
        title={`Detail Pinjaman: ${selectedLoan?.loanNumber}`}
        subtitle={`Peminjam: ${selectedLoan?.memberName} (${selectedLoan?.memberNumber})`}
        maxWidth="lg"
      >
        {selectedLoan && (
          <div className="space-y-5 text-xs">
            {/* KPI Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">
              <div>
                <span className="text-[#7A857F] block">Pokok Pinjaman:</span>
                <span className="font-bold text-sm text-[#17211C] tabular-nums">
                  Rp{selectedLoan.principalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-[#7A857F] block">Sisa Saldo Pokok:</span>
                <span className="font-bold text-sm text-[#075D20] tabular-nums">
                  Rp{selectedLoan.remainingBalance.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-[#7A857F] block">Angsuran per Bulan:</span>
                <span className="font-semibold text-sm text-[#17211C] tabular-nums">
                  Rp{selectedLoan.monthlyInstallment.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-[#7A857F] block">Total Biaya Admin:</span>
                <span className="font-semibold text-sm text-[#17211C] tabular-nums">
                  Rp{(selectedLoan.totalAdminFees || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Tracking Status Persetujuan Ganda */}
            <div className="p-4 rounded-xl bg-gray-50 border border-[#DCE3DE] space-y-2">
              <h3 className="font-bold text-sm text-[#17211C] flex items-center gap-1.5">
                <IconShield size={16} className="text-[#075D20]" />
                Rekam Jejak Persetujuan Ganda (Audit Trail):
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-2.5 rounded-lg bg-white border border-[#E8ECE9]">
                  <span className="text-[#7A857F] block">1. Pengajuan Anggota:</span>
                  <div className="font-semibold">{selectedLoan.applicationDate || '-'}</div>
                  <div className="text-[11px] text-[#526158]">{selectedLoan.memberName}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E8ECE9]">
                  <span className="text-[#7A857F] block">2. Verifikasi Bendahara:</span>
                  <div className="font-semibold">{selectedLoan.bendaharaVerifiedAt || '-'}</div>
                  <div className="text-[11px] text-[#526158]">{selectedLoan.bendaharaVerifiedBy || '-'}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E8ECE9]">
                  <span className="text-[#7A857F] block">3. Persetujuan Ketua:</span>
                  <div className="font-semibold">{selectedLoan.ketuaApprovedAt || selectedLoan.approvedAt || '-'}</div>
                  <div className="text-[11px] text-[#526158]">{selectedLoan.ketuaApprovedBy || selectedLoan.approvedBy || '-'}</div>
                </div>
              </div>
            </div>

            {/* Timeline Periode 3 Bulanan */}
            <div>
              <h3 className="font-bold text-sm text-[#17211C] mb-2 flex items-center gap-1.5">
                <IconShield size={16} className="text-[#075D20]" />
                Timeline Riwayat Periode Pinjaman (Siklus 3 Bulan):
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(selectedLoan.periods || []).map((p) => (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border ${
                      p.status === 'ACTIVE'
                        ? 'border-[#075D20] bg-emerald-50/50'
                        : p.status === 'EXTENDED'
                        ? 'border-amber-300 bg-amber-50/50'
                        : 'border-[#DCE3DE] bg-[#F8FAF7]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span>Periode {p.periodNumber}</span>
                      <Badge size="sm" variant={p.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {p.status}
                      </Badge>
                    </div>
                    <div className="text-[#526158]">
                      {p.startDate} s/d {p.endDate}
                    </div>
                    <div className="text-[#075D20] font-semibold mt-1 tabular-nums">
                      Biaya Admin: Rp{(p.adminFee || 0).toLocaleString('id-ID')} (Lunas)
                    </div>
                    <div className="text-[10px] text-[#7A857F] mt-1">{p.notes}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Jadwal Angsuran */}
            <div>
              <h3 className="font-bold text-sm text-[#17211C] mb-2">
                Tabel Cicilan Angsuran:
              </h3>
              <div className="overflow-x-auto max-h-48 overflow-y-auto border border-[#DCE3DE] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Bulan</th>
                      <th className="py-2 px-3">Jatuh Tempo</th>
                      <th className="py-2 px-3">Nominal</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F3EF]">
                    {(selectedLoan.installments || []).map((ins) => (
                      <tr key={ins.id}>
                        <td className="py-2 px-3 font-semibold">Bulan ke-{ins.monthNumber}</td>
                        <td className="py-2 px-3 text-[#526158]">{ins.dueDate}</td>
                        <td className="py-2 px-3 font-bold tabular-nums">
                          Rp{ins.amount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2 px-3">
                          <Badge variant={ins.status === 'PAID' ? 'success' : 'neutral'} size="sm">
                            {ins.status === 'PAID' ? 'Lunas' : 'Belum Dibayar'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setIsDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
