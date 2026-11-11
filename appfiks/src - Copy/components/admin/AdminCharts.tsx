import React, { useState } from 'react'

// --- 1. CASH FLOW BAR CHART (Pemasukan vs Pengeluaran) ---

export interface CashFlowDataPoint {
  month: string
  inflow: number
  outflow: number
  net: number
}

const DEFAULT_CASH_FLOW: CashFlowDataPoint[] = [
  { month: 'Jan', inflow: 14500000, outflow: 8000000, net: 6500000 },
  { month: 'Feb', inflow: 18200000, outflow: 12000000, net: 6200000 },
  { month: 'Mar', inflow: 22400000, outflow: 15000000, net: 7400000 },
  { month: 'Apr', inflow: 19800000, outflow: 9500000, net: 10300000 },
  { month: 'Mei', inflow: 25600000, outflow: 14000000, net: 11600000 },
  { month: 'Jun', inflow: 28900000, outflow: 16500000, net: 12400000 },
]

export const CashFlowChart: React.FC<{ data?: CashFlowDataPoint[] }> = ({
  data = DEFAULT_CASH_FLOW,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const maxVal = Math.max(...data.map((d) => Math.max(d.inflow, d.outflow))) * 1.15
  const chartHeight = 160

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="font-bold text-sm text-[#17211C] flex items-center gap-2">
            <span>Tren Arus Kas Bulanan</span>
            <span className="text-[10px] font-mono text-[#075D20] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              6 Bulan Terakhir
            </span>
          </h4>
          <p className="text-xs text-[#526158]">
            Perbandingan total pemasukan (simpanan + angsuran) vs pengeluaran kas
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-[#075D20]" />
            <span className="text-[#526158]">Pemasukan</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-rose-400" />
            <span className="text-[#526158]">Pengeluaran</span>
          </div>
        </div>
      </div>

      {/* SVG Bar Chart with Tooltips */}
      <div className="relative pt-6 pb-2">
        {/* Tooltip Overlay */}
        {hoveredIdx !== null && (
          <div
            className="absolute top-0 z-20 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-[11px] shadow-lg pointer-events-none transition-all duration-150 transform -translate-x-1/2 flex items-center gap-2 font-mono"
            style={{
              left: `${((hoveredIdx + 0.5) / data.length) * 100}%`,
            }}
          >
            <span className="text-stone-300 font-bold">{data[hoveredIdx].month}:</span>
            <span className="text-emerald-400 font-bold">
              +Rp{(data[hoveredIdx].inflow / 1_000_000).toFixed(1)}jt
            </span>
            <span className="text-rose-300">
              -Rp{(data[hoveredIdx].outflow / 1_000_000).toFixed(1)}jt
            </span>
          </div>
        )}

        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 border-b border-[#DCE3DE] pb-2">
          {data.map((item, idx) => {
            const inflowH = (item.inflow / maxVal) * chartHeight
            const outflowH = (item.outflow / maxVal) * chartHeight
            const isHovered = hoveredIdx === idx

            return (
              <div
                key={item.month}
                className="flex flex-col items-center gap-2 group cursor-pointer h-full justify-end"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-full">
                  {/* Inflow bar */}
                  <div
                    style={{ height: `${inflowH}px` }}
                    className={`w-3.5 sm:w-5 rounded-t-md transition-all duration-300 ${
                      isHovered ? 'bg-[#0FA36B] shadow-md shadow-emerald-700/20' : 'bg-[#075D20]'
                    }`}
                  />
                  {/* Outflow bar */}
                  <div
                    style={{ height: `${outflowH}px` }}
                    className={`w-3.5 sm:w-5 rounded-t-md transition-all duration-300 ${
                      isHovered ? 'bg-rose-500 shadow-md shadow-rose-500/20' : 'bg-rose-400'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold transition-colors ${
                    isHovered ? 'text-[#075D20]' : 'text-[#7A857F]'
                  }`}
                >
                  {item.month}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// --- 2. ASSET COMPOSITION DONUT CHART ---

export interface AssetSlice {
  label: string
  amount: number
  percent: number
  color: string
}

export interface AssetDonutChartProps {
  totalAmount?: number
  slices?: AssetSlice[]
  cash?: number
  loans?: number
  total?: number
}

export const AssetDonutChart: React.FC<AssetDonutChartProps> = ({
  totalAmount,
  slices: propSlices,
  cash,
  loans,
  total,
}) => {
  const [activeSlice, setActiveSlice] = useState<number | null>(null)

  // Memoize slices construction so it never throws on undefined slices
  const slices: AssetSlice[] = React.useMemo(() => {
    if (propSlices && Array.isArray(propSlices) && propSlices.length > 0) {
      return propSlices
    }
    const cashVal = typeof cash === 'number' ? cash : 35_000_000
    const loanVal = typeof loans === 'number' ? loans : 20_000_000
    const computedTotal = (typeof total === 'number' && total > 0) ? total : ((cashVal + loanVal) || 1)
    const cashPct = Math.min(100, Math.max(0, Math.round((cashVal / computedTotal) * 100)))
    const loanPct = Math.max(0, 100 - cashPct)

    return [
      {
        label: 'Kas Tunai',
        amount: cashVal,
        percent: cashPct,
        color: '#075D20',
      },
      {
        label: 'Piutang Pinjaman',
        amount: loanVal,
        percent: loanPct,
        color: '#D97706',
      },
    ]
  }, [propSlices, cash, loans, total])

  const effectiveTotal = (typeof totalAmount === 'number' && totalAmount > 0)
    ? totalAmount
    : (typeof total === 'number' && total > 0)
    ? total
    : slices.reduce((acc, s) => acc + s.amount, 0)

  // Calculate SVG stroke dashes for 360 circle
  const radius = 54
  const circumference = 2 * Math.PI * radius
  let accumulatedPercent = 0

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-bold text-sm text-[#17211C]">Distribusi Komposisi Aset</h4>
          <p className="text-xs text-[#526158]">Pembagian likuiditas kas & piutang pinjaman</p>
        </div>
        <span className="text-xs font-mono font-bold text-[#075D20]">
          100% Terkelola
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 pt-1 w-full">
        {/* SVG Donut */}
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center my-1">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
            {/* Background ring */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#F0F3EF"
              strokeWidth="14"
            />
            {slices.map((slice, i) => {
              const strokeDasharray = `${(slice.percent / 100) * circumference} ${circumference}`
              const strokeDashoffset = -((accumulatedPercent / 100) * circumference)
              accumulatedPercent += slice.percent
              const isSelected = activeSlice === i

              return (
                <circle
                  key={slice.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isSelected ? '18' : '14'}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setActiveSlice(i)}
                  onMouseLeave={() => setActiveSlice(null)}
                />
              )
            })}
          </svg>

          {/* Center Info */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
            <span className="text-[10px] uppercase font-mono text-[#7A857F] tracking-wider font-semibold truncate max-w-[100px]">
              {activeSlice !== null && slices[activeSlice] ? slices[activeSlice].label : 'Total Aset'}
            </span>
            <span className="text-sm sm:text-base font-mono font-extrabold text-[#17211C] tracking-tight">
              {activeSlice !== null && slices[activeSlice]
                ? `Rp${(slices[activeSlice].amount / 1_000_000).toFixed(1)}jt`
                : `Rp${(effectiveTotal / 1_000_000).toFixed(1)}jt`}
            </span>
            <span className="text-[10px] font-bold text-[#075D20]">
              {activeSlice !== null && slices[activeSlice] ? `${slices[activeSlice].percent}%` : 'Neraca Sehat'}
            </span>
          </div>
        </div>

        {/* Legend List */}
        <div className="w-full space-y-2">
          {slices.map((slice, idx) => {
            const isSelected = activeSlice === idx
            return (
              <div
                key={slice.label}
                onMouseEnter={() => setActiveSlice(idx)}
                onMouseLeave={() => setActiveSlice(null)}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs ${
                  isSelected
                    ? 'border-[#075D20] bg-emerald-50/60 shadow-2xs'
                    : 'border-[#DCE3DE] bg-[#F8FAF7]/80 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-[#17211C] truncate">{slice.label}</div>
                    <div className="text-[11px] text-[#7A857F] font-mono truncate">
                      Rp{slice.amount.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
                <span className="font-mono font-bold text-xs text-[#075D20] px-2 py-0.5 rounded-md bg-white border border-[#DCE3DE] shrink-0 ml-2">
                  {slice.percent}%
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// --- 3. MEMBER GROWTH CURVE (Area Sparkline Chart) ---

export const MemberGrowthChart: React.FC = () => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun']
  const membersCount = [12, 16, 21, 28, 34, 42]
  const max = 50

  const points = membersCount
    .map((val, idx) => {
      const x = (idx / (membersCount.length - 1)) * 300
      const y = 80 - (val / max) * 70
      return `${x},${y}`
    })
    .join(' ')

  const areaPoints = `0,80 ${points} 300,80`

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-bold text-sm text-[#17211C]">Pertumbuhan Anggota</h4>
          <p className="text-xs text-[#526158]">Kenaikan jumlah anggota aktif 2026</p>
        </div>
        <div className="text-right">
          <span className="text-sm font-extrabold font-mono text-[#075D20]">
            +250%
          </span>
          <span className="text-[10px] text-[#7A857F] block">Semester I</span>
        </div>
      </div>

      <div className="relative pt-2">
        <svg viewBox="0 0 300 90" className="w-full h-24 overflow-visible">
          <defs>
            <linearGradient id="memberGrowthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#075D20" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#075D20" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area fill */}
          <polygon fill="url(#memberGrowthGrad)" points={areaPoints} />

          {/* Smooth line */}
          <polyline
            fill="none"
            stroke="#075D20"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />

          {/* Dots */}
          {membersCount.map((val, idx) => {
            const cx = (idx / (membersCount.length - 1)) * 300
            const cy = 80 - (val / max) * 70
            return (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#075D20" strokeWidth="2" />
              </g>
            )
          })}
        </svg>

        <div className="flex justify-between text-[10px] text-[#7A857F] font-mono mt-1">
          {months.map((m, i) => (
            <span key={m}>{m} ({membersCount[i]})</span>
          ))}
        </div>
      </div>
    </div>
  )
}
