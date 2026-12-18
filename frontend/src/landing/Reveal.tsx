import { useEffect, useRef, useState, type ReactNode } from 'react'

// Gentle fade-in when a block scrolls into view. With reduced motion, or no IntersectionObserver
// (for example in tests), the block is simply shown.
const canAnimate = () =>
  typeof window !== 'undefined' &&
  'IntersectionObserver' in window &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(() => !canAnimate())
  useEffect(() => {
    if (shown || !ref.current) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setShown(true); io.disconnect() }
    }, { threshold: 0.12 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [shown])
  return <div ref={ref} className={`reveal ${shown ? 'reveal-in' : ''} ${className}`}>{children}</div>
}
