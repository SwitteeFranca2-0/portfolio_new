'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Motion } from '@/lib/motion'
import styles from '../Projects.module.css'
import { PageText, Plate } from './parts'
import type { BookItem } from './types'

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)

// Phone / reduced-motion fallback: sticky cards that shrink and dim as the next one covers them.
export default function Stack({ items }: { items: BookItem[] }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-card]'))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia('(max-width: 860px)')

    const frame = () => {
      if (reduce.matches || !narrow.matches) return false
      for (let i = 0; i < cards.length - 1; i++) {
        const next = cards[i + 1].getBoundingClientRect()
        const top = parseFloat(cards[i].style.top)
        const p = clamp(1 - (next.top - top) / (window.innerHeight * 0.7), 0, 1)
        Motion.put(cards[i], 'transform', 'scale(' + (1 - p * 0.06).toFixed(3) + ')')
        Motion.put(cards[i], 'filter', 'brightness(' + (1 - p * 0.45).toFixed(3) + ') drop-shadow(0 -10px 24px rgba(0,0,0,.6))')
      }
      return false
    }
    const job = Motion.add([root], frame)
    return () => Motion.remove(job)
  }, [items.length])

  return (
    <section ref={ref} className={`${styles.stack} wrap`} id="stack" aria-label="Selected projects">
      <div className={styles.stackHead}>
        <div className="eyebrow">02 — Work</div>
        <h2>SELECTED<br />PROJECTS</h2>
      </div>
      <div>
        {items.map((p, i) => (
          <article className={styles.card} data-card key={p.id} style={{ top: `${72 + i * 14}px` }}>
            <Plate p={p} />
            <PageText p={p} i={i} n={items.length} />
          </article>
        ))}
      </div>
      <div className={styles.stackAll}>
        <Link className={styles.viewAll} href="/projects">View all projects <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  )
}
