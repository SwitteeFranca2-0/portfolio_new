'use client'
import { useEffect, useRef, useState } from 'react'
import s from './Testimonials.module.css'

type Testimonial = { id: number; author: string; role: string; company: string; quote: string }

const FLIP_MS = 2000
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

// The front of each card shows one short line from the quote: its closing
// sentence (usually the strongest), or the opening one if the closing one is
// long. Split in two so the second half can be outlined like the headings.
function frontLine(quote: string): [string, string] {
  const sentences = quote.match(/[^.!?]+[.!?]*/g)?.map(x => x.trim()).filter(Boolean) ?? [quote]
  const pick = [sentences[sentences.length - 1], sentences[0]].find(x => x.split(/\s+/).length <= 10)
    ?? sentences[sentences.length - 1].split(/\s+/).slice(0, 9).join(' ') + '…'
  const words = pick.replace(/[.!?]+$/, '').split(/\s+/)
  const cut = Math.ceil(words.length / 2)
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')]
}

// Flip cards: a short line on the front, the full quote on the back. They turn
// over and back on their own every 2s, stay open while hovered (mouse), and a
// tap/click/Enter keeps one open until it is tapped again.
export default function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [turned, setTurned] = useState<Set<number>>(() => new Set())

  // every 2s all cards turn over, then back, in a small wave. Only while the
  // section is on screen; never with reduced motion. A hovered card stays open
  // (CSS), and a tapped card stays open until tapped again (`turned`).
  const [auto, setAuto] = useState(false)
  useEffect(() => {
    const grid = gridRef.current
    if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      if (e.isIntersecting) timer = window.setInterval(() => setAuto(v => !v), FLIP_MS)
      else setAuto(false)
    }, { threshold: 0.35 })
    io.observe(grid)
    return () => { clearInterval(timer); io.disconnect() }
  }, [])

  if (!testimonials.length) return null

  const toggle = (id: number) => setTurned(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  return (
    <section className={s.tm} aria-labelledby="tm-title">
      <div className="wrap">
        <div className={`${s.head} rv`}>
          <div className="eyebrow">Kind Words</div>
          <h2 id="tm-title">WHAT PEOPLE <span>SAY</span></h2>
        </div>

        <div ref={gridRef} className={s.grid}>
          {testimonials.map((t, k) => {
            const [a, b] = frontLine(t.quote)
            const held = turned.has(t.id)
            const isTurned = held || auto
            const person = (
              <div className={s.person}>
                <span className={s.avatar} aria-hidden="true">{initials(t.author)}</span>
                <span className={s.who}>
                  <b>{t.author}</b>
                  {t.role && <small>{t.role}</small>}
                  {t.company && <em>{t.company}</em>}
                </span>
              </div>
            )
            return (
              <div key={t.id} className={`${s.slot} rv`} style={{ ['--k' as string]: k }}>
                <button
                  type="button"
                  data-card
                  className={`${s.card} ${isTurned ? s.turned : ''}`}
                  aria-pressed={held}
                  style={{ ['--k' as string]: k }}
                  onClick={e => {
                    // with a mouse the card already turns on hover; clicks only matter for touch and keyboard
                    if (e.detail !== 0 && window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
                    toggle(t.id)
                  }}
                >
                  <span className="sr-only">{held ? 'Let the card turn back' : 'Keep the card open to read the full quote'}</span>
                  <span className={s.inner}>
                    <span className={`${s.face} ${s.front}`} aria-hidden={held}>
                      <span className={s.hint} aria-hidden="true">Turn ↻</span>
                      <span className={s.big}>
                        <span className={s.line}>&ldquo;{a}{b && ' '}<span className={s.outline}>{b}</span>&rdquo;</span>
                      </span>
                      {person}
                    </span>
                    <span className={`${s.face} ${s.back}`} aria-hidden={!held}>
                      <span className={s.quote}>&ldquo;{t.quote}&rdquo;</span>
                      {person}
                    </span>
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
