'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Motion, reducedMotion } from '@/lib/motion'
import styles from './experience.module.css'

export type Role = {
  id: number
  company: string
  title: string
  sub: string | null
  period: string
  year: string
  now: boolean
  start: number
  order: number
  /** Sanitised-by-admin rich text (Tiptap HTML), shown as bullet points. */
  points: string
  tags: string[]
}

export default function ExperienceClient({ roles, resumeUrl }: { roles: Role[]; resumeUrl: string | null }) {
  const tlRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLElement>(null)

  // The spine fills as you read; each role lights up once the fill reaches its dot.
  useEffect(() => {
    const tl = tlRef.current
    const fill = fillRef.current
    if (!tl || !fill) return
    const items = Array.from(tl.querySelectorAll<HTMLElement>(`.${styles.role}`))
    let f = 0
    const job = Motion.add(tl, () => {
      const r = tl.getBoundingClientRect()
      const t = Math.max(0, Math.min(1, (innerHeight * 0.55 - r.top) / r.height))
      if (reducedMotion()) f = t
      else { f += (t - f) * 0.14; if (Math.abs(t - f) < 0.0005) f = t }
      Motion.put(fill, 'transform', `scaleY(${f.toFixed(4)})`)
      const reach = r.top + f * r.height
      items.forEach(el => el.classList.toggle(styles.lit, el.getBoundingClientRect().top + 40 <= reach))
      return f !== t
    })
    return () => Motion.remove(job)
  }, [roles.length])

  return (
    <section className={`wrap ${styles.section}`} aria-label="Timeline">
      {roles.length === 0 ? (
        <p className={styles.empty}>No experience entries yet.</p>
      ) : (
        <div className={styles.tl} ref={tlRef}>
          <div className={styles.spine} aria-hidden="true"><i ref={fillRef} /></div>
          {roles.map(r => (
            <article key={r.id} className={styles.role}>
              <div className={`${styles.when} rv`}>
                <b>{r.year}</b>
                <span>{r.period}</span>
                {r.now && <span className={styles.now}>Current</span>}
              </div>
              <span className={styles.dot} aria-hidden="true" />
              <div className={`${styles.card} rv`} style={{ '--k': 1 } as React.CSSProperties}>
                <p className={styles.co}>{r.company}</p>
                <h2>{r.title}{r.sub && <small>{r.sub}</small>}</h2>
                {r.points && <div className={styles.points} dangerouslySetInnerHTML={{ __html: r.points }} />}
                {r.tags.length > 0 && (
                  <div className="chips">{r.tags.map((t, i) => <span key={`${t}-${i}`}>{t}</span>)}</div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <div className={`${styles.ctaRow} rv`}>
        <h3>Want the<br /><span>full picture?</span></h3>
        <div className={styles.ctaLinks}>
          {resumeUrl && (
            <a className={`${styles.btn} ${styles.primary}`} href={resumeUrl} target="_blank" rel="noopener noreferrer">
              Download resume <span aria-hidden="true">↗</span>
            </a>
          )}
          <Link className={`${styles.btn} ${resumeUrl ? '' : styles.primary}`} href="/contact">Get in touch</Link>
        </div>
      </div>
    </section>
  )
}
