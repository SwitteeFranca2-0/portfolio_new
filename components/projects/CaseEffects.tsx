'use client'
import { useEffect, useRef, useState } from 'react'
import { Motion, reducedMotion } from '@/lib/motion'
import type { CaseHeading } from './caseBody'

/* Reading-progress line + hero cover drift. Also makes every case study open at the top. */
export function CaseScroll({ heroId, className }: { heroId: string; className: string }) {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
    const onShow = (e: PageTransitionEvent) => { if (e.persisted && !window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' }) }
    window.addEventListener('pageshow', onShow)
    const hero = document.getElementById(heroId)
    const job = Motion.add(null, () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      Motion.put(bar.current, 'transform', `scaleX(${(h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(4)})`)
      if (hero && !reducedMotion()) Motion.put(hero, '--hs', Math.min(1, window.scrollY / hero.offsetHeight).toFixed(3))
      return false
    })
    return () => { Motion.remove(job); window.removeEventListener('pageshow', onShow) }
  }, [heroId])
  return <div ref={bar} className={className} aria-hidden="true" />
}

/* "On this page": highlights the section being read, smooth-scrolls on click. */
export function CaseToc({ headings, className, onClassName }: { headings: CaseHeading[]; className: string; onClassName: string }) {
  const [cur, setCur] = useState(-1)
  const curRef = useRef(-1)
  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id))
    const job = Motion.add(null, () => {
      let c = -1
      els.forEach((el, i) => { if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) c = i })
      if (c !== curRef.current) { curRef.current = c; setCur(c) }
      return false
    })
    return () => Motion.remove(job)
  }, [headings])

  return (
    <ul className={className}>
      {headings.map((h, i) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            className={i === cur ? onClassName : undefined}
            onClick={(e) => {
              e.preventDefault()
              document.getElementById(h.id)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
            }}
          >
            <span>{h.n}</span>{h.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

/* Hero cover: a very wide image (a workflow diagram) is shown whole. */
export function CaseCover({ src, className, fitClassName }: { src: string; className: string; fitClassName: string }) {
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
    <div className={`${className} ${fit ? fitClassName : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src={src} alt="" />
    </div>
  )
}
