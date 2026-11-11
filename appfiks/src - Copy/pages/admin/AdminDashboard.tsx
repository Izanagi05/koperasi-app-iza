import React from 'react'
import { useApp } from '../../context/AppContext'
import { StatCard } from '../../components/ui/StatCard'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  CashFlowChart,
  AssetDonutChart,
  MemberGrowthChart,
} from '../../components/admin/AdminCharts'
import {
  IconBuilding,
  IconSavings,
  IconLoans,
  IconCash,
  IconMembers,
  IconFileText,
  IconShield,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconFilter,
} from '../../components/ui/Icons'
import { AdminModule } from './AdminLayout'

interface AdminDashboardProps {
  onNavigateModule: (module: AdminModule) => void
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateModule }) => {
  const {
    currentUser,
    members,
    loans,
    savings,
    cashTransactions,
    auditLogs,
    getCooperativeFinancialOverview,
  } = useApp()

  const overview = getCooperativeFinancialOverview()
  const totalSimpananPokok = savings.filter(s => s.type === 'POKOK').reduce((a, b) => a + b.amount, 0)
  const totalSimpananWajib = savings.filter(s => s.type === 'WAJIB').reduce((a, b) => a + b.amount, 0)

  const dynamicCashFlow = React.useMemo(() => {
    if (!cashTransactions || cashTransactions.length === 0) return undefined
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const map: Record<string, { month: string; inflow: number; outflow: number; net: number }> = {}

    cashTransactions.forEach((tx) => {
      if (!tx.date) return
      const d = new Date(tx.date)
      if (isNaN(d.getTime())) return
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!map[key]) {
        map[key] = { month: monthNames[d.getMonth()], inflow: 0, outflow: 0, net: 0 }
      }
      if (tx.type === 'INCOME') {
        map[key].inflow += tx.amount
      } else {
        map[key].outflow += tx.amount
      }
      map[key].net = map[key].inflow - map[key].outflow
    })

    const sorted = Object.keys(map).sort().map((k) => map[k])
    return sorted.length >= 2 ? sorted.slice(-6) : undefined
  }, [cashTransactions])

  const pendingMembers = members.filter(
    (m) => m.status === 'PENDING_VERIFICATION' || m.status === 'PAYMENT_PENDING'
  )
  const submittedLoans = loans.filter((l) => l.status === 'SUBMITTED' || l.status === 'UNDER_REVIEW')
  const recentLogs = auditLogs.slice(0, 5)

  // Calon anggota verification stats
  const verifiedCount = members.filter((m) => m.status === 'ACTIVE').length
  const totalRegistered = members.length

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ─── 1. Welcome & Executive Status Header ─── */}
      <div className="relative overflow-hidden rounded-3xl bg-[#075D20] text-white p-6 sm:p-8 shadow-md border border-[#054919]">

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Financial Core
              </span>
              <span className="text-xs text-stone-300">
                Pembaruan Real-Time • {new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
              Dashboard Eksekutif Koperasi
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Selamat datang kembali, <strong className="text-emerald-300">{currentUser.name}</strong>. Pantau likuiditas kas, portofolio pembiayaan, distribusi tabungan anggota, dan kepatuhan regulasi dalam satu tampilan terpadu.
            </p>
          </div>

          {/* Quick Actions Panel */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            {currentUser.role === 'sekretaris' || currentUser.role === 'ketua' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateModule('members')}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <IconMembers size={14} />
                <span>Verifikasi Anggota ({pendingMembers.length})</span>
              </Button>
            ) : null}

            {currentUser.role === 'bendahara' || currentUser.role === 'ketua' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateModule('cash')}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <IconCash size={14} />
                <span>Buku Kas Koperasi</span>
              </Button>
            ) : null}

            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigateModule('reports')}
              className="bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold border-0 shadow-lg shadow-emerald-500/30 flex items-center gap-1.5 text-xs cursor-pointer"
            >
              <span>Laporan RAT</span>
              <IconArrowRight size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* ─── 2. Primary KPI Grid (4 Pilar Finansial Koperasi) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          label="Total Aset Koperasi"
          value={`Rp${overview.totalAset.toLocaleString('id-ID')}`}
          subValue="Likuiditas Kas + Portofolio Piutang"
          trend={{ text: 'Neraca Sehat & Seimbang', isPositive: true }}
          icon={<IconBuilding size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Total Simpanan Anggota"
          value={`Rp${overview.totalSimpanan.toLocaleString('id-ID')}`}
          subValue={`Pokok: Rp${totalSimpananPokok.toLocaleString('id-ID')} • Wajib: Rp${totalSimpananWajib.toLocaleString('id-ID')}`}
          icon={<IconSavings size={22} />}
        />

        <StatCard
          label="Total Piutang Pinjaman"
          value={`Rp${overview.totalPiutang.toLocaleString('id-ID')}`}
          subValue={`${overview.activeLoansCount} pembiayaan aktif berjalan`}
          icon={<IconLoans size={22} />}
        />

        <StatCard
          label="Saldo Kas Tunai Bersih"
          value={`Rp${overview.saldoKas.toLocaleString('id-ID')}`}
          subValue={`Akumulasi Admin: Rp${overview.pendapatanAdmin.toLocaleString('id-ID')}`}
          icon={<IconCash size={22} />}
        />
      </div>

      {/* ─── 3. Visual Analytics Section (Interactive Charts) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Cash Flow Trend Bar Chart (2 Spans) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
          <CashFlowChart data={dynamicCashFlow} />
          
          <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>Likuiditas kas bertumbuh positif sepanjang semester berjalan.</span>
            </div>
            <button
              onClick={() => onNavigateModule('cash')}
              className="text-emerald-800 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              Lihat Detail Jurnal Kas
              <IconArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Right Column: Asset Composition Interactive Donut */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm flex flex-col justify-between overflow-hidden min-w-0">
          <AssetDonutChart
            cash={overview.saldoKas}
            loans={overview.totalPiutang}
            total={overview.totalAset}
          />

          <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
            <span>Rasio Ideal: Kas &gt; 30% Total Aset</span>
            <span className="font-semibold text-emerald-800">Sesuai Prinsip Kehati-hatian</span>
          </div>
        </div>
      </div>

      {/* ─── 4. Member Growth & Pending Task Queues ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Member Growth Sparkline Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
          <MemberGrowthChart />

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-stone-100 text-xs">
            <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/60">
              <div className="text-stone-500">Anggota Aktif</div>
              <div className="text-base font-bold text-stone-900 font-mono mt-0.5">
                {verifiedCount} <span className="text-xs font-normal text-stone-500">Orang</span>
              </div>
            </div>
            <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/60">
              <div className="text-stone-500">Total Terdaftar</div>
              <div className="text-base font-bold text-stone-900 font-mono mt-0.5">
                {totalRegistered} <span className="text-xs font-normal text-stone-500">Akun</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle: Calon Anggota Verification Queue */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <IconMembers size={18} className="text-emerald-800" />
                <span>Verifikasi Calon Anggota</span>
              </h2>
              <Badge variant={pendingMembers.length > 0 ? 'warning' : 'neutral'} size="sm">
                {pendingMembers.length} Antrean
              </Badge>
            </div>
            <p className="text-xs text-stone-500 mb-3">
              Pemeriksaan KTP, kelayakan domisili, dan pembayaran Simpanan Pokok (Rp1.000.000).
            </p>

            {pendingMembers.length > 0 ? (
              <div className="space-y-2.5 divide-y divide-stone-100">
                {pendingMembers.slice(0, 3).map((m) => (
                  <div key={m.id} className="pt-2.5 first:pt-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-stone-900 truncate">{m.fullName}</div>
                      <div className="text-[11px] text-stone-500 truncate font-mono">
                        {m.memberNumber} • {m.phone}
                      </div>
                    </div>
                    <Badge
                      variant={m.status === 'PENDING_VERIFICATION' ? 'warning' : 'info'}
                      size="sm"
                      className="shrink-0 text-[10px]"
                    >
                      {m.status === 'PENDING_VERIFICATION' ? 'Periksa Berkas' : 'Menunggu Setor SP'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-stone-400 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                <IconCheck size={20} className="mx-auto text-emerald-600 mb-1" />
                Semua pendaftar telah diverifikasi
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-stone-100">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => onNavigateModule('members')}
              className="flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <span>Buka Modul Anggota</span>
              <IconArrowRight size={13} />
            </Button>
          </div>
        </div>

        {/* Right: Loan Approval Queue */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <IconLoans size={18} className="text-emerald-800" />
                <span>Pengajuan Pinjaman Masuk</span>
              </h2>
              <Badge variant={submittedLoans.length > 0 ? 'warning' : 'neutral'} size="sm">
                {submittedLoans.length} Pengajuan
              </Badge>
            </div>
            <p className="text-xs text-stone-500 mb-3">
              Tinjauan rasio simpanan 2x, persetujuan Ketua & pencairan kas oleh Bendahara.
            </p>

            {submittedLoans.length > 0 ? (
              <div className="space-y-2.5 divide-y divide-stone-100">
                {submittedLoans.slice(0, 3).map((l) => (
                  <div key={l.id} className="pt-2.5 first:pt-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-stone-900 truncate">
                        {l.memberName}
                      </div>
                      <div className="text-[11px] text-stone-500 font-mono">
                        Rp{l.principalAmount.toLocaleString('id-ID')} • {l.tenorMonths} Bln
                      </div>
                    </div>
                    <Badge variant="warning" size="sm" className="shrink-0 text-[10px]">
                      {l.status === 'SUBMITTED' ? 'Butuh Review' : 'Dalam Tinjauan'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-stone-400 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                <IconCheck size={20} className="mx-auto text-emerald-600 mb-1" />
                Tidak ada permohonan pinjaman tertunda
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-stone-100">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => onNavigateModule('loans')}
              className="flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <span>Buka Modul Pinjaman</span>
              <IconArrowRight size={13} />
            </Button>
          </div>
        </div>
      </div>

      {/* ─── 5. Audit Trail & Transparency Activity Log ─── */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
          <div>
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <IconShield size={18} className="text-emerald-800" />
              <span>Log Audit Transparansi Terkini</span>
            </h2>
            <p className="text-xs text-stone-500">
              Riwayat pencatatan append-only yang dapat diaudit langsung oleh Pengawas dan Anggota.
            </p>
          </div>

          <button
            onClick={() => onNavigateModule('audit')}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            <span>Buka Seluruh Audit Trail</span>
            <IconArrowRight size={13} />
          </button>
        </div>

        <div className="divide-y divide-stone-100">
          {recentLogs.map((log) => (
            <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="font-semibold text-stone-900">{log.description}</div>
                <div className="text-stone-500 text-[11px] flex items-center gap-2">
                  <span>
                    Oleh: <strong className="text-stone-700">{log.userName}</strong> ({log.userRole})
                  </span>
                  <span>•</span>
                  <span>Modul: <span className="font-mono font-medium text-emerald-800">{log.module}</span></span>
                </div>
              </div>
              <div className="text-stone-400 font-mono text-[11px] shrink-0">
                {log.timestamp}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
