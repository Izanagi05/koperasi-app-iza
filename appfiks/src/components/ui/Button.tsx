import React from 'react'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'amber'
  | 'emerald'
  | 'subtle-emerald'
  | 'subtle-amber'

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon-sm' | 'icon-md'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: React.ReactNode
  icon?: React.ReactNode
  fullWidth?: boolean
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  icon,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-bold transition-all duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 select-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075D20]/30'

  const sizeStyles: Record<ButtonSize, string> = {
    sm: 'text-xs px-3 py-1.5 min-h-[32px] gap-1.5 rounded-lg leading-normal',
    md: 'text-xs sm:text-sm px-4 py-2 min-h-[38px] gap-2 rounded-xl leading-normal',
    lg: 'text-sm sm:text-base px-6 py-3 min-h-[46px] gap-2.5 rounded-xl leading-normal',
    'icon-sm': 'w-8 h-8 p-0 rounded-lg shrink-0',
    'icon-md': 'w-10 h-10 p-0 rounded-xl shrink-0',
  }

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      'bg-[#0B6B4F] text-white hover:bg-[#064E3B] active:bg-[#043327] shadow-sm hover:shadow transition-colors',
    secondary:
      'bg-[#F0F3EF] text-[#17211C] hover:bg-[#E2E8E1] active:bg-[#D4DDD2] border border-[#DCE3DE]',
    outline:
      'border border-[#0B6B4F] text-[#0B6B4F] hover:bg-[#0B6B4F]/5 active:bg-[#0B6B4F]/10',
    ghost:
      'text-[#526158] hover:text-[#17211C] hover:bg-stone-100 active:bg-stone-200',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 shadow-sm',
    amber:
      'bg-amber-600 text-white hover:bg-amber-700 active:bg-amber-800 shadow-sm',
    emerald:
      'bg-[#0B6B4F] text-white hover:bg-[#064E3B] active:bg-[#043327] shadow-sm',
    'subtle-emerald':
      'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 active:bg-emerald-200 border border-emerald-200',
    'subtle-amber':
      'bg-amber-50 text-amber-900 hover:bg-amber-100 active:bg-amber-200 border border-amber-300',
  }

  const widthStyle = fullWidth ? 'w-full' : ''

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${widthStyle} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  )
}
