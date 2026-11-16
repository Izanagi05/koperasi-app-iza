import React, { useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { fetchSimpanan, submitSavingsDeposit } from '@/store/slices/simpananSlice';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  IconCheck,
  IconClock,
  IconBuilding,
  IconShield,
  IconAlertCircle,
} from '@/components/ui/Icons';
import { COOPERATIVE_INFO } from '@/config/constants/rules';

interface DashboardTiketProps {
  nomorRegistrasi: string;
  namaLengkap: string;
  email?: string;
  nik?: string;
  phone?: string;
  memberId?: string | number;
  statusKeanggotaan?: string;
  onRefresh?: () => void;
}

export const DashboardTiket: React.FC<DashboardTiketProps> = ({
  nomorRegistrasi,
  namaLengkap,
  email,
  nik,
  phone,
  memberId,
  statusKeanggotaan,
  onRefresh,
}) => {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState<'TRANSFER' | 'TUNAI'>('TRANSFER');
  const [copied, setCopied] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const normalizedStatus = String(statusKeanggotaan || '').toLowerCase();
  const isMenungguVerifikasi =
    normalizedStatus === 'menunggu_verifikasi' ||
    normalizedStatus === 'pending' ||
    normalizedStatus === 'menunggu_revisi';

  const handleCopy = () => {
    navigator.clipboard.writeText(nomorRegistrasi);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('Ukuran bukti transfer maksimal 5 MB.');
        return;
      }
      setProofFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setErrorMessage('');
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile && activeTab === 'TRANSFER') {
      setErrorMessage('Silakan pilih berkas bukti transfer terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      if (memberId) {
        await dispatch(
          submitSavingsDeposit({
            memberId: String(memberId),
            memberName: namaLengkap,
            type: 'POKOK',
            amount: 100_000,
            paymentMethod: 'TRANSFER',
            proofImage: proofFile || undefined,
            notes: `Pembayaran SP Awal Tiket ${nomorRegistrasi}`,
            isPending: true,
          })
        ).unwrap();
        void dispatch(fetchSimpanan({ memberId: String(memberId) }));
      }

      setSubmitSuccess(true);
      if (onRefresh) onRefresh();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal mengirim bukti pembayaran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-semibold">
              <IconClock size={14} className="text-amber-300" />
              Status: {isMenungguVerifikasi ? 'Menunggu Verifikasi Berkas (Sekretaris)' : 'Menunggu Setoran SP Awal'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Tiket Registrasi Calon Anggota
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl leading-relaxed">
              {isMenungguVerifikasi ? (
                <>
                  Selamat datang, <strong>{namaLengkap}</strong>! Data pendaftaran Anda sedang dalam proses verifikasi oleh Sekretaris / Ketua Koperasi. Form pembayaran Simpanan Pokok awal <strong>Rp 100.000</strong> akan otomatis terbuka setelah berkas Anda diverifikasi (status berubah ke <strong>Menunggu SP</strong>).
                </>
              ) : (
                <>
                  Selamat datang, <strong>{namaLengkap}</strong>! Berkas Anda telah diverifikasi. Selesaikan setoran Simpanan Pokok awal sebesar <strong>Rp 100.000</strong> untuk mengaktifkan akun resmi ke <strong>Level 1 (Aktif Dasar)</strong>.
                </>
              )}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center shrink-0 w-full sm:w-auto">
            <div className="text-[11px] text-emerald-200 font-medium uppercase tracking-wider">
              Tagihan Simpanan Pokok Awal
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-300 mt-1">
              Rp 100.000
            </div>
            <div className="text-[10px] text-emerald-200 mt-0.5">
              Target Total SP: Rp 1.000.000
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Card */}
      <div className="bg-white rounded-3xl border border-[#DCE3DE] shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8 bg-[#F8FAF7] border-b border-[#DCE3DE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#526158] uppercase tracking-wider">
              Nomor Registrasi Permanen Anda
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="font-mono text-2xl sm:text-3xl font-black text-[#09845D] tracking-wider">
                {nomorRegistrasi}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors"
              >
                {copied ? 'Tersalin!' : 'Salin Nomor'}
              </button>
            </div>
          </div>

          <Badge variant={isMenungguVerifikasi ? 'neutral' : 'warning'} size="md">
            {isMenungguVerifikasi ? 'Menunggu Verifikasi Berkas' : 'Menunggu Setoran SP Awal'}
          </Badge>
        </div>

        {/* Member Data Summary */}
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[#DCE3DE] text-xs">
          <div>
            <span className="text-[#7A857F] block">Nama Calon Anggota:</span>
            <span className="font-bold text-[#17211C] text-sm">{namaLengkap}</span>
          </div>
          <div>
            <span className="text-[#7A857F] block">NIK:</span>
            <span className="font-mono font-medium text-[#17211C]">{nik || '-'}</span>
          </div>
          <div>
            <span className="text-[#7A857F] block">Kontak / Telepon:</span>
            <span className="text-[#17211C]">{phone || email || '-'}</span>
          </div>
        </div>

        {/* Payment Methods Instruction */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Locked status banner if waiting for secretary verification */}
          {isMenungguVerifikasi && (
            <div className="p-5 rounded-2xl bg-amber-50/85 border border-amber-200 text-amber-900 text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-950">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-200 text-xs shrink-0">🔒</span>
                <span>Formulir Pembayaran Dinonaktifkan (Menunggu Verifikasi Sekretaris)</span>
              </div>
              <p className="leading-relaxed text-amber-800 pl-8">
                Data pendaftaran dan foto e-KTP Anda sedang dalam proses verifikasi oleh Sekretaris / Ketua Koperasi. Formulir setoran awal (Transfer Bank, QRIS, maupun Setor Tunai di Kantor) dinonaktifkan sementara dan baru dapat digunakan setelah status Anda berubah menjadi <strong>Menunggu SP</strong>.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#17211C] flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#09A46E]" />
              Pilih Metode Pembayaran Rp 100.000 {isMenungguVerifikasi && <span className="text-xs font-normal text-amber-700 font-semibold">(Terkunci)</span>}
            </h2>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('TRANSFER')}
                disabled={isMenungguVerifikasi}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  isMenungguVerifikasi
                    ? 'bg-stone-100 text-stone-400 cursor-not-allowed opacity-60'
                    : activeTab === 'TRANSFER'
                      ? 'bg-[#09A46E] text-white shadow-sm cursor-pointer'
                      : 'bg-[#F2F5F3] text-[#526158] hover:bg-[#E5ECE7] cursor-pointer'
                }`}
              >
                1. Transfer / QRIS Online
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('TUNAI')}
                disabled={isMenungguVerifikasi}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  isMenungguVerifikasi
                    ? 'bg-stone-100 text-stone-400 cursor-not-allowed opacity-60'
                    : activeTab === 'TUNAI'
                      ? 'bg-[#09A46E] text-white shadow-sm cursor-pointer'
                      : 'bg-[#F2F5F3] text-[#526158] hover:bg-[#E5ECE7] cursor-pointer'
                }`}
              >
                2. Setor Tunai di Kantor
              </button>
            </div>
          </div>

          {/* TAB 1: TRANSFER / QRIS */}
          {activeTab === 'TRANSFER' && (
            <div className={`space-y-6 ${isMenungguVerifikasi ? 'opacity-60 pointer-events-none select-none' : ''}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center p-6 rounded-2xl bg-emerald-50/50 border border-emerald-200">
                <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-emerald-200 shadow-2xs">
                  <div className="w-48 h-48 bg-[#F8FAF7] border-2 border-dashed border-emerald-300 rounded-xl flex flex-col items-center justify-center p-2 relative">
                    <img
                      src="/qris-placeholder.png"
                      alt="QRIS Koperasi"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <div className="text-center p-2">
                      <div className="font-bold text-xs text-emerald-900">QRIS RESMI KOPERASI</div>
                      <div className="text-[10px] text-emerald-700 mt-1">Scan melalui BCA, Mandiri, BRI, GoPay, OVO, Dana</div>
                      <div className="mt-2 text-xs font-mono font-bold text-emerald-800">Nominal: Rp 100.000</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 text-xs text-[#526158]">
                  <h3 className="font-bold text-sm text-[#17211C]">Instruksi Transfer Manual:</h3>
                  <div className="p-3 bg-white rounded-xl border border-emerald-200 space-y-1">
                    <div className="text-[#7A857F]">Bank Koperasi:</div>
                    <div className="font-bold text-[#17211C] text-sm">Bank Mandiri / BCA</div>
                    <div className="font-mono font-bold text-emerald-800 text-sm">123-00-9876543-1</div>
                    <div className="text-[11px] text-[#526158]">a.n. KOPERASI JASA SIMPAN PINJAM</div>
                  </div>
                  <ul className="list-disc list-inside space-y-1 leading-relaxed">
                    <li>Transfer nominal tepat <strong>Rp 100.000</strong>.</li>
                    <li>Sertakan berita transfer: <strong>{nomorRegistrasi}</strong></li>
                    <li>Unggah foto/tangkapan layar bukti transfer pada formulir di bawah ini.</li>
                  </ul>
                </div>
              </div>

              {/* Upload Proof Form */}
              <form onSubmit={handleSubmitProof} className="p-6 rounded-2xl bg-white border border-[#DCE3DE] space-y-4">
                <h3 className="font-bold text-sm text-[#17211C] flex items-center gap-2">
                  <IconShield size={16} className="text-[#09A46E]" />
                  Unggah Bukti Pembayaran
                </h3>

                {submitSuccess ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-3">
                    <IconCheck size={20} className="text-emerald-600 shrink-0" />
                    <div>
                      <strong>Bukti Pembayaran Berhasil Terkirim!</strong>
                      <p className="mt-0.5 text-emerald-700">Admin/Bendahara sedang memvalidasi setoran Anda. Begitu divalidasi, akun Anda akan langsung aktif (Level 1).</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        onChange={handleFileChange}
                        disabled={isMenungguVerifikasi}
                        className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer w-full sm:w-auto disabled:cursor-not-allowed"
                      />
                      {previewUrl && (
                        <div className="shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-[#DCE3DE]">
                          <img src={previewUrl} alt="Preview Bukti" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>

                    {errorMessage && (
                      <p className="text-xs font-semibold text-rose-600">{errorMessage}</p>
                    )}

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={isSubmitting || !proofFile || isMenungguVerifikasi}
                      >
                        {isMenungguVerifikasi
                          ? 'Form Terkunci (Menunggu Verifikasi)'
                          : isSubmitting
                            ? 'Mengirim Bukti...'
                            : 'Kirim Bukti Pembayaran'}
                      </Button>
                    </div>
                  </>
                )}
              </form>
            </div>
          )}

          {/* TAB 2: TUNAI DI KANTOR */}
          {activeTab === 'TUNAI' && (
            <div className="p-6 sm:p-8 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-4">
              {isMenungguVerifikasi && (
                <div className="p-3.5 bg-amber-100/90 rounded-xl border border-amber-300 text-xs font-semibold text-amber-900 flex items-center gap-2">
                  <span>⚠️</span>
                  <span>Setoran tunai di kantor baru dapat diproses oleh kasir/bendahara setelah berkas pendaftaran diverifikasi oleh Sekretaris.</span>
                </div>
              )}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <IconBuilding size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-amber-900">
                    Setor Tunai Langsung ke Kantor Koperasi
                  </h3>
                  <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                    Anda dapat datang langsung ke kantor koperasi kami pada jam kerja operasional untuk melakukan pembayaran tunai.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3 bg-white/80 rounded-xl border border-amber-200">
                  <span className="font-semibold text-amber-900 block">Langkah 1:</span>
                  <span className="text-[#526158]">Kunjungi kantor koperasi kami di {COOPERATIVE_INFO.ADDRESS}.</span>
                </div>
                <div className="p-3 bg-white/80 rounded-xl border border-amber-200">
                  <span className="font-semibold text-amber-900 block">Langkah 2:</span>
                  <span className="text-[#526158]">Tunjukkan Nomor Registrasi <strong>{nomorRegistrasi}</strong> dan e-KTP ke Kasir/Bendahara.</span>
                </div>
                <div className="p-3 bg-white/80 rounded-xl border border-amber-200">
                  <span className="font-semibold text-amber-900 block">Langkah 3:</span>
                  <span className="text-[#526158]">Serahkan Rp 100.000 tunai. Kasir akan mengeklik "Terima & Aktifkan" dan akun Anda langsung aktif seketika!</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Leveling Notice Box */}
        <div className="p-6 bg-[#F8FAF7] border-t border-[#DCE3DE] text-xs text-[#526158] flex items-start gap-3">
          <IconAlertCircle size={18} className="text-[#09A46E] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Aturan Leveling Koperasi:</strong> Fitur dan hak anggota diatur berdasar akumulasi Simpanan Pokok (SP):
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
              <div className="p-2 rounded-lg bg-white border border-[#DCE3DE]">
                <strong className="text-amber-800 block">Level 1 (SP ≥ Rp 100.000)</strong>
                Akun resmi aktif, simpanan wajib terbuka, pinjaman terkunci.
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#DCE3DE]">
                <strong className="text-emerald-800 block">Level 2 (SP ≥ Rp 500.000)</strong>
                Pengajuan pinjaman terbuka untuk modal produktif.
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#DCE3DE]">
                <strong className="text-teal-800 block">Level 3 (SP = Rp 1.000.000)</strong>
                Kewajiban SP lunas, plafon maksimal dan hak penuh SHU.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

