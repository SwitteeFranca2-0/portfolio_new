'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Motion } from '@/lib/motion'
import styles from '../Projects.module.css'
import { PageText, Plate, pad } from './parts'
import type { BookItem } from './types'

type Pt = [number, number]
type Page = {
  el: HTMLElement
  fclip: HTMLElement
  flap: HTMLElement | null
  under: HTMLElement | null
  flapfx: HTMLElement | null
}

const TURN_VH = 118 // scroll length per page turn
const EXIT_VH = 100 // last screen of the pin plays the exit

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const ease = (t: number) => t * t * (3 - 2 * t)

/* ── Corner-peel geometry (page coords: spine at x=0, bottom-right corner at (W,H)) ── */
function poly(pts: Pt[]) {
  if (pts.length < 3) return 'polygon(0 0, 0 0, 0 0)'
  return 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')'
}
/* keep the part of a polygon on one side of the fold line (through M, normal d) */
function cut(pts: Pt[], M: Pt, d: Pt, sign: number): Pt[] {
  const out: Pt[] = []
  for (let j = 0; j < pts.length; j++) {
    const A = pts[j], B = pts[(j + 1) % pts.length]
    const fa = sign * ((A[0] - M[0]) * d[0] + (A[1] - M[1]) * d[1])
    const fb = sign * ((B[0] - M[0]) * d[0] + (B[1] - M[1]) * d[1])
    if (fa >= 0) out.push(A)
    if ((fa >= 0) !== (fb >= 0)) { const s = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s]) }
  }
  return out
}
function stripe(el: HTMLElement, M: Pt, v: Pt, h: number, W: number, L: number) {
  el.style.width = L + 'px'; el.style.height = h.toFixed(1) + 'px'
  el.style.left = (M[0] + W - L / 2).toFixed(1) + 'px'; el.style.top = M[1].toFixed(1) + 'px'
  el.style.transform = 'rotate(' + Math.atan2(-v[0], v[1]).toFixed(4) + 'rad)'
}
function peel(pg: Page, t: number, W: number, H: number) {
  const { flap, under, flapfx } = pg
  if (!flap || !under || !flapfx) return
  if (t <= 0.001) {
    pg.fclip.style.clipPath = 'none'
    flap.style.visibility = 'hidden'
    under.style.visibility = flapfx.style.visibility = 'hidden'
    return
  }
  const lift = Math.sin(Math.PI * t)
  /* the corner travels from bottom-right to the left page's bottom-left, rising in an arc */
  let P: Pt = [W - 2 * W * t, H - H * 0.32 * lift]
  /* paper can't stretch: keep the corner within reach of the spine */
  const vx = P[0], vy = P[1] - H
  let r = Math.sqrt(vx * vx + vy * vy)
  if (r > W) P = [vx * W / r, H + vy * W / r]
  const D = Math.sqrt(W * W + H * H); r = Math.sqrt(P[0] * P[0] + P[1] * P[1])
  if (r > D) P = [P[0] * D / r, P[1] * D / r]

  const d: Pt = [P[0] - W, P[1] - H]
  const len = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1
  const n: Pt = [d[0] / len, d[1] / len]
  const M: Pt = [(W + P[0]) / 2, (H + P[1]) / 2]
  const rect: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]]
  const keep = cut(rect, M, d, 1), fold = cut(rect, M, d, -1)

  /* mirror across the fold line */
  const phi = Math.atan2(n[0], -n[1]), c2 = Math.cos(2 * phi), s2 = Math.sin(2 * phi)
  const refl = (p: Pt): Pt => { const x = p[0] - M[0], y = p[1] - M[1]; return [M[0] + c2 * x + s2 * y, M[1] + s2 * x - c2 * y] }

  pg.fclip.style.clipPath = poly(keep)
  /* the flap is the page's back: mirrored about the spine, then reflected across the fold */
  const tx = c2 * (W - M[0]) + s2 * (0 - M[1]) + M[0]
  const ty = s2 * (W - M[0]) - c2 * (0 - M[1]) + M[1]
  flap.style.transform = 'matrix(' + (-c2).toFixed(5) + ',' + (-s2).toFixed(5) + ',' + s2.toFixed(5) + ',' + (-c2).toFixed(5) + ',' + tx.toFixed(2) + ',' + ty.toFixed(2) + ')'
  flap.style.clipPath = poly(fold.map((p): Pt => [W - p[0], p[1]]))
  flap.style.visibility = 'visible'

  const done = t >= 0.999
  const L = 4 * Math.max(W, H)
  under.style.visibility = flapfx.style.visibility = done ? 'hidden' : 'visible'
  if (!done) {
    under.style.clipPath = poly(fold.map((p): Pt => [p[0] + W, p[1]]))
    flapfx.style.clipPath = poly(fold.map((p): Pt => { const q = refl(p); return [q[0] + W, q[1]] }))
    const ui = under.firstElementChild as HTMLElement | null
    const fi = flapfx.firstElementChild as HTMLElement | null
    if (ui) stripe(ui, M, [-n[0], -n[1]], 24 + W * 0.28 * lift, W, L)
    if (fi) stripe(fi, M, n, W * 0.6, W, L)
    under.style.opacity = Math.min(1, lift * 1.5).toFixed(3)
    flapfx.style.opacity = Math.min(1, 0.35 + lift).toFixed(3)
  }
}

function edges(n: number, dir: number) {
  const out: string[] = []
  for (let q = 1; q <= n; q++) out.push((dir * q * 0.9).toFixed(1) + 'px ' + (q * 1.3).toFixed(1) + 'px 0 ' + (q % 2 ? '#24212F' : '#14121C'))
  return out.join(',')
}

export default function Book({ items }: { items: BookItem[] }) {
  const N = items.length
  const turnVh = Math.max(0, N - 1) * TURN_VH
  const flipEnd = turnVh / (turnVh + EXIT_VH) // share of the pinned scroll used for turning

  const flipRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const edgeLRef = useRef<HTMLDivElement>(null)
  const edgeRRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const barsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const flip = flipRef.current, stage = stageRef.current, book = bookRef.current, tilt = tiltRef.current
    const stageHead = headRef.current, progressEl = progressRef.current, count = countRef.current
    const edgeL = edgeLRef.current, edgeR = edgeRRef.current, bars = barsRef.current
    if (!flip || !stage || !book || !tilt || !stageHead || !progressEl || !count || !edgeL || !edgeR || !bars) return

    const pages: Page[] = Array.from(book.querySelectorAll<HTMLElement>('[data-leaf]')).map(el => ({
      el,
      fclip: el.querySelector<HTMLElement>('[data-fclip]') as HTMLElement,
      flap: el.querySelector<HTMLElement>('[data-flap]'),
      under: el.querySelector<HTMLElement>('[data-under]'),
      flapfx: el.querySelector<HTMLElement>('[data-flapfx]'),
    }))
    const barEls = Array.from(bars.querySelectorAll<HTMLButtonElement>('button'))
    const fills = barEls.map(b => b.querySelector<HTMLElement>('[data-fill]'))

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia('(max-width: 860px)')
    let leanX = 0, leanY = 0
    let sRaw = -1, sEnter = -1 // eased copies of the scroll positions, so the book glides
    let busy = false

    const onMove = (ev: MouseEvent) => { leanX = ev.clientX / innerWidth - 0.5; leanY = ev.clientY / innerHeight - 0.5; Motion.wake() }
    const onLeave = () => { leanX = 0; leanY = 0; Motion.wake() }
    stage.addEventListener('mousemove', onMove)
    stage.addEventListener('mouseleave', onLeave)

    function renderBook() {
      if (!flip || !stage || !book || !tilt || !stageHead || !progressEl || !count || !edgeL || !edgeR) return
      const r = flip.getBoundingClientRect()
      const vh = window.innerHeight
      const total = flip.offsetHeight - vh
      if (total <= 0 || !pages.length) return

      /* The pin is split: the first part turns the pages, the last part plays the exit */
      const rawT = clamp(-r.top / total, 0, 1), enterT = clamp(1 - r.top / vh, 0, 1)
      if (sRaw < 0) { sRaw = rawT; sEnter = enterT }
      sRaw += (rawT - sRaw) * 0.12; sEnter += (enterT - sEnter) * 0.12
      if (Math.abs(rawT - sRaw) < 0.0004 && Math.abs(enterT - sEnter) < 0.0004) { sRaw = rawT; sEnter = enterT }
      else busy = true // keep easing on the next frame
      const raw = sRaw
      /* the exit finishes within the first ~65% of the hand-over, before the next section's lead-in */
      const exit = ease(clamp((raw - flipEnd) / ((1 - flipEnd) * 0.65), 0, 1))
      stage.style.backgroundColor = 'rgba(6,6,8,' + (0.55 * (1 - exit)).toFixed(3) + ')'

      /* Entrance: tipped back while scrolling in, standing straight by the time it pins.
         Exit (mirror of the entrance): the book tips back, sinks and fades as the section hands over */
      const enter = ease(sEnter)
      const rx = 46 * (1 - enter) + 40 * exit - leanY * 5 * (1 - exit)
      const ry = leanX * 8 * (1 - exit)
      const ty = 60 * (1 - enter) + 70 * exit
      const sc = 1 - 0.12 * exit
      tilt.style.transform = 'translateY(' + ty.toFixed(1) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')'
      book.style.opacity = (1 - exit * exit).toFixed(3)
      /* heading lifts away first, progress bar drops away a beat later */
      const eh = clamp(exit * 1.6, 0, 1), ep = clamp((exit - 0.15) * 1.6, 0, 1)
      stageHead.style.transform = 'translate3d(0,' + (-36 * eh).toFixed(1) + 'px,0)'
      stageHead.style.opacity = (1 - eh).toFixed(3)
      progressEl.style.transform = 'translate3d(0,' + (24 * ep).toFixed(1) + 'px,0)'
      progressEl.style.opacity = (1 - ep).toFixed(3)

      /* Turning: each page peels from its bottom-right corner, one after another */
      const f = N > 1 ? clamp(raw / flipEnd, 0, 1) * (N - 1) : 0
      const W = book.clientWidth / 2, H = book.clientHeight
      let active = 0, turned = 0
      for (let i = 0; i < N; i++) {
        const t = i < N - 1 ? ease(clamp((clamp(f - i, 0, 1) - 0.1) / 0.8, 0, 1)) : 0
        /* a turning or turned page sits above earlier ones; an unturned page sits above the ones after it */
        pages[i].el.style.zIndex = String(t > 0 ? 20 + i : 10 + N - i)
        if (i < N - 1) peel(pages[i], t, W, H)
        if (t > 0.5) { active = i + 1; turned++ }
      }
      Motion.put(edgeL, 'boxShadow', edges(3 + turned * 3, -1))
      Motion.put(edgeR, 'boxShadow', edges(3 + (N - 1 - turned) * 3, 1))

      const ct = pad(active + 1)
      if (count.textContent !== ct) count.textContent = ct
      for (let b = 0; b < N; b++) {
        const seg = b === 0 ? 1 : clamp(f - (b - 1), 0, 1)
        Motion.put(fills[b], 'transform', 'scaleX(' + (b <= active ? 1 : seg).toFixed(3) + ')')
        barEls[b].classList.toggle(styles.on, b === active)
      }
    }

    const frame = () => {
      if (reduce.matches || narrow.matches) return false
      busy = false
      renderBook()
      return busy
    }
    const job = Motion.add([flip], frame)

    const onBar = (ev: Event) => {
      const i = Number((ev.currentTarget as HTMLElement).dataset.i)
      const total = flip.offsetHeight - window.innerHeight
      const y = flip.getBoundingClientRect().top + window.scrollY + total * flipEnd * (N > 1 ? i / (N - 1) : 0)
      window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' })
    }
    barEls.forEach(b => b.addEventListener('click', onBar))

    return () => {
      Motion.remove(job)
      stage.removeEventListener('mousemove', onMove)
      stage.removeEventListener('mouseleave', onLeave)
      barEls.forEach(b => b.removeEventListener('click', onBar))
    }
  }, [N, flipEnd])

  return (
    <section
      ref={flipRef}
      className={styles.flip}
      id="flip"
      aria-label="Selected projects"
      style={{ height: `${turnVh + EXIT_VH + 100}vh` }}
    >
      <div className={styles.stage} ref={stageRef}>
        <div className={styles.stageHead} ref={headRef}>
          <div>
            <div className="eyebrow">02 — Work</div>
            <h2>SELECTED<br />PROJECTS</h2>
          </div>
          <div className={styles.stageSide}>
            {N > 1 && <div className={styles.hint}>Keep scrolling to turn the page</div>}
            <Link className={styles.viewAll} href="/projects">View all projects <span aria-hidden="true">↗</span></Link>
          </div>
        </div>

        <div className={styles.book} ref={bookRef}>
          <div className={styles.tilt} ref={tiltRef}>
            <div className={styles.board} />
            <div className={`${styles.edge} ${styles.l}`} ref={edgeLRef} />
            <div className={`${styles.edge} ${styles.r}`} ref={edgeRRef} />
            <div className={styles.leaves}>
              <div className={styles.cover}><Plate p={items[0]} /></div>
              {items.map((p, k) => {
                const turns = k < N - 1 // the last page never turns
                return (
                  <div className={styles.leaf} data-leaf key={p.id}>
                    {turns && <div className={`${styles.fx} ${styles.under}`} data-under><i /></div>}
                    <div className={styles.fclip} data-fclip>
                      <div className={`${styles.sheet} ${styles.front}`}>
                        <PageText p={p} i={k} n={N} />
                      </div>
                    </div>
                    {turns && (
                      <>
                        <div className={styles.flapwrap}>
                          <div className={styles.flap} data-flap aria-hidden="true">
                            <div className={`${styles.sheet} ${styles.back}`}><Plate p={items[k + 1]} /></div>
                          </div>
                        </div>
                        <div className={`${styles.fx} ${styles.flapfx}`} data-flapfx><i /></div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className={styles.progress} ref={progressRef}>
          <div className={styles.count}><span ref={countRef}>01</span><span className={styles.of}> / {pad(N)}</span></div>
          <div className={styles.bars} ref={barsRef} style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}>
            {items.map((p, i) => (
              <button type="button" key={p.id} data-i={i} aria-label={`Go to ${p.title}`} className={i === 0 ? styles.on : undefined}>
                <span className={styles.track}><span className={styles.fill} data-fill /></span>
                <span className={styles.lbl}>{p.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
