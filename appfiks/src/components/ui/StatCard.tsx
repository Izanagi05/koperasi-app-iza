import React from 'react'

interface StatCardProps {
  label: string
  value: string | number
  subValue?: string
  trend?: {
    text: string
    isPositive: boolean
  }
  icon?: React.ReactNode
  variant?: 'default' | 'highlight'
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subValue,
  trend,
  icon,
  variant = 'default',
}) => {
  const isHighlight = variant === 'highlight'

  return (
    <div
      className={`rounded-2xl p-5 border transition-all duration-200 hover:shadow-md ${
        isHighlight
          ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-xs'
          : 'bg-white text-[#17211C] border-[#DCE3DE] shadow-xs hover:border-[#0B6B4F]/40'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span
          className={`text-xs font-semibold tracking-wide uppercase ${
            isHighlight ? 'text-emerald-200' : 'text-[#7A857F]'
          }`}
        >
          {label}
        </span>
        {icon && (
          <div
            className={`p-2.5 rounded-xl text-lg ${
              isHighlight ? 'bg-emerald-800/80 text-emerald-200' : 'bg-[#F0F3EF] text-[#0B6B4F]'
            }`}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div
          className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-mono tabular-nums ${
            isHighlight ? 'text-white' : 'text-[#17211C]'
          }`}
        >
          {value}
        </div>
        {subValue && (
          <div
            className={`text-xs ${
              isHighlight ? 'text-emerald-200/90' : 'text-[#526158]'
            }`}
          >
            {subValue}
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-3 pt-3 border-t border-inherit/20 flex items-center gap-1.5 text-xs">
          <span
            className={`font-semibold ${
              trend.isPositive
                ? isHighlight
                  ? 'text-emerald-300'
                  : 'text-emerald-600'
                : 'text-amber-500'
            }`}
          >
            {trend.isPositive ? '↑' : '↓'}
          </span>
          <span className={isHighlight ? 'text-emerald-100' : 'text-[#7A857F]'}>
            {trend.text}
          </span>
        </div>
      )}
    </div>
  )
}
