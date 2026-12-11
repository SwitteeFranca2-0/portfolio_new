'use client'
import { useEffect, useRef, useState } from 'react'
import styles from './Certifications.module.css'

type Cert = {
  id: number
  name: string
  issuer: string
  date: string
  credentialUrl: string | null
}

// Leading emoji in a name (e.g. "🏆 6th Place…") becomes the badge; the rest is the title
function splitBadge(name: string): { badge: string | null; title: string } {
  const m = name.match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u)
  return m ? { badge: m[1], title: m[2] } : { badge: null, title: name }
}

// "6th Place Nationally (Top 6 of 590+ teams) — Naija Persona" → headline, detail, project
function splitTitle(title: string) {
  const [main, project] = title.split(/\s+[—–]\s+/, 2)
  const m = main.match(/^(.*?)\s*\((.+)\)$/)
  return { head: m ? m[1] : main, detail: m ? m[2] : null, project: project ?? null }
}

// Thin strips that open up: on hover, on keyboard focus, on tap, and as each
// one passes through the middle of the screen while scrolling.
export default function Certifications({ certifications }: { certifications: Cert[] }) {
  const listRef = useRef<HTMLUListElement>(null)
  const [inView, setInView] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)

  // while scrolling, the strip whose title row is closest to the middle of the screen opens
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    let raf = 0
    const pick = () => {
      raf = 0
      const mid = window.innerHeight / 2, band = window.innerHeight * 0.22
      let best: number | null = null, bestD = Infinity
      ;([...list.children] as HTMLElement[]).forEach((li, k) => {
        const row = li.firstElementChild as HTMLElement | null
        if (!row) return
        const r = row.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - mid)
        if (d < band && d < bestD) { best = k; bestD = d }
      })
      setInView(best)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(pick) }
    pick()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [certifications.length])

  if (!certifications.length) return null
  const open = hover ?? inView

  return (
    <section className={styles.section} aria-labelledby="cert-title">
      <div className="wrap">
        <div className={`${styles.head} rv`}>
          <div className="eyebrow">Recognition</div>
          <h2 id="cert-title">AWARDS &amp; <span>CERTIFICATIONS</span></h2>
        </div>
        <ul ref={listRef} className={styles.list} onPointerLeave={() => setHover(null)}>
          {certifications.map((c, i) => {
            const { badge, title } = splitBadge(c.name)
            const { head, detail, project } = splitTitle(title)
            const isOpen = open === i
            return (
              <li
                key={c.id}
                className={`${styles.strip} ${isOpen ? styles.open : ''} rv`}
                style={{ ['--k' as string]: i }}
                onPointerEnter={e => { if (e.pointerType === 'mouse') setHover(i) }}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={e => { if (!(e.target as Element).closest('a')) setHover(h => (h === i ? null : i)) }}
              >
                <div className={styles.row}>
                  <span className={styles.date}>{c.date}</span>
                  <span className={styles.badge} aria-hidden="true">{badge ?? '✦'}</span>
                  <h3 className={styles.title}>{head}</h3>
                  <span className={styles.issuer}>{c.issuer}</span>
                  <span className={styles.plus} aria-hidden="true" />
                </div>
                <div className={styles.more}>
                  <div className={styles.moreIn}>
                    <div className={styles.text}>
                      {detail && <p className={styles.detail}>{detail}</p>}
                      {project && <p className={styles.project}>{project}</p>}
                      <p className={styles.issuerFull}>{c.issuer}</p>
                    </div>
                    {c.credentialUrl && (
                      <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer" className={styles.link}
                        aria-label={`Verify ${head}`}>
                        Verify <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
