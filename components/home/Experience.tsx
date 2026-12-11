'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Motion, reducedMotion } from '@/lib/motion'
import RichText from '@/components/ui/RichText'
import s from './Experience.module.css'

type Experience = {
  id: number; company: string; role: string; startDate: string
  endDate?: string; description: string; order: number
  tags: { name: string }[]
}

const STEP = 0.75 // screen-heights of scrolling per card
const EXIT = 0    // no exit phase: the section unlocks after the last role
const TOP = 18    // focused card sits this far from the top of the column

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const ease = (t: number) => t * t * (3 - 2 * t)
const pad = (v: number) => (v < 10 ? '0' : '') + v
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/** "Engineer (Contract)" → { title: "Engineer", kind: "Contract" } */
function splitRole(role: string) {
  const m = role.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
  return m ? { title: m[1], kind: m[2] } : { title: role, kind: null }
}
/** first 4-digit year in a free-text date ("Feb 2026" → "2026") */
const yearOf = (d: string) => d.match(/\d{4}/)?.[0] ?? d

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
)

export default function Experience({ experiences }: { experiences: Experience[] }) {
  const n = experiences.length
  const secRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<(HTMLElement | null)[]>([])
  const [current, setCurrent] = useState(0)
  const [native, setNative] = useState(false)
  const currentRef = useRef(0)

  const cardsSpan = useCallback(() => innerHeight * (n - 1) * STEP, [n])

  // buttons, dots, cards, arrows and arrow keys scroll the page to that card
  const go = useCallback((i: number) => {
    const sec = secRef.current
    if (!sec) return
    i = clamp(i, 0, n - 1)
    if (native) { cardsRef.current[i]?.scrollIntoView({ block: 'center' }); return }
    const top = sec.getBoundingClientRect().top + window.scrollY + cardsSpan() * (n > 1 ? i / (n - 1) : 0)
    window.scrollTo({ top, behavior: 'smooth' })
  }, [n, native, cardsSpan])

  useEffect(() => {
    const sec = secRef.current, track = trackRef.current
    if (!sec || !track || n === 0) return
    if (reducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only media query
      setNative(true)
      return
    }

    const layout = () => { sec.style.height = innerHeight * (1 + (n - 1) * STEP + EXIT) + 'px' }
    layout()
    addEventListener('resize', layout)

    const rawProgress = () => {
      const span = cardsSpan()
      return span > 0 ? clamp(-sec.getBoundingClientRect().top / span, 0, 1) : 0
    }
    const topOf = (k: number) => (cardsRef.current[k]?.offsetTop ?? 0) - TOP
    // shift so the card at position u sits at the top of the column, with a short hold on each card
    const shiftFor = (u: number) => {
      let i = Math.floor(u), f = u - i
      if (i >= n - 1) { i = n - 1; f = 0 }
      const c0 = topOf(i), c1 = topOf(Math.min(i + 1, n - 1))
      return c0 + (c1 - c0) * ease(clamp((f - 0.15) / 0.7, 0, 1))
    }

    let u = 0, xe = 0, xx = 0
    const job = Motion.add(sec, () => {
      const top = sec.getBoundingClientRect().top
      // lead-in: starts once the section is halfway up the screen, complete when it pins
      const xeT = clamp((0.5 - top / innerHeight) / 0.5, 0, 1)
      xe += (xeT - xe) * 0.16
      if (Math.abs(xeT - xe) < 0.0005) xe = xeT
      Motion.put(sec, '--xe', xe.toFixed(4))
      const xxT = EXIT > 0 ? ease(clamp((-top - cardsSpan()) / (innerHeight * EXIT), 0, 1)) : 0
      xx += (xxT - xx) * 0.14
      if (Math.abs(xxT - xx) < 0.0005) xx = xxT
      Motion.put(sec, '--xx', xx.toFixed(4))
      const target = rawProgress() * (n - 1)
      u += (target - u) * 0.14
      if (Math.abs(target - u) < 0.0005) u = target
      Motion.put(track, 'transform', 'translate3d(0,' + (-shiftFor(u)).toFixed(1) + 'px,0)')
      const i = clamp(Math.round(u), 0, n - 1)
      if (i !== currentRef.current) { currentRef.current = i; setCurrent(i) }
      return xe !== xeT || xx !== xxT || u !== target
    })

    return () => {
      Motion.remove(job)
      removeEventListener('resize', layout)
      sec.style.height = ''
    }
  }, [n, cardsSpan])

  if (n === 0) return null

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(current + 1) }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1) }
  }
  const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

  return (
    <section ref={secRef} className={cx(s.xp, native && s.native)} id="experience" aria-label="Experience">
      <div className={s['xp-pin']}>
        <div className={cx('wrap', s['xp-grid'])}>
          <div className={s['xp-side']}>
            <div className="eyebrow">03 — Background</div>
            <h2>EXPERIENCE</h2>
            <p className={s['xp-intro']}>
              {WORDS[n] ?? n} {n === 1 ? 'role' : 'roles'}, most recent first.{' '}
              <Link className={s['xp-intro-link']} href="/experience">View full experience ↗</Link>
            </p>
            <div className={s['xp-rail']}>
              <span
                className={s['xp-rail-fill']}
                style={{ transform: `scaleY(${(native ? 1 : n > 1 ? current / (n - 1) : 1).toFixed(3)})` }}
              />
              {experiences.map((exp, k) => (
                <button
                  key={exp.id}
                  type="button"
                  className={cx(s['xp-dot'], (native || k <= current) && s.on, k === current && s.cur)}
                  aria-label={`Go to ${exp.company}`}
                  aria-current={k === current ? 'true' : 'false'}
                  onClick={() => go(k)}
                >
                  <i /><span>{yearOf(exp.startDate)}</span>
                </button>
              ))}
            </div>
            <div className={s['xp-ctrl']}>
              <span className={s['xp-count']} aria-live="polite">{pad(current + 1)}<span> / {pad(n)}</span></span>
              <button type="button" className={s['xp-btn']} aria-label="Previous role" disabled={current === 0} onClick={() => go(current - 1)}>
                <Chevron d="M5 15l7-7 7 7" />
              </button>
              <button type="button" className={s['xp-btn']} aria-label="Next role" disabled={current === n - 1} onClick={() => go(current + 1)}>
                <Chevron d="M5 9l7 7 7-7" />
              </button>
            </div>
          </div>

          <div className={s['xp-view']}>
            <div
              ref={trackRef}
              className={s['xp-track']}
              tabIndex={0}
              aria-label="Roles, most recent first. Scroll or use the arrow keys to move."
              onKeyDown={onKey}
            >
              {experiences.map((exp, k) => {
                const { title, kind } = splitRole(exp.role)
                const on = native || k === current
                const past = !native && k < current
                return (
                  <article
                    key={exp.id}
                    ref={el => { cardsRef.current[k] = el }}
                    className={cx(s['xp-card'], on && s.on, past && s.past)}
                    aria-roledescription="slide"
                    aria-label={`${k + 1} of ${n}: ${title}, ${exp.company}`}
                    onClick={() => { if (k !== current) go(k) }}
                  >
                    <div className={s['xp-top']}>
                      <span className={s['xp-period']}>{exp.startDate} — {exp.endDate ?? 'Present'}</span>
                      {!exp.endDate && (
                        <span className={s['xp-now']}><span className={s['xp-now-dot']} aria-hidden="true" />Current</span>
                      )}
                    </div>
                    <h3 className={s['xp-co']}>{exp.company}</h3>
                    <p className={s['xp-role']}>
                      {title}
                      {kind && <span className={s['xp-kind']}>{kind}</span>}
                    </p>
                    <RichText html={exp.description} className={s['xp-list']} />
                    {exp.tags.length > 0 && (
                      <div className="chips">
                        {exp.tags.map(t => <span key={t.name}>{t.name}</span>)}
                      </div>
                    )}
                    <button
                      type="button"
                      className={s['xp-jump']}
                      tabIndex={k === current ? -1 : 0}
                      aria-label={`Show ${title}, ${exp.company}`}
                      onClick={e => { e.stopPropagation(); go(k) }}
                    >
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
                    </button>
                    <span className={s['xp-idx']} aria-hidden="true">{pad(k + 1)}</span>
                  </article>
                )
              })}
              <Link className={cx(s['xp-all'], (native || current === n - 1) && s.on)} href="/experience">
                View full history <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
