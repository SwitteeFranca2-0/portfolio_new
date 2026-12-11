'use client'
import { useEffect, useRef } from 'react'
import { Motion } from '@/lib/motion'
import s from './SectionDivider.module.css'

// A faint teal hairline with a small diamond. It is fully visible through the
// middle of the screen and fades out towards the top and bottom edges, so it
// fades in as it scrolls up into view and out again as it leaves, both ways.
export default function SectionDivider() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.style.opacity = '1'; return }
    const job = Motion.add(el, () => {
      const vh = window.innerHeight
      const r = el.getBoundingClientRect()
      const fromMid = Math.abs(r.top + r.height / 2 - vh / 2) / (vh / 2)   // 0 in the middle, 1 at an edge
      const o = Math.min(1, Math.max(0, (1 - fromMid) / 0.45))           // full in the middle 55%, fading to 0 at the edges
      Motion.put(el, 'opacity', o.toFixed(3))
      Motion.put(el, '--d', o.toFixed(3))
      return false
    })
    return () => Motion.remove(job)
  }, [])

  return (
    <div ref={ref} className={`wrap ${s.divider}`} role="presentation" aria-hidden="true">
      <span className={s.line} />
      <span className={s.diamond} />
    </div>
  )
}
