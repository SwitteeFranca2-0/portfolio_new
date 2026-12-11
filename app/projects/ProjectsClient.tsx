'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Motion, reducedMotion } from '@/lib/motion'
import styles from './projects.module.css'

export type CardProject = {
  slug: string
  title: string
  type: string
  category: string
  color: string
  year: number
  description: string
  imageUrl: string | null
  stack: string[]
}

type Category = { id: string; label: string }

type Props = {
  projects: CardProject[]
  categories: Category[]
  initialCat: string
}

const PAGE = 9
const PIN_QUERY = '(min-width: 901px) and (min-height: 600px)'
const EASE = 'cubic-bezier(.2,.7,.2,1)'
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)'

function subscribeMQ(cb: () => void) {
  const qs = [window.matchMedia(PIN_QUERY), window.matchMedia(REDUCE_QUERY)]
  qs.forEach((q) => q.addEventListener('change', cb))
  return () => qs.forEach((q) => q.removeEventListener('change', cb))
}
/* 0 = server render, 1 = normal, 2 = pinned, 3 = reduced motion */
function mqSnapshot() {
  if (window.matchMedia(REDUCE_QUERY).matches) return 3
  return window.matchMedia(PIN_QUERY).matches ? 2 : 1
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" />
  </svg>
)

/* very wide images (workflow diagrams) are shown whole instead of cropped */
function Shot({ src, title, year }: { src: string | null; title: string; year: number }) {
  const ref = useRef<HTMLImageElement>(null)
  const [fit, setFit] = useState(false)
  useEffect(() => {
    const img = ref.current
    if (!img) return
    const check = () => { if (img.naturalHeight && img.naturalWidth / img.naturalHeight > 2.1) setFit(true) }
    if (img.complete) check()
    else img.addEventListener('load', check)
    return () => img.removeEventListener('load', check)
  }, [src])
  return (
    <div className={`${styles.shot} ${fit ? styles.fit : ''}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={src} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className={styles.phLetter} aria-hidden="true">{title[0]}</span>
      )}
      <span className={styles.yr}>{year}</span>
    </div>
  )
}

export default function ProjectsClient({ projects, categories, initialCat }: Props) {
  const [active, setActive] = useState(initialCat)
  const [showAll, setShowAll] = useState(false)
  // reveal state per card: undefined = waiting, number = revealed (stagger index), -1 = shown without entrance
  const [revealed, setRevealed] = useState<Record<string, number>>({})
  const mode = useSyncExternalStore(subscribeMQ, mqSnapshot, () => 0)
  const pinned = mode === 2
  const reduce = mode === 3
  const ready = mode !== 0

  const browseRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const frameInRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const cardRefs = useRef(new Map<string, HTMLAnchorElement>())
  const flipRef = useRef<Map<string, DOMRect> | null>(null)
  const focusRef = useRef<string | null>(null)
  const st = useRef({ pinned: false, travel: 0, y: 0 })
  const revealedRef = useRef(revealed)
  useEffect(() => { revealedRef.current = revealed }, [revealed])

  /* the list for the active tab, with the newest project that has a screenshot leading it */
  const { list, feat } = useMemo(() => {
    const base = projects.filter((p) => active === 'all' || p.category === active)
    let best: CardProject | null = null
    for (const p of base) if (p.imageUrl && (!best || p.year > best.year)) best = p
    return { list: best ? [best, ...base.filter((p) => p !== best)] : base, feat: best?.slug ?? null }
  }, [projects, active])
  const all = showAll || pinned
  const shown = all ? list : list.slice(0, PAGE)

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: projects.length }
    for (const p of projects) m[p.category] = (m[p.category] ?? 0) + 1
    return m
  }, [projects])

  const movePill = useCallback(() => {
    const t = tabsRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    const pill = pillRef.current
    if (!t || !pill) return
    pill.style.width = t.offsetWidth + 'px'
    pill.style.transform = `translateX(${t.offsetLeft}px)`
  }, [])

  /* pinned frame: the section is as tall as one screen plus the distance the cards travel */
  const layout = useCallback(() => {
    const browse = browseRef.current, grid = gridRef.current, frameIn = frameInRef.current
    if (!browse || !grid || !frameIn) return
    if (!st.current.pinned) { browse.style.height = ''; grid.style.transform = ''; return }
    st.current.travel = Math.max(0, grid.offsetHeight - frameIn.clientHeight)
    browse.style.height = (window.innerHeight + st.current.travel) + 'px'
    Motion.wake()
  }, [])


  /* scroll-linked frame: page scroll moves the grid inside the frame */
  useEffect(() => {
    const browse = browseRef.current
    const job = Motion.add(browse, () => {
      const s = st.current
      if (!s.pinned || !browse) return false
      const t = s.travel ? Math.min(s.travel, Math.max(0, -browse.getBoundingClientRect().top)) : 0
      s.y += (t - s.y) * 0.2
      if (Math.abs(t - s.y) < 0.3) s.y = t
      Motion.put(gridRef.current, 'transform', `translate3d(0,${(-s.y).toFixed(1)}px,0)`)
      Motion.put(railRef.current, 'transform', `scaleY(${(s.travel ? s.y / s.travel : 1).toFixed(4)})`)
      return s.y !== t
    })
    const onResize = () => { layout(); movePill() }
    window.addEventListener('resize', onResize)
    document.fonts?.ready.then(onResize)
    const ro = 'ResizeObserver' in window && gridRef.current ? new ResizeObserver(() => layout()) : null
    if (ro && gridRef.current) ro.observe(gridRef.current)
    return () => { Motion.remove(job); window.removeEventListener('resize', onResize); ro?.disconnect() }
  }, [layout, movePill])

  /* after every render: pill, frame size, FLIP glide of the cards */
  useLayoutEffect(() => {
    st.current.pinned = pinned
    movePill()
    if (!pinned) { Motion.put(gridRef.current, 'transform', ''); Motion.put(railRef.current, 'transform', 'scaleY(0)') }
    layout()
    const before = flipRef.current
    flipRef.current = null
    if (focusRef.current) { cardRefs.current.get(focusRef.current)?.focus({ preventScroll: true }); focusRef.current = null }
    if (!before || reducedMotion()) return
    shown.forEach((p, i) => {
      const c = cardRefs.current.get(p.slug)
      if (!c || !c.animate) return
      const b = before.get(p.slug), a = c.getBoundingClientRect()
      if (b && a.width && a.height) {
        c.animate([
          { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width},${b.height / a.height})`, transformOrigin: '0 0' },
          { transform: 'none', transformOrigin: '0 0' },
        ], { duration: 550, easing: EASE })
      } else {
        c.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }],
          { duration: 500, delay: 60 + i * 40, easing: EASE, fill: 'backwards' })
      }
    })
  })

  /* reveal on scroll */
  useEffect(() => {
    if (!ready || reduce || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver((es) => {
      let k = 0
      const add: Record<string, number> = {}
      for (const e of es) {
        if (!e.isIntersecting) continue
        const slug = (e.target as HTMLElement).dataset.slug
        if (slug) add[slug] = k++
        io.unobserve(e.target)
      }
      if (k) setRevealed((r) => { const n = { ...r }; for (const s in add) n[s] ??= add[s]; return n })
    }, { rootMargin: '0px 0px -8% 0px' })
    cardRefs.current.forEach((el, slug) => { if (revealedRef.current[slug] === undefined) io.observe(el) })
    return () => io.disconnect()
  }, [ready, reduce, projects, shown.length, active])

  function captureFlip() {
    const m = new Map<string, DOMRect>()
    cardRefs.current.forEach((el, slug) => m.set(slug, el.getBoundingClientRect()))
    flipRef.current = m
    // every card on screen after a filter change is shown at once (the glide is its entrance)
    setRevealed((r) => { const n = { ...r }; for (const p of projects) n[p.slug] ??= -1; return n })
  }

  function selectCat(id: string) {
    if (id === active) return
    const browse = browseRef.current
    /* the frame starts again from its first card */
    if (st.current.pinned && browse && (browse.getBoundingClientRect().top < -1 || st.current.y > 0)) {
      window.scrollTo({ top: browse.getBoundingClientRect().top + window.scrollY, behavior: 'instant' })
      st.current.y = 0
      Motion.put(gridRef.current, 'transform', 'translate3d(0,0px,0)')
    }
    captureFlip()
    setActive(id)
    setShowAll(false)
    const u = new URL(window.location.href)
    if (id === 'all') u.searchParams.delete('cat'); else u.searchParams.set('cat', id)
    window.history.replaceState(window.history.state, '', u)
  }

  function more() {
    captureFlip()
    focusRef.current = list[PAGE]?.slug ?? null
    setShowAll(true)
  }

  function glow(e: React.PointerEvent<HTMLDivElement>) {
    const c = (e.target as HTMLElement).closest<HTMLElement>('a[data-slug]')
    if (!c) return
    const r = c.getBoundingClientRect()
    c.style.setProperty('--gx', `${e.clientX - r.left}px`)
    c.style.setProperty('--gy', `${e.clientY - r.top}px`)
  }

  return (
    <main className={styles.main}>
      <header className={`page-h wrap ${styles.ph}`}>
        <p className="eyebrow">Work</p>
        <div className={styles.phRow}>
          <div>
            <h1><span><i>All</i></span><span><i>Projects</i></span></h1>
            <p className="lede">A full collection of things I&apos;ve built: client work, personal projects and experiments, from backends to AI agents.</p>
          </div>
          <div className={styles.phCount} aria-live="polite">
            <b>{list.length}</b>
            <small>{list.length === 1 ? 'project' : 'projects'}</small>
          </div>
        </div>
      </header>

      <section ref={browseRef} className={`${styles.browse} ${pinned ? styles.pinned : ''}`} aria-label="Projects">
        <div className={styles.browsePin}>
          <div className={`wrap ${styles.browseWrap}`}>
            <div className={styles.tabsBar}>
              <div ref={tabsRef} className={styles.tabs} role="group" aria-label="Filter by category">
                <span ref={pillRef} className={styles.tabPill} aria-hidden="true" />
                {categories.map((c) => (
                  <button key={c.id} type="button" className={styles.tab} aria-pressed={active === c.id} onClick={() => selectCat(c.id)}>
                    {c.label} <sup>{counts[c.id] ?? 0}</sup>
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.frame}>
              <div ref={frameInRef} className={styles.frameIn}>
                <div ref={gridRef} className={styles.grid} onPointerMove={glow}>
                  {shown.map((p) => {
                    const r = revealed[p.slug]
                    const cls = [styles.card, p.slug === feat ? styles.feat : '', r === undefined ? (reduce || (ready && !('IntersectionObserver' in window)) ? '' : styles.wait) : r >= 0 ? styles.in : ''].join(' ')
                    const chips = p.stack.slice(0, 3)
                    return (
                      <Link
                        key={p.slug}
                        href={`/projects/${p.slug}`}
                        className={cls}
                        data-slug={p.slug}
                        style={{ '--c': p.color, '--k': r && r > 0 ? r : 0 } as React.CSSProperties}
                        ref={(el) => { if (el) cardRefs.current.set(p.slug, el); else cardRefs.current.delete(p.slug) }}
                      >
                        <Shot src={p.imageUrl} title={p.title} year={p.year} />
                        <div className={styles.body}>
                          <p className={styles.type}>{p.type}</p>
                          <h2>{p.title}</h2>
                          <p className={styles.desc}>{p.description}</p>
                          <div className={styles.footRow}>
                            <div className="chips">
                              {chips.map((s) => <span key={s}>{s}</span>)}
                              {p.stack.length > 3 && <span className="more">+{p.stack.length - 3}</span>}
                            </div>
                            <span className={styles.go} aria-hidden="true"><Arrow /></span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
                {list.length === 0 && <p className={styles.empty}>No projects in this category yet.</p>}
                {!all && list.length > PAGE && (
                  <div className={styles.moreRow}>
                    <button type="button" className={styles.moreBtn} onClick={more}>
                      Show all {list.length} <span aria-hidden="true">↓</span>
                    </button>
                  </div>
                )}
              </div>
              <div className={styles.rail} aria-hidden="true"><i ref={railRef} /></div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.ctaBand}>
        <div className="wrap">
          <h3>Have something<br /><span>in mind?</span></h3>
          <Link className={styles.ctaGo} href="/contact">Get in touch <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </main>
  )
}
