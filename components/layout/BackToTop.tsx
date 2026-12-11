'use client'
import { useEffect, useRef, useState } from 'react'

// Round button, bottom-right, that appears once you've scrolled a screen down.
// Its ring fills as you read down the page.
export default function BackToTop() {
  const [show, setShow] = useState(false)
  const ringRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      setShow(window.scrollY > window.innerHeight * 0.9)
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(1 - p)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [])

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    // send keyboard users back to the start of the page too
    document.querySelector<HTMLElement>('.dock')?.focus({ preventScroll: true })
  }

  return (
    <button
      type="button"
      className={`to-top${show ? ' show' : ''}`}
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={toTop}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="to-top-track" cx="24" cy="24" r="22" pathLength={1} />
        <circle ref={ringRef} className="to-top-ring" cx="24" cy="24" r="22" pathLength={1} />
      </svg>
      <svg className="to-top-arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </button>
  )
}
