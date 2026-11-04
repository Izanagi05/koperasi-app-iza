// Reusable Scroll Reveal Animation Component
// Lightweight alternative to AOS — uses IntersectionObserver
// Supports prefers-reduced-motion
// Animation types: fade-up, fade-in, fade-left, fade-right, scale

import React, { useEffect, useRef, useState } from 'react'

export type RevealAnimation = 'fade-up' | 'fade-in' | 'fade-left' | 'fade-right' | 'scale'

interface ScrollRevealProps {
  children: React.ReactNode
  animation?: RevealAnimation
  delay?: number // ms
  duration?: number // ms
  threshold?: number // 0-1
  className?: string
  once?: boolean
  as?: string
}

const animationStyles: Record<RevealAnimation, { from: React.CSSProperties; to: React.CSSProperties }> = {
  'fade-up': {
    from: { opacity: 0, transform: 'translateY(24px)' },
    to: { opacity: 1, transform: 'translateY(0)' },
  },
  'fade-in': {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  'fade-left': {
    from: { opacity: 0, transform: 'translateX(-24px)' },
    to: { opacity: 1, transform: 'translateX(0)' },
  },
  'fade-right': {
    from: { opacity: 0, transform: 'translateX(24px)' },
    to: { opacity: 1, transform: 'translateX(0)' },
  },
  scale: {
    from: { opacity: 0, transform: 'scale(0.96)' },
    to: { opacity: 1, transform: 'scale(1)' },
  },
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  animation = 'fade-up',
  delay = 0,
  duration = 600,
  threshold = 0.15,
  className = '',
  once = true,
  as: Tag = 'div',
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true)
      return
    }
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          if (once) observer.unobserve(el)
        } else if (!once) {
          setIsVisible(false)
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, once, prefersReducedMotion])

  const anim = animationStyles[animation]
  const style: React.CSSProperties = prefersReducedMotion
    ? {}
    : {
        ...anim.from,
        ...(isVisible ? anim.to : {}),
        transition: `opacity ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: 'opacity, transform',
      }

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
}

// Convenience wrapper for staggered children
export const ScrollRevealGroup: React.FC<{
  children: React.ReactNode
  animation?: RevealAnimation
  stagger?: number
  className?: string
}> = ({ children, animation = 'fade-up', stagger = 80, className = '' }) => {
  return (
    <div className={className}>
      {React.Children.map(children, (child, i) => (
        <ScrollReveal animation={animation} delay={i * stagger}>
          {child}
        </ScrollReveal>
      ))}
    </div>
  )
}
