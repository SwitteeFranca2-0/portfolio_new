'use client'
import { useEffect, useRef } from 'react'
import { Motion, reducedMotion } from '@/lib/motion'
import { SkillsBand, type BandItem } from './Marquee'
import styles from './Hero.module.css'

type BioProps = {
  name: string
  headline: string
  tagline: string
  typedRole: string
  location: string
  availability: string
  responseTime: string
  photoUrl?: string | null
  resumeUrl?: string | null
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const ease = (t: number) => t * t * (3 - 2 * t)

/* Where the docked avatar's circle sits inside the photo. The dock avatar (app/site.css) draws
   the photo with `background-size: cover; background-position: 50% 15%` in a circle, which for
   a 3:4 portrait is a circle as wide as the photo centred 41.25% down. The morph lands the
   photo exactly there so the hand-over to the dock is invisible. */
const HEAD_X = 0.5, HEAD_Y = 0.4125, HEAD_D = 1

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–' }

/** First sentence of the rich-text tagline, as plain text (the hero has room for one line of pitch). */
function leadSentence(html: string) {
  const firstPara = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? html
  const text = firstPara
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e: string) =>
      e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim()
  const m = text.match(/^.*?[.!?](?=\s|$)/)
  return m ? m[0] : text
}

export default function Hero({ bio, techBadges }: { bio: BioProps; techBadges: string[] }) {
  const [firstName, ...rest] = bio.name.trim().split(/\s+/)
  const lastName = rest.join(' ')
  const initials = bio.name.split(/\s+/).map(n => n[0]).join('')
  const lede = leadSentence(bio.tagline)
  const roles = bio.typedRole.split('·').map(s => s.trim()).filter(Boolean).slice(0, 3)
  const eyebrow = bio.headline || [roles[0], bio.location].filter(Boolean).join(' · ')
  const band: BandItem[] = [
    ...techBadges.map(label => ({ label })),
    ...(bio.availability ? [{ label: bio.availability, highlight: true }] : []),
  ]

  const heroRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const figRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const headRingRef = useRef<HTMLSpanElement>(null)

  /* Hero scene + dock morph. The photo itself becomes the avatar: a circular crop closes in
     while the image shrinks and glides (on a slight arc) into the dock, then hands over to the
     docked avatar at the same size and spot. */
  useEffect(() => {
    const hero = heroRef.current, sticky = stickyRef.current, figEl = figRef.current
    const shade = shadeRef.current, arc = ringRef.current, headRing = headRingRef.current
    if (!hero || !sticky || !figEl || !shade || !arc || !headRing) return
    const figImg = imgRef.current
    const dock = document.querySelector<HTMLElement>('.dock')
    const dockAv = dock?.querySelector<HTMLElement>('.dock-avatar') ?? null
    const dockText = dock?.querySelector<HTMLElement>('.dock-text') ?? null

    // On the homepage the dock starts hidden and transparent; the photo flies into it.
    const dockGlass = (on: boolean) => {
      if (!dock) return
      const v = on ? '' : 'transparent'
      dock.style.backgroundColor = v
      dock.style.borderColor = v
      dock.style.backdropFilter = on ? '' : 'none'
      dock.style.setProperty('-webkit-backdrop-filter', on ? '' : 'none')
      dock.style.pointerEvents = on ? '' : 'none'
    }
    const resetDock = () => {
      if (!dock) return
      dockGlass(true)
      dock.style.opacity = ''
      if (dockAv) dockAv.style.opacity = ''
      if (dockText) { dockText.style.opacity = ''; dockText.style.transform = '' }
    }

    if (reducedMotion()) {
      // no morph: the dock simply shows once the hero is out of view
      const showDock = () => {
        if (!dock) return
        const on = hero.getBoundingClientRect().bottom < 0
        dock.style.opacity = on ? '1' : '0'
        dockGlass(on)
      }
      addEventListener('scroll', showDock, { passive: true })
      showDock()
      return () => { removeEventListener('scroll', showDock); resetDock() }
    }

    const narrowQ = matchMedia('(max-width: 860px)')

    /* g runs 0 → 1 while the hero is pinned, then 1 → 2 as it scrolls away */
    const sceneFrame = (g: number, mx: number, my: number) => {
      const hp = Math.min(g, 1)
      hero.style.setProperty('--hp', hp.toFixed(4))
      hero.style.setProperty('--mx', mx.toFixed(4))
      hero.style.setProperty('--my', my.toFixed(4))
      const m = ease(clamp((g - 0.75) / 0.85, 0, 1))   // morph: starts late in the pin, lands as the hero scrolls away
      const free = 1 - m
      const W = figEl.offsetWidth, H = figEl.offsetHeight, L = figEl.offsetLeft, T = figEl.offsetTop
      const st = sticky.getBoundingClientRect()
      let tx: number, ty: number, s: number
      if (narrowQ.matches) { tx = -hp * 0.10 * innerWidth; ty = 0; s = 1 + hp * 0.1 }
      else { tx = mx * -12 * free - hp * 0.14 * innerWidth; ty = my * -6 * free - hp * 0.03 * innerHeight; s = 1 + hp * 0.14 }
      // where the scene alone would put the figure (scaled about its bottom centre), in screen px
      const left = st.left + L + W / 2 - W * s / 2 + tx, top = st.top + T + H - H * s + ty
      const hx = left + HEAD_X * W * s, hy = top + HEAD_Y * H * s, hd = HEAD_D * W * s
      const d = dockAv ? dockAv.getBoundingClientRect() : { left: 26, top: 20, width: 44, height: 44 }
      const sm = s * Math.pow(d.width / hd, m)          // scale eases geometrically: no rush at the end
      const cx = hx + (d.left + d.width / 2 - hx) * m
      const cy = hy + (d.top + d.height / 2 - hy) * m - Math.sin(m * Math.PI) * 36
      const nl = cx - HEAD_X * W * sm, nt = cy - HEAD_Y * H * sm
      Motion.put(figEl, 'transformOrigin', '0 0')
      Motion.put(figEl, 'transform', `translate3d(${(nl - st.left - L).toFixed(2)}px,${(nt - st.top - T).toFixed(2)}px,0) scale(${sm.toFixed(5)})`)
      Motion.put(figEl, 'opacity', '1')

      // circle closes in around the head, a little ahead of the move
      const c = ease(clamp(m / 0.5, 0, 1))
      const rBig = Math.hypot(Math.max(HEAD_X, 1 - HEAD_X) * W, Math.max(HEAD_Y, 1 - HEAD_Y) * H)
      const rHead = HEAD_D * W / 2, rr = rBig + (rHead - rBig) * c
      if (figImg) {
        const clip = m > 0 ? `circle(${rr.toFixed(1)}px at ${HEAD_X * 100}% ${HEAD_Y * 100}%)` : 'none'
        Motion.put(figImg, 'clipPath', clip)
        Motion.put(figImg, 'webkitClipPath', clip)
        Motion.put(figImg, '--mk', c.toFixed(3))   // the feathered edge firms up as the crop closes
      }
      Motion.put(headRing, 'width', (2 * rr).toFixed(1) + 'px')
      Motion.put(headRing, 'height', (2 * rr).toFixed(1) + 'px')
      Motion.put(headRing, 'left', (HEAD_X * W - rr).toFixed(1) + 'px')
      Motion.put(headRing, 'top', (HEAD_Y * H - rr).toFixed(1) + 'px')
      Motion.put(headRing, 'borderWidth', (2 / sm).toFixed(2) + 'px')
      Motion.put(headRing, 'opacity', c.toFixed(3))

      Motion.put(shade, 'opacity', (1 - m).toFixed(3))
      Motion.put(arc, 'opacity', (1 - clamp((hp - 0.55) * 5, 0, 1)).toFixed(3))

      const docked = m > 0.998
      Motion.put(figEl, 'visibility', docked ? 'hidden' : 'visible')
      if (dock) {
        Motion.put(dock, 'opacity', m > 0 ? '1' : '0')
        Motion.put(dock, 'backgroundColor', docked ? '' : 'transparent')
        Motion.put(dock, 'borderColor', docked ? '' : 'transparent')
        Motion.put(dock, 'backdropFilter', docked ? '' : 'none')
        Motion.put(dock, '-webkit-backdrop-filter', docked ? '' : 'none')
        Motion.put(dock, 'pointerEvents', docked ? '' : 'none')
      }
      Motion.put(dockAv, 'opacity', docked ? '1' : '0')
      Motion.put(dockText, 'opacity', clamp((m - 0.6) * 2.6, 0, 1).toFixed(3))
      Motion.put(dockText, 'transform', `translate3d(${((1 - m) * -14).toFixed(1)}px,0,0)`)
    }

    let pmx = 0, pmy = 0, pcx = 0, pcy = 0, php = -1
    const onMouse = (e: MouseEvent) => { pmx = e.clientX / innerWidth - 0.5; pmy = e.clientY / innerHeight - 0.5 }
    document.addEventListener('mousemove', onMouse)
    const job = Motion.add([hero, dock], () => {
      pcx += (pmx - pcx) * 0.06; pcy += (pmy - pcy) * 0.06
      if (Math.abs(pmx - pcx) < 0.0005) pcx = pmx
      if (Math.abs(pmy - pcy) < 0.0005) pcy = pmy
      const hr = hero.getBoundingClientRect(), span = hero.offsetHeight - innerHeight
      const pin = span > 0 ? clamp(-hr.top / span, 0, 1) : 0
      const away = clamp((-hr.top - span) / (innerHeight * 0.6), 0, 1)
      const target = pin + away
      if (php < 0) php = target                         // start where the page is (e.g. after reload mid-page)
      php += (target - php) * 0.12
      if (Math.abs(php - target) < 0.0004) php = target
      sceneFrame(php, pcx, pcy)
      return php !== target || pcx !== pmx || pcy !== pmy
    })
    const onResize = () => Motion.wake()
    narrowQ.addEventListener('change', onResize)

    return () => {
      Motion.remove(job)
      document.removeEventListener('mousemove', onMouse)
      narrowQ.removeEventListener('change', onResize)
      resetDock()
      // Motion.put caches values on the element; clear them so a remount starts clean
      for (const el of [dock, dockAv, dockText] as (HTMLElement & { __mc?: unknown } | null)[]) if (el) delete el.__mc
    }
  }, [])

  return (
    <section className={styles.stagehero} id="showcase" ref={heroRef} aria-label="Introduction">
      <div className={styles.sticky} ref={stickyRef}>
        <div className={styles.panes} aria-hidden="true" />
        {firstName && <div className={styles.ghost} aria-hidden="true">{firstName}</div>}
        <div className={styles.figure} ref={figRef}>
          <div className={styles.ring} ref={ringRef} aria-hidden="true"><i className={styles.glow} /><i className={styles.line} /></div>
          {bio.photoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img ref={imgRef} src={bio.photoUrl} alt={bio.name} width={675} height={900} fetchPriority="high" />
            : <div className={styles.initials} aria-hidden="true">{initials}</div>}
          <span className={styles.headRing} ref={headRingRef} aria-hidden="true" />
        </div>
        <div className={styles.shade} ref={shadeRef} aria-hidden="true" />

        <div className={`wrap ${styles.copy}`}>
          {eyebrow && <div className={`eyebrow ${styles.eyebrow}`}>{eyebrow}</div>}
          <h1 className={styles.name}>{firstName}{lastName && <><br /><span>{lastName}</span></>}</h1>
          {lede && <p className={styles.lede}>{lede}</p>}
          <div className={styles.actions}>
            <a className={styles.btnGlow} href="#flip">View projects</a>
            <a className={styles.btnGhost} href="#contact">Get in touch</a>
          </div>
          <div className={styles.cue}><i />Scroll to the work</div>
        </div>

        {roles.length > 0 && (
          <div className={`wrap ${styles.statement}`} aria-hidden="true">
            {roles.map((r, i) => <span key={r} style={{ ['--n' as string]: i }}>{r}</span>)}
          </div>
        )}

        <SkillsBand items={band} />
      </div>
    </section>
  )
}
