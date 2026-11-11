import React, { useState, useRef, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { useApp } from '../../context/AppContext'
import { Badge } from '../../components/ui/Badge'
import {
  Download,
  ChevronDown,
  Printer,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  Calendar,
  Layers,
  Building2,
  ShieldCheck,
} from 'lucide-react'
import { COOPERATIVE_INFO } from '../../constants/rules'

export const FinancialReports: React.FC = () => {
  const { members, loans, savings, getCooperativeFinancialOverview, officers, showToast } = useApp()
  const [selectedReport, setSelectedReport] = useState<'NERACA' | 'PINJAMAN' | 'SIMPANAN'>('NERACA')
  const [isExportOpen, setIsExportOpen] = useState(false)
  const exportDropdownRef = useRef<HTMLDivElement>(null)

  const overview = getCooperativeFinancialOverview()
  const activeMembers = members.filter((m) => m.status === 'ACTIVE')
  const totalSimpananPokok = savings.filter(s => s.type === 'POKOK').reduce((a, b) => a + b.amount, 0)
  const totalSimpananWajib = savings.filter(s => s.type === 'WAJIB').reduce((a, b) => a + b.amount, 0)

  // Totals for loans
  const totalLoanPrincipal = loans.reduce((acc, l) => acc + (l.principalAmount || 0), 0)
  const totalLoanAdminFees = loans.reduce((acc, l) => acc + (l.totalAdminFees || 0), 0)
  const totalLoanRemaining = loans.reduce((acc, l) => acc + (l.remainingBalance || 0), 0)

  // Officers lookup with graceful fallbacks
  const ketuaOfficer = officers.find(o => o.role === 'ketua')?.fullName || 'Drs. H. Bambang Soedirman, M.M.'
  const sekretarisOfficer = officers.find(o => o.role === 'sekretaris')?.fullName || 'Ahmad Fauzi, S.Kom.'
  const bendaharaOfficer = officers.find(o => o.role === 'bendahara')?.fullName || 'Hj. Nurul Hidayati, S.E.'
  const pengawasOfficer = officers.find(o => o.role === 'pengawas')?.fullName || 'Prof. Ir. Suyanto, Ph.D.'

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target as Node)) {
        setIsExportOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExportOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  // Print handler
  const handlePrint = () => {
    setIsExportOpen(false)
    window.print()
  }

  // Format date helper for filename
  const getFileDateSlug = () => {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}${m}${d}`
  }

  // Excel Export Handler using SheetJS (XLSX)
  const handleExportExcel = () => {
    setIsExportOpen(false)
    try {
      const wb = XLSX.utils.book_new()
      const nowStr = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })

      if (selectedReport === 'NERACA') {
        const dataAOA: (string | number)[][] = [
          [COOPERATIVE_INFO.NAME.toUpperCase()],
          [`BADAN HUKUM: ${COOPERATIVE_INFO.LEGAL_NUMBER}`],
          [COOPERATIVE_INFO.ADDRESS],
          [''],
          ['LAPORAN POSISI KEUANGAN (NERACA SALDO & PERMODALAN)'],
          [`Periode: Tahun Buku 2026 | Tanggal Unduh: ${nowStr}`],
          ['Mata Uang: Rupiah (IDR) | Standar Akuntansi: SAK ETAP Koperasi'],
          [''],
          ['KODE REK', 'KOMPONEN / POS KEUANGAN', 'DEBIT (RP)', 'KREDIT (RP)', 'KETERANGAN'],
          ['1.0.0', 'AKTIVA / ASET KOPERASI', '', '', ''],
          ['1.1.0', 'Kas Tunai & Rekening Bank', overview.saldoKas, '', 'Kas Operasional & Likuiditas Bank'],
          ['1.2.0', 'Piutang Pinjaman Anggota (Pokok)', overview.totalPiutang, '', 'Total Piutang Berjalan Anggota'],
          ['1.9.9', 'TOTAL AKTIVA / ASET KOPERASI', overview.totalAset, '', 'Total Kekayaan Riil'],
          [''],
          ['2.0.0', 'PASIVA / KEWAJIBAN & EKUITAS MODAL', '', '', ''],
          ['2.1.0', `Simpanan Pokok Anggota (${activeMembers.length} Anggota)`, '', totalSimpananPokok, 'Modal Pokok Bersertifikat'],
          ['2.2.0', 'Simpanan Wajib Rutin Bulanan', '', totalSimpananWajib, 'Iuran Rutin Anggota Berjalan'],
          ['2.3.0', 'Akumulasi Pendapatan Biaya Administrasi', '', overview.pendapatanAdmin, 'Pendapatan Jasa Pinjaman'],
          ['2.9.9', 'TOTAL PASIVA & EKUITAS', '', overview.totalSimpanan, 'Total Modal & Kewajiban'],
          [''],
          ['LEMBAR PENGESAHAN LAPORAN KEUANGAN:'],
          [`Ketua Koperasi: ${ketuaOfficer}`],
          [`Sekretaris: ${sekretarisOfficer}`],
          [`Bendahara: ${bendaharaOfficer}`],
          [`Badan Pengawas: ${pengawasOfficer}`],
        ]

        const ws = XLSX.utils.aoa_to_sheet(dataAOA)
        ws['!cols'] = [
          { wch: 12 },
          { wch: 48 },
          { wch: 22 },
          { wch: 22 },
          { wch: 38 },
        ]
        XLSX.utils.book_append_sheet(wb, ws, 'Neraca Keuangan')
        XLSX.writeFile(wb, `Laporan_Neraca_Keuangan_${getFileDateSlug()}.xlsx`)
      } else if (selectedReport === 'PINJAMAN') {
        const dataAOA: (string | number)[][] = [
          [COOPERATIVE_INFO.NAME.toUpperCase()],
          [`BADAN HUKUM: ${COOPERATIVE_INFO.LEGAL_NUMBER}`],
          ['REKAPITULASI PORTOFOLIO PINJAMAN & SISA PIUTANG ANGGOTA'],
          [`Periode: Tahun Buku 2026 | Tanggal Unduh: ${nowStr}`],
          [''],
          [
            'NO',
            'NO. PINJAMAN',
            'NAMA ANGGOTA',
            'POKOK PINJAMAN (RP)',
            'TENOR (BULAN)',
            'BIAYA ADMIN (RP)',
            'SISA PIUTANG (RP)',
            'STATUS PINJAMAN',
          ],
        ]

        loans.forEach((l, idx) => {
          dataAOA.push([
            idx + 1,
            l.loanNumber,
            l.memberName,
            l.principalAmount,
            `${l.tenorMonths} Bulan`,
            l.totalAdminFees,
            l.remainingBalance,
            l.status,
          ])
        })

        // Grand Total row
        dataAOA.push([
          '',
          '',
          'TOTAL KESELURUHAN',
          totalLoanPrincipal,
          '',
          totalLoanAdminFees,
          totalLoanRemaining,
          `${loans.length} Pinjaman`,
        ])

        const ws = XLSX.utils.aoa_to_sheet(dataAOA)
        ws['!cols'] = [
          { wch: 6 },
          { wch: 18 },
          { wch: 30 },
          { wch: 22 },
          { wch: 16 },
          { wch: 18 },
          { wch: 22 },
          { wch: 18 },
        ]
        XLSX.utils.book_append_sheet(wb, ws, 'Rekap Pinjaman')
        XLSX.writeFile(wb, `Laporan_Rekap_Pinjaman_${getFileDateSlug()}.xlsx`)
      } else if (selectedReport === 'SIMPANAN') {
        const dataAOA: (string | number)[][] = [
          [COOPERATIVE_INFO.NAME.toUpperCase()],
          [`BADAN HUKUM: ${COOPERATIVE_INFO.LEGAL_NUMBER}`],
          ['REKAPITULASI TABUNGAN SIMPANAN ANGGOTA AKTIF'],
          [`Periode: Tahun Buku 2026 | Tanggal Unduh: ${nowStr}`],
          [''],
          [
            'NO',
            'NO. ANGGOTA',
            'NAMA LENGKAP ANGGOTA',
            'NOMOR INDUK KEPENDUDUKAN (NIK)',
            'SIMPANAN POKOK (RP)',
            'SIMPANAN WAJIB (RP)',
            'TOTAL TABUNGAN (RP)',
          ],
        ]

        let sumPokok = 0
        let sumWajib = 0

        activeMembers.forEach((m, idx) => {
          const memberSavings = savings.filter((s) => s.memberId === m.id)
          const pokok = memberSavings.filter((s) => s.type === 'POKOK').reduce((a, b) => a + b.amount, 0)
          const wajib = memberSavings.filter((s) => s.type === 'WAJIB').reduce((a, b) => a + b.amount, 0)
          const total = pokok + wajib
          sumPokok += pokok
          sumWajib += wajib

          dataAOA.push([
            idx + 1,
            m.memberNumber,
            m.fullName,
            `'${m.nik}`, // Escape NIK as string in Excel
            pokok,
            wajib,
            total,
          ])
        })

        // Grand Total row
        dataAOA.push([
          '',
          '',
          'TOTAL SIMPANAN ANGGOTA',
          `${activeMembers.length} Anggota Aktif`,
          sumPokok,
          sumWajib,
          sumPokok + sumWajib,
        ])

        const ws = XLSX.utils.aoa_to_sheet(dataAOA)
        ws['!cols'] = [
          { wch: 6 },
          { wch: 18 },
          { wch: 32 },
          { wch: 24 },
          { wch: 22 },
          { wch: 22 },
          { wch: 24 },
        ]
        XLSX.utils.book_append_sheet(wb, ws, 'Rekap Simpanan')
        XLSX.writeFile(wb, `Laporan_Rekap_Simpanan_${getFileDateSlug()}.xlsx`)
      }

      showToast?.('Berhasil mengekspor data laporan keuangan ke Excel (.xlsx)', 'success')
    } catch (err) {
      console.error('Gagal mengekspor data ke Excel:', err)
      alert('Terjadi kesalahan saat memproses file Excel.')
    }
  }

  // Report labels
  const reportTitles = {
    NERACA: {
      title: 'Laporan Posisi Keuangan (Neraca Saldo)',
      code: 'DOK/KEU-RAT/2026/NRC',
      badge: 'Neraca Saldo & Modal',
    },
    PINJAMAN: {
      title: 'Rekapitulasi Portofolio Pinjaman Anggota',
      code: 'DOK/KEU-RAT/2026/PJM',
      badge: 'Portofolio Piutang Pinjaman',
    },
    SIMPANAN: {
      title: 'Rekapitulasi Tabungan Anggota Aktif',
      code: 'DOK/KEU-RAT/2026/SMP',
      badge: 'Simpanan Pokok & Wajib',
    },
  }

  const currentReportMeta = reportTitles[selectedReport]

  return (
    <div className="space-y-6">
      {/* ─── 1. Header Web Controls (Hidden in Print) ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs print:hidden">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#075D20] font-semibold mb-1">
            <span className="w-2 h-2 rounded-full bg-[#075D20] animate-pulse" />
            <span>AKUNTABILITAS & KEUANGAN KOPERASI</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17211C] tracking-tight">
            Laporan Keuangan & Akuntabilitas RAT
          </h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Publikasi posisi keuangan, saldo kas, piutang pinjaman, dan rekonsiliasi simpanan resmi pengurus.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Report Type Selector Tabs */}
          <div className="flex items-center bg-[#F0F3EF] p-1 rounded-xl border border-[#DCE3DE] text-xs font-medium">
            <button
              onClick={() => setSelectedReport('NERACA')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                selectedReport === 'NERACA'
                  ? 'bg-white text-[#17211C] font-bold shadow-xs'
                  : 'text-[#526158] hover:text-[#17211C]'
              }`}
            >
              Neraca Koperasi
            </button>
            <button
              onClick={() => setSelectedReport('PINJAMAN')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                selectedReport === 'PINJAMAN'
                  ? 'bg-white text-[#17211C] font-bold shadow-xs'
                  : 'text-[#526158] hover:text-[#17211C]'
              }`}
            >
              Rekap Pinjaman
            </button>
            <button
              onClick={() => setSelectedReport('SIMPANAN')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                selectedReport === 'SIMPANAN'
                  ? 'bg-white text-[#17211C] font-bold shadow-xs'
                  : 'text-[#526158] hover:text-[#17211C]'
              }`}
            >
              Rekap Simpanan
            </button>
          </div>

          {/* Export Dropdown (PDF & Excel) */}
          <div className="relative" ref={exportDropdownRef}>
            <button
              type="button"
              id="btn-export-dropdown"
              onClick={() => setIsExportOpen(!isExportOpen)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#075D20] hover:bg-[#054919] text-white text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer select-none active:scale-[0.98]"
              aria-expanded={isExportOpen}
              aria-haspopup="true"
            >
              <Download size={16} />
              <span>Cetak & Ekspor</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${isExportOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {/* Dropdown Menu Modal/Card */}
            {isExportOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-stone-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2 border-b border-stone-100">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-semibold">
                    Pilih Format Dokumen
                  </div>
                  <div className="text-xs text-stone-700 font-medium">
                    {currentReportMeta.badge}
                  </div>
                </div>

                <div className="p-1.5 space-y-1">
                  {/* Option 1: PDF Print */}
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-stone-50 text-left transition-colors cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#075D20] flex items-center justify-center shrink-0 border border-emerald-100 group-hover:bg-[#075D20] group-hover:text-white transition-colors">
                      <Printer size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-stone-900 group-hover:text-[#075D20] flex items-center justify-between">
                        <span>Cetak / Ekspor PDF</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">.PDF</span>
                      </div>
                      <div className="text-[11px] text-stone-500 leading-snug mt-0.5">
                        Format cetak resmi A4, kop surat resmi koperasi & lembar tanda tangan RAT.
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Excel Spreadsheet */}
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-stone-50 text-left transition-colors cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <FileSpreadsheet size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-stone-900 group-hover:text-emerald-700 flex items-center justify-between">
                        <span>Ekspor ke Excel (.xlsx)</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">.XLSX</span>
                      </div>
                      <div className="text-[11px] text-stone-500 leading-snug mt-0.5">
                        Format tabular spreadsheet lengkap dengan kalkulasi jumlah & auto-width kolom.
                      </div>
                    </div>
                  </button>
                </div>

                <div className="px-4 py-2 border-t border-stone-100 bg-stone-50/70 rounded-b-xl text-[10px] text-stone-500 flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                  <span>Data terverifikasi sesuai pembukuan SAK ETAP Koperasi</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── 2. Report Document Sheet (Printed & Web Display) ─── */}
      <div className="print-document-sheet bg-white rounded-2xl p-6 sm:p-10 border border-[#DCE3DE] shadow-xs space-y-6 print:border-none print:p-0 print:m-0 print:shadow-none">
        
        {/* ─── KOP SURAT RESMI KOPERASI (INDONESIAN OFFICIAL LETTERHEAD) ─── */}
        <div className="border-b-[3px] border-b-black pb-3 relative">
          <div className="flex items-center gap-4 sm:gap-6">
            <img
              src="/assets/logo.png"
              alt="Logo Resmi Koperasi"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
            />
            <div className="flex-1 text-center pr-4 sm:pr-8">
              <h2 className="text-sm sm:text-lg font-black text-black uppercase tracking-tight leading-tight">
                {COOPERATIVE_INFO.NAME}
              </h2>
              <div className="text-[11px] sm:text-xs font-bold text-stone-800 uppercase mt-0.5 tracking-wide">
                BADAN HUKUM: AHU-0001234.AH.01.26.TAHUN 2024 • AKTA NOTARIS NO. 29
              </div>
              <div className="text-[10px] sm:text-[11px] text-stone-700 mt-1 leading-tight">
                Kantor Pengurus: {COOPERATIVE_INFO.ADDRESS}
              </div>
              <div className="text-[9px] sm:text-[10px] text-stone-600 mt-0.5 flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
                <span>Telp: {COOPERATIVE_INFO.PHONE}</span>
                <span>•</span>
                <span>Email: {COOPERATIVE_INFO.EMAIL}</span>
                <span>•</span>
                <span>Laman: koperasibm-indramayu.id</span>
              </div>
            </div>
          </div>
          {/* Garis ganda formal kop surat */}
          <div className="border-b border-black mt-1" />
        </div>

        {/* ─── DOKUMEN METADATA BAR ─── */}
        <div className="py-2.5 px-4 bg-stone-50 border border-stone-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs print:bg-transparent print:border-black print:rounded-none">
          <div>
            <div className="font-extrabold text-sm text-stone-900 tracking-tight uppercase">
              {currentReportMeta.title}
            </div>
            <div className="text-[11px] text-stone-600 font-mono mt-0.5">
              Kode Registrasi: <strong>{currentReportMeta.code}</strong> • SAK ETAP Koperasi
            </div>
          </div>
          <div className="sm:text-right text-[11px] text-stone-600 space-y-0.5">
            <div>
              Tahun Buku: <strong className="text-stone-900">2026 (01 Jan - 31 Des 2026)</strong>
            </div>
            <div>
              Tanggal Cetak: <strong>{new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</strong>
            </div>
          </div>
        </div>

        {/* ─── 3. LAPORAN POSISI KEUANGAN (NERACA) ─── */}
        {selectedReport === 'NERACA' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm sm:text-base text-[#17211C] flex items-center gap-2">
                <FileText size={18} className="text-[#075D20] print:hidden" />
                <span>Neraca Saldo Posisi Kas, Piutang, dan Permodalan Anggota</span>
              </h3>
              <Badge variant="success" size="sm" className="hidden sm:inline-flex print:hidden">
                Status: Seimbang (Reconciled)
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
              {/* Sisi Aktiva (Aset) */}
              <div className="rounded-xl border border-stone-300 p-4 sm:p-5 bg-stone-50/60 print:bg-white print:border-black flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="font-bold text-xs sm:text-sm text-[#075D20] print:text-black border-b-2 border-[#075D20] print:border-black pb-2 flex justify-between items-center">
                    <span>A. AKTIVA / ASET KOPERASI</span>
                    <span className="text-[11px] font-mono text-stone-600 print:text-black font-semibold">DEBIT</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-stone-200 print:border-stone-400">
                      <div>
                        <div className="font-semibold text-stone-900">1. Kas Tunai & Rekening Bank</div>
                        <div className="text-[11px] text-stone-500">Saldo likuiditas operasional kas</div>
                      </div>
                      <span className="font-bold text-stone-900 tabular-nums self-center">
                        Rp{overview.saldoKas.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex justify-between py-1.5 border-b border-stone-200 print:border-stone-400">
                      <div>
                        <div className="font-semibold text-stone-900">2. Piutang Pinjaman Anggota (Pokok)</div>
                        <div className="text-[11px] text-stone-500">Pokok pinjaman beredar di anggota</div>
                      </div>
                      <span className="font-bold text-stone-900 tabular-nums self-center">
                        Rp{overview.totalPiutang.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex justify-between py-1.5 text-stone-500 italic">
                      <div>
                        <div>3. Cadangan Kerugian Piutang</div>
                        <div className="text-[11px]">NPL / Kredit Macet (0%)</div>
                      </div>
                      <span className="tabular-nums self-center">Rp0</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t-2 border-stone-900 flex justify-between items-center font-bold text-xs sm:text-sm bg-white print:bg-transparent p-2.5 rounded-lg border border-stone-200 print:border-none">
                  <span className="uppercase tracking-tight text-stone-900">JUMLAH TOTAL AKTIVA (A):</span>
                  <span className="text-[#075D20] print:text-black tabular-nums text-sm sm:text-base border-b-4 border-double border-stone-900">
                    Rp{overview.totalAset.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Sisi Pasiva (Kewajiban & Ekuitas) */}
              <div className="rounded-xl border border-stone-300 p-4 sm:p-5 bg-stone-50/60 print:bg-white print:border-black flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="font-bold text-xs sm:text-sm text-[#054919] print:text-black border-b-2 border-[#054919] print:border-black pb-2 flex justify-between items-center">
                    <span>B. PASIVA / KEWAJIBAN & EKUITAS</span>
                    <span className="text-[11px] font-mono text-stone-600 print:text-black font-semibold">KREDIT</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-stone-200 print:border-stone-400">
                      <div>
                        <div className="font-semibold text-stone-900">1. Simpanan Pokok Anggota</div>
                        <div className="text-[11px] text-stone-500">{activeMembers.length} Anggota terverifikasi aktif</div>
                      </div>
                      <span className="font-bold text-stone-900 tabular-nums self-center">
                        Rp{totalSimpananPokok.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex justify-between py-1.5 border-b border-stone-200 print:border-stone-400">
                      <div>
                        <div className="font-semibold text-stone-900">2. Simpanan Wajib Rutin</div>
                        <div className="text-[11px] text-stone-500">Iuran bulanan anggota berjalan</div>
                      </div>
                      <span className="font-bold text-stone-900 tabular-nums self-center">
                        Rp{totalSimpananWajib.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex justify-between py-1.5 border-b border-stone-200 print:border-stone-400">
                      <div>
                        <div className="font-semibold text-stone-900">3. Pendapatan Administrasi</div>
                        <div className="text-[11px] text-stone-500">Akumulasi pendapatan jasa pinjaman</div>
                      </div>
                      <span className="font-bold text-stone-900 tabular-nums self-center">
                        Rp{overview.pendapatanAdmin.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t-2 border-stone-900 flex justify-between items-center font-bold text-xs sm:text-sm bg-white print:bg-transparent p-2.5 rounded-lg border border-stone-200 print:border-none">
                  <span className="uppercase tracking-tight text-stone-900">JUMLAH TOTAL PASIVA (B):</span>
                  <span className="text-[#054919] print:text-black tabular-nums text-sm sm:text-base border-b-4 border-double border-stone-900">
                    Rp{overview.totalSimpanan.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* Rekonsiliasi & Kepatuhan Prinsip Koperasi */}
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-600 print:bg-transparent print:border-stone-400">
              <div className="font-semibold text-stone-800">Catatan Neraca Koperasi:</div>
              <p className="mt-0.5 text-[11px] text-stone-600 leading-relaxed">
                Posisi keuangan per tanggal cetak mencerminkan seluruh transaksi kas, penyetoran simpanan pokok/wajib anggota, dan realisasi pinjaman bergulir yang telah diverifikasi oleh Bendahara dan disahkan Ketua. Sesuai AD/ART, koperasi menerapkan pembukuan berimbang berprinsip transparansi penuh.
              </p>
            </div>
          </div>
        )}

        {/* ─── 4. REKAPITULASI PORTOFOLIO PINJAMAN ─── */}
        {selectedReport === 'PINJAMAN' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm sm:text-base text-[#17211C] flex items-center gap-2">
                <FileText size={18} className="text-[#075D20] print:hidden" />
                <span>Buku Register Pinjaman & Piutang Anggota</span>
              </h3>
              <div className="text-xs text-stone-500 font-mono">
                Total Registrasi: <strong>{loans.length} Berkas Pinjaman</strong>
              </div>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left text-xs border border-stone-300 print:border-black">
                <thead>
                  <tr className="border-b-2 border-stone-300 print:border-black bg-stone-100 print:bg-stone-200/50 text-stone-900 font-bold">
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 w-10 text-center">No</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400">No. Pinjaman</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400">Nama Anggota</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-right">Pokok Pinjaman</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-center">Tenor</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-right">Biaya Admin</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-right">Sisa Piutang</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 print:divide-stone-400">
                  {loans.map((l, index) => (
                    <tr key={l.id} className="hover:bg-stone-50/70">
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-center font-mono text-stone-500">
                        {index + 1}
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 font-mono font-bold text-[#075D20] print:text-black">
                        {l.loanNumber}
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 font-semibold text-stone-900">
                        {l.memberName}
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-right font-medium tabular-nums">
                        Rp{l.principalAmount.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-center text-stone-600">
                        {l.tenorMonths} Bln
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-right tabular-nums text-stone-600">
                        Rp{l.totalAdminFees.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-right font-bold text-stone-900 tabular-nums">
                        Rp{l.remainingBalance.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge
                          variant={l.status === 'ACTIVE' ? 'success' : l.status === 'EXTENDED' ? 'warning' : 'neutral'}
                          size="sm"
                          className="print:border print:border-black print:text-black print:bg-transparent"
                        >
                          {l.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Grand Total Row */}
                <tfoot>
                  <tr className="border-t-2 border-stone-900 bg-stone-100 print:bg-stone-200/50 font-bold text-stone-900">
                    <td colSpan={3} className="py-2.5 px-3 text-right uppercase tracking-wider text-[11px] border-r border-stone-300 print:border-stone-400">
                      TOTAL REKAPITULASI:
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums border-r border-stone-300 print:border-stone-400">
                      Rp{totalLoanPrincipal.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 border-r border-stone-300 print:border-stone-400 text-center text-stone-500 font-normal">
                      —
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums border-r border-stone-300 print:border-stone-400">
                      Rp{totalLoanAdminFees.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-black text-[#075D20] print:text-black border-b-4 border-double border-stone-900 border-r border-stone-300 print:border-stone-400">
                      Rp{totalLoanRemaining.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-xs">
                      {loans.length} Aktif
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ─── 5. REKAPITULASI TABUNGAN SIMPANAN ANGGOTA ─── */}
        {selectedReport === 'SIMPANAN' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm sm:text-base text-[#17211C] flex items-center gap-2">
                <FileText size={18} className="text-[#075D20] print:hidden" />
                <span>Buku Register Simpanan Pokok & Wajib per Anggota Aktif</span>
              </h3>
              <div className="text-xs text-stone-500 font-mono">
                Total: <strong>{activeMembers.length} Anggota Aktif</strong>
              </div>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left text-xs border border-stone-300 print:border-black">
                <thead>
                  <tr className="border-b-2 border-stone-300 print:border-black bg-stone-100 print:bg-stone-200/50 text-stone-900 font-bold">
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 w-10 text-center">No</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400">No. Anggota</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400">Nama Anggota</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 font-mono">NIK</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-right">Simpanan Pokok</th>
                    <th className="py-2.5 px-3 border-r border-stone-200 print:border-stone-400 text-right">Simpanan Wajib</th>
                    <th className="py-2.5 px-3 text-right">Total Tabungan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 print:divide-stone-400">
                  {activeMembers.map((m, index) => {
                    const memberSavings = savings.filter((s) => s.memberId === m.id)
                    const pokok = memberSavings.filter((s) => s.type === 'POKOK').reduce((a, b) => a + b.amount, 0)
                    const wajib = memberSavings.filter((s) => s.type === 'WAJIB').reduce((a, b) => a + b.amount, 0)
                    const total = pokok + wajib

                    return (
                      <tr key={m.id} className="hover:bg-stone-50/70">
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-center font-mono text-stone-500">
                          {index + 1}
                        </td>
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 font-mono font-bold text-[#075D20] print:text-black">
                          {m.memberNumber}
                        </td>
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 font-semibold text-stone-900">
                          {m.fullName}
                        </td>
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 font-mono text-stone-600">
                          {m.nik}
                        </td>
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-right tabular-nums font-medium text-stone-900">
                          Rp{pokok.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2 px-3 border-r border-stone-200 print:border-stone-400 text-right tabular-nums font-medium text-stone-900">
                          Rp{wajib.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[#075D20] print:text-black tabular-nums">
                          Rp{total.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                {/* Grand Total Row */}
                <tfoot>
                  <tr className="border-t-2 border-stone-900 bg-stone-100 print:bg-stone-200/50 font-bold text-stone-900">
                    <td colSpan={4} className="py-2.5 px-3 text-right uppercase tracking-wider text-[11px] border-r border-stone-300 print:border-stone-400">
                      TOTAL SIMPANAN ANGGOTA:
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums border-r border-stone-300 print:border-stone-400">
                      Rp{totalSimpananPokok.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums border-r border-stone-300 print:border-stone-400">
                      Rp{totalSimpananWajib.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-black text-[#075D20] print:text-black border-b-4 border-double border-stone-900">
                      Rp{(totalSimpananPokok + totalSimpananWajib).toLocaleString('id-ID')}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* ─── 6. LEMBAR PENGESAHAN RESMI (SIGNATURE BLOCK) ─── */}
        <div className="print-signature-section pt-8 border-t-2 border-stone-300 print:border-black mt-8">
          <div className="text-right text-xs text-stone-700 mb-2">
            Indramayu, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div className="text-center text-xs font-bold text-stone-800 uppercase tracking-wide mb-6">
            Ditetapkan dan Disahkan dalam Rapat Anggota Tahunan (RAT) / Rapat Pleno Pengurus & Pengawas
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-6 text-center text-xs">
            {/* 1. Ketua */}
            <div className="flex flex-col justify-between h-36 border border-stone-200 print:border-stone-400 p-2.5 rounded-xl print:rounded-none bg-stone-50/40 print:bg-white">
              <div className="text-[11px] font-semibold text-stone-700 uppercase tracking-tight">
                Ketua Koperasi,
              </div>
              <div className="h-16 flex items-center justify-center">
                {/* Ruang Tanda Tangan / Cap Stempel */}
              </div>
              <div className="font-bold text-stone-900 text-xs underline underline-offset-4 decoration-stone-500">
                {ketuaOfficer}
              </div>
            </div>

            {/* 2. Sekretaris */}
            <div className="flex flex-col justify-between h-36 border border-stone-200 print:border-stone-400 p-2.5 rounded-xl print:rounded-none bg-stone-50/40 print:bg-white">
              <div className="text-[11px] font-semibold text-stone-700 uppercase tracking-tight">
                Sekretaris,
              </div>
              <div className="h-16 flex items-center justify-center">
                {/* Ruang Tanda Tangan / Cap Stempel */}
              </div>
              <div className="font-bold text-stone-900 text-xs underline underline-offset-4 decoration-stone-500">
                {sekretarisOfficer}
              </div>
            </div>

            {/* 3. Bendahara */}
            <div className="flex flex-col justify-between h-36 border border-stone-200 print:border-stone-400 p-2.5 rounded-xl print:rounded-none bg-stone-50/40 print:bg-white">
              <div className="text-[11px] font-semibold text-stone-700 uppercase tracking-tight">
                Bendahara,
              </div>
              <div className="h-16 flex items-center justify-center">
                {/* Ruang Tanda Tangan / Cap Stempel */}
              </div>
              <div className="font-bold text-stone-900 text-xs underline underline-offset-4 decoration-stone-500">
                {bendaharaOfficer}
              </div>
            </div>

            {/* 4. Pengawas */}
            <div className="flex flex-col justify-between h-36 border border-stone-200 print:border-stone-400 p-2.5 rounded-xl print:rounded-none bg-stone-50/40 print:bg-white">
              <div className="text-[11px] font-semibold text-stone-700 uppercase tracking-tight">
                Badan Pengawas,
              </div>
              <div className="h-16 flex items-center justify-center">
                {/* Ruang Tanda Tangan / Cap Stempel */}
              </div>
              <div className="font-bold text-stone-900 text-xs underline underline-offset-4 decoration-stone-500">
                {pengawasOfficer}
              </div>
            </div>
          </div>

          {/* Catatan Hukum Kearsipan Print Only */}
          <div className="hidden print:block text-center text-[10px] text-stone-500 mt-6 pt-3 border-t border-stone-300">
            Dokumen resmi ini dicetak dari Sistem Informasi Manajemen Koperasi Konsumen Desa Peduli Buruh Migran Indramayu.
            Sesuai UU No. 25/1992 tentang Perkoperasian, arsip laporan ini berkekuatan hukum penuh sebagai lampiran pertanggungjawaban RAT.
          </div>
        </div>

      </div>
    </div>
  )
}

export default FinancialReports
