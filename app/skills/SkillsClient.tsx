'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Motion, reducedMotion } from '@/lib/motion'
import styles from './skills.module.css'

export type SkillArea = {
  id: number
  icon: string
  title: string
  description: string
  proficiency: 'expert' | 'proficient' | 'familiar'
  yearsExp: number | null
  items: { name: string; highlight: boolean }[]
}

const LEVEL: Record<SkillArea['proficiency'], { label: string; fill: number }> = {
  expert:     { label: 'Expert',     fill: 1 },
  proficient: { label: 'Proficient', fill: 0.72 },
  familiar:   { label: 'Familiar',   fill: 0.45 },
}

const pad = (n: number) => (n < 10 ? '0' : '') + n
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function SkillsClient({ areas }: { areas: SkillArea[] }) {
  const statsRef = useRef<HTMLDivElement>(null)
  const panelsRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef<HTMLUListElement>(null)

  // Stats are computed from the data, so they stay right as skills change.
  const techs = areas.reduce((n, s) => n + s.items.length, 0)
  const experts = areas.filter(s => s.proficiency === 'expert').length
  const years = areas.reduce((m, s) => Math.max(m, s.yearsExp ?? 0), 0)
  const stats: [number, string, string][] = [
    [areas.length, '', 'Skill areas'],
    [techs, '+', 'Technologies'],
    [experts, '', 'Expert level'],
    [years, '+', 'Years experience'],
  ]

  const ids = areas.map(s => slug(s.title) || `area-${s.id}`)

  // Count the stats up once they are on screen.
  useEffect(() => {
    const el = statsRef.current
    if (!el || reducedMotion() || !('IntersectionObserver' in window)) return
    const cnts = Array.from(el.querySelectorAll<HTMLElement>('[data-to]'))
    cnts.forEach(c => { c.textContent = '0' })
    const raf: number[] = []
    const io = new IntersectionObserver(es => {
      if (!es[0]?.isIntersecting) return
      io.disconnect()
      cnts.forEach((c, k) => {
        const to = Number(c.dataset.to)
        const t0 = performance.now()
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / 1100)
          c.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 3))))
          if (t < 1) raf[k] = requestAnimationFrame(step)
        }
        raf[k] = requestAnimationFrame(step)
      })
    })
    io.observe(el)
    return () => {
      io.disconnect()
      raf.forEach(id => cancelAnimationFrame(id))
      cnts.forEach(c => { c.textContent = c.dataset.to ?? '' })
    }
  }, [])

  // Pointer glow + tilt on the panels.
  useEffect(() => {
    const host = panelsRef.current
    if (!host) return
    const onMove = (e: PointerEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLElement>(`.${styles.area}`)
      if (!a) return
      const r = a.getBoundingClientRect()
      a.style.setProperty('--gx', `${e.clientX - r.left}px`)
      a.style.setProperty('--gy', `${e.clientY - r.top}px`)
      if (reducedMotion() || e.pointerType === 'touch' || !a.classList.contains('in')) return
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      a.style.transition = 'transform .12s ease-out, border-color .35s'
      a.style.transform = `perspective(1200px) rotateY(${(x * 6).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg) scale(1.01)`
    }
    const onOut = (e: PointerEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLElement>(`.${styles.area}`)
      if (!a || (e.relatedTarget instanceof Node && a.contains(e.relatedTarget))) return
      a.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1), border-color .35s'
      a.style.transform = ''
    }
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerout', onOut)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerout', onOut)
    }
  }, [])

  // Index: highlight the area in view (and keep the phone pill row scrolled to it).
  useEffect(() => {
    const host = panelsRef.current
    const list = indexRef.current
    if (!host || !list) return
    const panels = Array.from(host.children) as HTMLElement[]
    const links = Array.from(list.querySelectorAll('a'))
    let cur = -1
    const job = Motion.add(null, () => {
      let k = 0
      panels.forEach((a, i) => { if (a.getBoundingClientRect().top < innerHeight * 0.4) k = i })
      if (k !== cur) {
        cur = k
        links.forEach((l, i) => l.classList.toggle(styles.on, i === k))
        const on = links[k]
        if (on && list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: on.offsetLeft - (list.clientWidth - on.offsetWidth) / 2, behavior: reducedMotion() ? 'auto' : 'smooth' })
        }
      }
      return false
    })
    return () => Motion.remove(job)
  }, [areas.length])

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <>
      <section className={`wrap ${styles.summary}`} aria-label="Summary">
        <div className={`${styles.stats} rv`} ref={statsRef}>
          {stats.map(([value, suffix, label]) => (
            <div className={styles.stat} key={label}>
              <b><span data-to={value}>{value}</span>{suffix && <em>{suffix}</em>}</b>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <div className={`${styles.legend} rv`} style={{ '--k': 1 } as React.CSSProperties}>
          <span className={styles.ex}><i />Expert</span>
          <span className={styles.pr}><i />Proficient</span>
          <span><i className={styles.hi} />Core tools I reach for first</span>
        </div>
      </section>

      <section className={`wrap ${styles.areas}`} aria-label="Skill areas">
        <nav aria-label="Skill areas">
          <ul className={styles.index} ref={indexRef}>
            {areas.map((s, i) => (
              <li key={s.id}>
                <a href={`#${ids[i]}`} onClick={e => jump(e, ids[i])}>
                  <small>{pad(i + 1)}</small>{s.title}
                  <span className={`${styles.lv} ${s.proficiency === 'expert' ? styles.ex : ''}`} title={LEVEL[s.proficiency].label} />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.panels} ref={panelsRef}>
          {areas.map((s, i) => {
            const lv = LEVEL[s.proficiency] ?? LEVEL.familiar
            const ex = s.proficiency === 'expert'
            return (
              <article
                key={s.id}
                id={ids[i]}
                className={`${styles.area} ${ex ? styles.ex : ''} rv`}
                style={{ '--lv': lv.fill } as React.CSSProperties}
              >
                <span className={styles.areaNum} aria-hidden="true">{pad(i + 1)}</span>
                <div className={styles.areaTop}>
                  <span className={styles.areaIcon} aria-hidden="true">{s.icon}</span>
                  <h2>{s.title}</h2>
                  <div className={styles.level}>
                    <div className={styles.levelRow}>
                      <b>{lv.label}</b>
                      {s.yearsExp != null && <span>{s.yearsExp} yr{s.yearsExp === 1 ? '' : 's'}</span>}
                    </div>
                    <div className={styles.meter} aria-hidden="true"><i /></div>
                  </div>
                </div>
                {s.description && <p className={styles.desc}>{s.description}</p>}
                <div className={styles.techs}>
                  {s.items.map((t, j) => (
                    <span key={`${t.name}-${j}`} className={t.highlight ? styles.hi : undefined} style={{ '--j': j } as React.CSSProperties}>
                      {t.name}
                    </span>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className={`wrap ${styles.ctaWrap}`}>
        <div className={`${styles.ctaRow} rv`}>
          <h3>See it<br /><span>in action</span></h3>
          <div className={styles.ctaLinks}>
            <Link className={`${styles.btn} ${styles.primary}`} href="/projects">View projects <span aria-hidden="true">→</span></Link>
            <Link className={styles.btn} href="/contact">Get in touch</Link>
          </div>
        </div>
      </section>
    </>
  )
}
