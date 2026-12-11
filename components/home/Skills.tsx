'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Motion } from '@/lib/motion'
import styles from './Skills.module.css'

type SkillItem = { name: string; highlight: boolean }
type Skill = {
  id: number; icon: string; title: string; description: string
  proficiency: string; yearsExp?: number; items: SkillItem[]
}

const MAX_CARDS = 6
const MAX_CHIPS = 6

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const pad = (n: number) => (n < 10 ? '0' : '') + n

export default function Skills({ skills }: { skills: Skill[] }) {
  const visible = skills.slice(0, MAX_CARDS)   // already sorted by `order`
  const secRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sec = secRef.current, grid = gridRef.current
    if (!sec || !grid) return
    const cards = Array.from(grid.querySelectorAll<HTMLElement>(`.${styles.card}`))
    const N = cards.length
    const desk = matchMedia('(min-width: 901px) and (min-height: 600px)')
    const reduceQ = matchMedia('(prefers-reduced-motion: reduce)')
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    const tilt = cards.map(() => ({ x: 0, y: 0, tx: 0, ty: 0 }))
    const landed = cards.map(() => true)
    let slots: { dx: number; dy: number }[] = []

    // pointer tilt + glow: mouse/pen only, never on touch or with reduced motion,
    // and only once a card has been dealt into its slot
    const offs = cards.map((c, i) => {
      const move = (e: PointerEvent) => {
        if (e.pointerType === 'touch' || !fine.matches || reduceQ.matches || !landed[i]) { tilt[i].tx = 0; tilt[i].ty = 0; return }
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
        tilt[i].tx = x; tilt[i].ty = y
        c.style.setProperty('--gx', (x + 0.5) * 100 + '%'); c.style.setProperty('--gy', (y + 0.5) * 100 + '%')
        Motion.wake()
      }
      const leave = () => { tilt[i].tx = 0; tilt[i].ty = 0; Motion.wake() }
      c.addEventListener('pointermove', move)
      c.addEventListener('pointerleave', leave)
      return () => { c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', leave) }
    })

    // offset from each card's grid slot to the centre of the grid (where the deck sits)
    const measure = () => {
      const gw = grid.offsetWidth, gh = grid.offsetHeight
      slots = cards.map(c => ({ dx: gw / 2 - (c.offsetLeft + c.offsetWidth / 2), dy: gh / 2 - (c.offsetTop + c.offsetHeight / 2) }))
    }
    const mode = () => {
      sec.classList.toggle(styles.deal, desk.matches && !reduceQ.matches)
      measure()
      Motion.wake()
    }
    mode()
    desk.addEventListener('change', mode); reduceQ.addEventListener('change', mode)
    addEventListener('resize', measure)
    document.fonts?.ready.then(measure)

    let p = 0
    const job = Motion.add(sec, () => {
      const reduce = reduceQ.matches
      const deal = sec.classList.contains(styles.deal)
      let settling = false, target = 1
      if (deal) {
        const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight
        // start gathering as the section rises in, finish dealing ~70% through the pin
        target = clamp((innerHeight * 0.35 - r.top) / (span * 0.7 + innerHeight * 0.35), 0, 1)
      } else if (!reduce) {
        const rr = sec.getBoundingClientRect()
        target = clamp((innerHeight - rr.top) / (innerHeight * 0.6), 0, 1)
      }
      p += (target - p) * 0.12; if (Math.abs(target - p) < 0.0005) p = target
      Motion.put(sec, '--sh', ease(clamp(p / 0.2, 0, 1)).toFixed(3))
      cards.forEach((c, i) => {
        const T = tilt[i]
        T.x += (T.tx - T.x) * 0.15; T.y += (T.ty - T.y) * 0.15
        if (Math.abs(T.tx - T.x) < 0.001) T.x = T.tx; else settling = true
        if (Math.abs(T.ty - T.y) < 0.001) T.y = T.ty; else settling = true
        let tf: string
        if (deal) {
          // deck order: card 0 on top, dealt first
          const t = ease(clamp((p - 0.12 - i * 0.1) / 0.36, 0, 1)), k = 1 - t
          landed[i] = t >= 1
          if (!landed[i]) { T.tx = 0; T.ty = 0 }
          const s = slots[i] || { dx: 0, dy: 0 }
          const rot = (i - (N - 1) / 2) * 3.2 * k + Math.sin(t * Math.PI) * (i % 2 ? 4 : -4)
          const lift = Math.sin(t * Math.PI) * 60            // rises off the deck mid-deal
          const stack = (N - 1 - i) * 3 * k                  // slight offset so the deck has thickness
          Motion.put(c, 'zIndex', String(t > 0.5 ? 20 + i : 10 + (N - i)))
          Motion.put(c, '--land', t.toFixed(3))
          tf = `translate3d(${(s.dx * k - stack).toFixed(1)}px,${(s.dy * k - stack - lift * 0.4).toFixed(1)}px,0)`
             + ` rotate(${rot.toFixed(2)}deg) scale(${(0.86 + 0.14 * t + Math.sin(t * Math.PI) * 0.04).toFixed(3)})`
        } else {
          const u = ease(clamp(p * 1.6 - i * 0.12, 0, 1))
          landed[i] = true
          Motion.put(c, 'zIndex', ''); Motion.put(c, '--land', '1')
          Motion.put(c, 'opacity', reduce ? '' : u.toFixed(3))
          tf = reduce ? '' : `translateY(${((1 - u) * 30).toFixed(1)}px)`
        }
        if (!reduce && (Math.abs(T.x) > 0.001 || Math.abs(T.y) > 0.001))
          tf += ` perspective(800px) rotateY(${(T.x * 16).toFixed(2)}deg) rotateX(${(-T.y * 10).toFixed(2)}deg) scale(${(1 + 0.02 * Math.min(1, (Math.abs(T.x) + Math.abs(T.y)) * 4)).toFixed(4)})`
        if (deal) Motion.put(c, 'opacity', '')
        Motion.put(c, 'transform', tf)
      })
      return settling || p !== target
    })

    return () => {
      Motion.remove(job)
      offs.forEach(off => off())
      desk.removeEventListener('change', mode); reduceQ.removeEventListener('change', mode)
      removeEventListener('resize', measure)
    }
  }, [visible.length])

  if (!visible.length) return null

  return (
    <section className={styles.sk} id="skills" aria-labelledby="sk-title" ref={secRef}>
      <div className={styles.pin}>
        <div className={`wrap ${styles.inner}`}>
          <div className={styles.head}>
            <div>
              <div className="eyebrow">01 — What I Do</div>
              <h2 id="sk-title">TECHNICAL<br /><span>SKILLS</span></h2>
            </div>
            <Link className={styles.all} href="/skills">View more skills ↗</Link>
          </div>
          <div className={styles.grid} ref={gridRef}>
            {visible.map((skill, i) => {
              const extra = skill.items.length - MAX_CHIPS
              return (
                <article key={skill.id} className={styles.card} style={{ ['--i' as string]: i }}>
                  <span className={styles.num} aria-hidden="true">{pad(i + 1)}</span>
                  <div className={styles.icon} aria-hidden="true">{skill.icon}</div>
                  <h3>{skill.title}</h3>
                  <p>{skill.description}</p>
                  {skill.items.length > 0 && (
                    <div className="chips">
                      {skill.items.slice(0, MAX_CHIPS).map(item => <span key={item.name}>{item.name}</span>)}
                      {extra > 0 && <span className="more" aria-label={`and ${extra} more`}>+{extra}</span>}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
