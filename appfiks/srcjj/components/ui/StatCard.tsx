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
      className={`h-full flex flex-col justify-between rounded-2xl p-5 border transition-all duration-200 hover:shadow-md ${
        isHighlight
          ? 'bg-gradient-to-br from-[#09A46E] to-[#31B285] text-white border-[#09A46E] shadow-sm shadow-[#09A46E]/20'
          : 'bg-white text-[#111827] border-[#DCE3DE] shadow-xs hover:border-[#09A46E]/40'
      }`}
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <span
            className={`text-xs font-bold tracking-wider uppercase ${
              isHighlight ? 'text-white/85' : 'text-[#6B7280]'
            }`}
          >
            {label}
          </span>
          {icon && (
            <div
              className={`p-2 rounded-xl text-base shrink-0 ${
                isHighlight
                  ? 'bg-white/20 text-white'
                  : 'bg-[#E8F7F1] text-[#09A46E]'
              }`}
            >
              {icon}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div
            className={`text-2xl font-extrabold tracking-tight font-mono tabular-nums ${
              isHighlight ? 'text-white' : 'text-[#111827]'
            }`}
          >
            {value}
          </div>
          {subValue && (
            <div
              className={`text-xs leading-snug ${
                isHighlight ? 'text-white/80' : 'text-[#6B7280]'
              }`}
            >
              {subValue}
            </div>
          )}
        </div>
      </div>

      {trend && (
        <div
          className={`mt-3 pt-3 border-t flex items-center gap-1.5 text-xs ${
            isHighlight ? 'border-white/20' : 'border-[#F2F6F4]'
          }`}
        >
          <span
            className={`font-semibold ${
              trend.isPositive
                ? isHighlight
                  ? 'text-white'
                  : 'text-[#09A46E]'
                : 'text-amber-500'
            }`}
          >
            {trend.isPositive ? '↑' : '↓'}
          </span>
          <span className={isHighlight ? 'text-white/90' : 'text-[#6B7280]'}>
            {trend.text}
          </span>
        </div>
      )}
    </div>
  )
}

export default StatCard
