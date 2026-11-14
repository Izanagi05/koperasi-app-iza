
import React, { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { COOPERATIVE_RULES } from '@/config/constants/rules'
import type { JenisSimpanan } from '@/services/api/simpananApi'
import type { SimpananAccount } from '@/types/cooperative-modules'

export interface MemberDepositModalProps {
  isOpen: boolean
  onClose: () => void
  memberId: string
  memberName: string
  memberProfile?: any
  jenisSimpananList: JenisSimpanan[]
  savingsAccounts: SimpananAccount[]
  onSubmitDeposit: (data: {
    type: 'WAJIB' | 'SUKARELA' | 'POKOK'
    amount: number
    paymentMethod: 'QRIS' | 'TUNAI'
    proofImage?: string
    notes?: string
    id_jenis_simpanan?: number | string
    id_simpanan?: number | string
  }) => Promise<void>
}

export const MemberDepositModal: React.FC<MemberDepositModalProps> = ({
  isOpen,
  onClose,
  memberProfile,
  jenisSimpananList,
  savingsAccounts,
  onSubmitDeposit,
}) => {
  const [depositType, setDepositType] = useState<'WAJIB' | 'SUKARELA' | 'POKOK'>('WAJIB')
  const [depositMonths, setDepositMonths] = useState(1)
  const [customAmount, setCustomAmount] = useState<number>(50_000)
  const [pokokAmount, setPokokAmount] = useState<number>(1_000_000)
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'TUNAI'>('QRIS')
  const [proofImage, setProofImage] = useState<string>('')
  const [depositNotes, setDepositNotes] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const jenisWajib = jenisSimpananList.find((j) => (j.kode || '').toUpperCase() === 'WAJIB')
  const jenisPokok = jenisSimpananList.find((j) => (j.kode || '').toUpperCase() === 'POKOK')
  const jenisSukarela = jenisSimpananList.find((j) => (j.kode || '').toUpperCase() === 'SUKARELA')

  const monthlySavingsAmount = Number(jenisWajib?.nominal_standar) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000
  const pokokFullAmount = Number(jenisPokok?.nominal_standar) || COOPERATIVE_RULES.BASIC_SAVINGS || 1_000_000

  useEffect(() => {
    if (isOpen) {
      setPokokAmount(
        memberProfile?.simpananPokokStatus === 'PARTIAL_500K'
          ? Math.round(pokokFullAmount / 2)
          : pokokFullAmount
      )
    }
  }, [isOpen, memberProfile?.simpananPokokStatus, pokokFullAmount])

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
    if (depositType === 'WAJIB') return depositMonths * monthlySavingsAmount
    if (depositType === 'SUKARELA') return customAmount
    if (depositType === 'POKOK') return pokokAmount
    return 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nominal = getComputedAmount()

    if (nominal <= 0) {
      alert('Mohon tentukan nominal setoran yang valid.')
      return
    }

    if (depositType === 'POKOK' && nominal < 500_000) {
      alert('Minimal pembayaran Simpanan Pokok adalah Rp500.000.')
      return
    }

    if (paymentMethod === 'QRIS' && !proofImage) {
      alert('Mohon unggah foto / tangkapan layar bukti pembayaran QRIS terlebih dahulu.')
      return
    }

    let targetJenis: JenisSimpanan | undefined
    if (depositType === 'WAJIB') targetJenis = jenisWajib
    else if (depositType === 'POKOK') targetJenis = jenisPokok
    else if (depositType === 'SUKARELA') targetJenis = jenisSukarela

    const idJenisSimpanan = targetJenis ? targetJenis.id_jenis_simpanan : undefined

    const matchedAccount = savingsAccounts.find(
      (acc) =>
        String(acc.savingsTypeId) === String(idJenisSimpanan) ||
        String(acc.id_jenis_simpanan) === String(idJenisSimpanan)
    )
    const idSimpanan = matchedAccount?.id || matchedAccount?.id_simpanan

    setIsSubmitting(true)
    try {
      await onSubmitDeposit({
        type: depositType,
        amount: nominal,
        paymentMethod,
        proofImage,
        notes: depositNotes || `Setoran ${depositType} via ${paymentMethod}`,
        id_jenis_simpanan: idJenisSimpanan,
        id_simpanan: idSimpanan,
      })
      setProofImage('')
      setDepositNotes('')
      onClose()
    } catch (err: any) {
      alert(err.message || 'Gagal mengirim bukti setoran.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Form Setor Simpanan & Pembayaran"
      subtitle="Setor Simpanan Wajib, Sukarela, atau Pokok via QRIS atau Tunai di Kantor"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
              {jenisWajib?.nama || 'Simpanan Wajib'}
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
              {jenisSukarela?.nama || 'Simpanan Sukarela'}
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
              {jenisPokok?.nama || 'Simpanan Pokok'}
            </button>
          </div>
        </div>

        {depositType === 'WAJIB' && (
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Jumlah Bulan yang Ingin Dibayarkan (Rp{monthlySavingsAmount.toLocaleString('id-ID')}/bln):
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
                    Rp{(m * monthlySavingsAmount).toLocaleString('id-ID')}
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
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2">
            <div className="font-bold">Nominal Simpanan Pokok:</div>
            <div>
              <label className="block text-xs font-semibold text-emerald-950 mb-1.5">
                Masukkan Nominal (Minimal Rp500.000):
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm font-bold text-[#7A857F]">
                  Rp
                </span>
                <input
                  type="number"
                  min={500_000}
                  step={1}
                  value={pokokAmount}
                  onChange={(e) => setPokokAmount(Number(e.target.value))}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-emerald-200 bg-white focus:border-[#075D20] focus:outline-none font-bold font-mono text-[#075D20]"
                  required
                />
              </div>
            </div>
            <p>
              Minimal pembayaran Simpanan Pokok adalah <strong>Rp500.000</strong>.
              Nominal penuh Simpanan Pokok sebesar{' '}
              <strong>Rp{pokokFullAmount.toLocaleString('id-ID')}</strong>.
            </p>
          </div>
        )}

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
              <div className="text-[10px] text-[#7A857F] mt-0.5 font-normal">
                m-Banking & e-Wallet
              </div>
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
              <div className="text-[10px] text-[#7A857F] mt-0.5 font-normal">
                Sekretariat Koperasi
              </div>
            </button>
          </div>
        </div>

        {paymentMethod === 'QRIS' && (
          <div className="p-3.5 sm:p-4 rounded-xl bg-stone-50 border border-stone-200 text-center space-y-2.5 text-xs">
            <div className="font-bold text-[#17211C]">Pindai Kode QRIS Koperasi:</div>
            <div className="w-32 h-32 sm:w-36 sm:h-36 mx-auto bg-white p-2 rounded-xl border border-[#DCE3DE] flex items-center justify-center shadow-2xs">
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=KOPERASI-SETORAN-QRIS"
                alt="QRIS Setoran Koperasi"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-[11px] text-[#526158] max-w-sm mx-auto leading-relaxed">
              Dapat dipindai menggunakan m-Banking (BCA, BRI, Mandiri, BNI) atau dompet digital (GoPay, OVO, ShopeePay, DANA).
            </p>
          </div>
        )}

        {paymentMethod === 'TUNAI' && (
          <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <span>📍</span> Setoran Tunai Langsung di Kantor Koperasi:
            </div>
            <p className="text-[11px] leading-relaxed text-amber-900">
              Silakan datang ke Sekretariat Koperasi. Serahkan uang tunai kepada Bendahara untuk pencetakan bukti kuitansi fisik sah.
            </p>
          </div>
        )}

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
                  <span className="text-xs font-bold text-emerald-800 block">
                    Bukti Siap Diunggah ✓
                  </span>
                  <span className="text-[10px] text-[#7A857F]">
                    Pastikan nominal dan tanggal transaksi terlihat jelas.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#17211C] mb-1">
            Catatan Pengirim (Opsional):
          </label>
          <input
            type="text"
            placeholder={
              paymentMethod === 'QRIS'
                ? 'Contoh: QRIS via BCA a.n. Siti'
                : 'Contoh: Setoran tunai titip Bendahara'
            }
            value={depositNotes}
            onChange={(e) => setDepositNotes(e.target.value)}
            className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#075D20] focus:outline-none"
          />
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] flex items-center justify-between">
          <span className="text-xs font-semibold text-[#526158]">
            {paymentMethod === 'QRIS'
              ? 'Total yang Harus Dipindai (QRIS):'
              : 'Total Setoran Tunai:'}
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
            onClick={onClose}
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
  )
}
