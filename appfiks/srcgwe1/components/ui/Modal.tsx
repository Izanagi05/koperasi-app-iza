import React, { useEffect, useRef } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'md',
}) => {
  const contentRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
      // Only focus the modal container on initial open if an element inside the modal isn't already focused
      if (!contentRef.current?.contains(document.activeElement)) {
        contentRef.current?.focus()
      }
    }
    return () => {
      document.body.style.overflow = 'unset'
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  if (!isOpen) return null

  const maxWidthStyles: Record<string, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
    full: 'max-w-6xl',
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      data-lenis-prevent
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
        style={{ animation: 'modal-overlay-in 200ms ease-out' }}
      />

      {/* Content */}
      <div
        ref={contentRef}
        tabIndex={-1}
        className={`relative w-full ${maxWidthStyles[maxWidth]} max-h-[92dvh] sm:max-h-[88vh] bg-white rounded-2xl shadow-2xl border border-[#DCE3DE] flex flex-col overflow-hidden z-10 outline-none`}
        style={{ animation: 'modal-content-in 250ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      >
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4.5 border-b border-[#DCE3DE] flex items-center justify-between bg-[#F8FAF7] shrink-0">
          <div className="pr-2 min-w-0">
            <h3 id="modal-title" className="text-base sm:text-lg font-bold text-[#17211C] leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-[#526158] mt-0.5 line-clamp-2 leading-tight">
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-[#7A857F] hover:text-[#17211C] p-2 rounded-xl hover:bg-stone-200/60 active:bg-stone-200 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup modal"
          >
            <svg className="w-4 h-4 sm:w-4.5 sm:h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1" data-lenis-prevent>
          {children}
        </div>
      </div>
    </div>
  )
}
