// Reusable Section Header component for consistent typography and spacing
// Follows Design.md: DM Serif Display headings, green accent line, uppercase label

import React from 'react'

interface SectionHeaderProps {
  label?: string
  title: string
  titleHighlight?: string
  description?: string
  alignment?: 'left' | 'center'
  className?: string
  children?: React.ReactNode
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  label,
  title,
  titleHighlight,
  description,
  alignment = 'left',
  className = '',
  children,
}) => {
  const isCenter = alignment === 'center'

  return (
    <div className={`${isCenter ? 'text-center' : ''} ${className}`}>
      {label && (
        <div className={`flex items-center gap-3 mb-5 ${isCenter ? 'justify-center' : ''}`}>
          <span className="w-8 h-px bg-[#075D20]" />
          <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#075D20]">
            {label}
          </span>
          {isCenter && <span className="w-8 h-px bg-[#075D20]" />}
        </div>
      )}

      <h2
        className="text-[#17211C] font-bold tracking-tight leading-tight text-[clamp(1.5rem,3.5vw,2.75rem)]"
      >
        {title}
        {titleHighlight && (
          <>
            {' '}
            <em className="text-[#075D20]" style={{ fontStyle: 'italic' }}>
              {titleHighlight}
            </em>
          </>
        )}
      </h2>

      {description && (
        <p className={`text-[#526158] text-sm sm:text-base leading-relaxed mt-4 ${isCenter ? 'max-w-xl mx-auto' : 'max-w-lg'}`}>
          {description}
        </p>
      )}

      {children}
    </div>
  )
}
