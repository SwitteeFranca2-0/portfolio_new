'use client'
import { useEffect, useRef } from 'react'
import { Motion, reducedMotion } from '@/lib/motion'
import styles from './Marquee.module.css'

export type BandItem = { label: string; highlight?: boolean }

/**
 * The skills band that runs along the bottom of the hero. Crawls slowly, speeds up with
 * scroll velocity and reverses while scrolling up. Rendered inside <Hero>.
 */
export function SkillsBand({ items }: { items: BandItem[] }) {
  const bandRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const band = bandRef.current, track = trackRef.current
    if (!band || !track) return
    let w = 0
    const measure = () => {
      const first = track.firstElementChild
      w = first ? first.getBoundingClientRect().width : 0
    }
    measure()
    addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    if (reducedMotion()) return () => removeEventListener('resize', measure)

    let lastY = scrollY, vel = 0, sign = 1, last = performance.now(), x = 0
    const dir = -1
    const job = Motion.add(band, now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const dy = scrollY - lastY; lastY = scrollY
      if (dy) sign = dy > 0 ? 1 : -1               // scrolling up reverses the band
      vel += (Math.min(Math.abs(dy), 80) - vel) * 0.1
      const speed = 45 + vel * 26                  // idle crawl, faster while scrolling
      if (w) {
        x += dir * sign * speed * dt
        x = ((x % w) + w) % w - w                  // wrap inside one set width
        Motion.put(track, 'transform', `translate3d(${x.toFixed(2)}px,0,0)`)
      }
      return true
    }, { loop: true })
    return () => { Motion.remove(job); removeEventListener('resize', measure) }
  }, [items])

  if (!items.length) return null
  const set = (k: number) => (
    <div className={styles.set} key={k} aria-hidden={k > 0 || undefined}>
      {items.map((it, i) => (
        <span key={i} className={`${styles.item}${it.highlight ? ' ' + styles.hl : ''}`}>
          {it.label} <i aria-hidden="true">✦</i>
        </span>
      ))}
    </div>
  )
  return (
    <div className={styles.mq} ref={bandRef} aria-label="Skills">
      <div className={styles.track} ref={trackRef}>{[0, 1, 2].map(set)}</div>
    </div>
  )
}

/** The band now lives inside the hero; this standalone export renders nothing. */
export default function Marquee(_props: { items: string[] }) {
  void _props
  return null
}
