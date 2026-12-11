'use client'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { reducedMotion } from '@/lib/motion'
import styles from './MediaGallery.module.css'

type ProjectMedia = { type: 'image' | 'video'; url: string; caption?: string }

const noop = () => () => {}
const pad = (n: number) => (n < 10 ? '0' : '') + n
const isFile = (url: string) => /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(url)

const Chevron = ({ dir }: { dir: 'l' | 'r' }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d={dir === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="1.7" />
  </svg>
)

function Video({ url, className }: { url: string; className?: string }) {
  return isFile(url)
    ? <video className={className} src={url} controls playsInline preload="metadata" />
    : <iframe className={className} src={url} title="Project video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
}

export default function MediaGallery({ media, title }: { media: ProjectMedia[]; title: string }) {
  const n = media.length
  const [gi, setGi] = useState(0)      // selected item
  const [vi, setVi] = useState(0)      // item currently drawn in the viewer (lags during the fade)
  const [out, setOut] = useState(false)
  const [open, setOpen] = useState(false)
  const mounted = useSyncExternalStore(noop, () => true, () => false)
  const lbRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const timer = useRef<number | undefined>(undefined)
  const sx = useRef<number | null>(null)

  const alt = (i: number) => media[i]?.caption ?? `${title}, ${media[i]?.type === 'video' ? 'video' : 'screenshot'} ${i + 1}`

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const show = useCallback((i: number, scrollThumb = true) => {
    const k = ((i % n) + n) % n
    setGi(k)
    window.clearTimeout(timer.current)
    const reduce = reducedMotion()
    if (reduce) setVi(k)
    else {
      setOut(true)
      timer.current = window.setTimeout(() => { setVi(k); setOut(false) }, 180)
    }
    if (scrollThumb) thumbRefs.current[k]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [n])

  const openLb = () => {
    if (media[gi]?.type === 'video') return
    lastFocus.current = document.activeElement as HTMLElement | null
    setOpen(true)
  }
  const closeLb = useCallback(() => {
    setOpen(false)
    lastFocus.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    document.documentElement.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLb()
      else if (e.key === 'ArrowRight') show(gi + 1)
      else if (e.key === 'ArrowLeft') show(gi - 1)
      else if (e.key === 'Tab' && lbRef.current) {
        const f = Array.from(lbRef.current.querySelectorAll<HTMLElement>('button, iframe, video'))
        const k = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1]?.focus() }
        else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0]?.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.documentElement.style.overflow = '' }
  }, [open, gi, show, closeLb])

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { sx.current = e.touches[0].clientX },
    onTouchEnd: (e: React.TouchEvent) => {
      if (sx.current == null) return
      const dx = e.changedTouches[0].clientX - sx.current
      sx.current = null
      if (Math.abs(dx) > 50) show(gi + (dx < 0 ? 1 : -1))
    },
  }

  if (!n) return null
  const cur = media[vi]
  const sel = media[gi]

  return (
    <>
      <div
        className={`${styles.viewer} ${cur.type === 'video' ? styles.isVideo : ''}`}
        role={cur.type === 'video' ? undefined : 'button'}
        tabIndex={0}
        aria-label={cur.type === 'video' ? 'Project video' : 'Open image full screen'}
        onClick={openLb}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb() }
          else if (e.key === 'ArrowRight') show(gi + 1)
          else if (e.key === 'ArrowLeft') show(gi - 1)
        }}
        {...swipe}
      >
        {cur.type === 'video'
          ? <Video url={cur.url} className={`${styles.media} ${out ? styles.out : ''}`} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img className={`${styles.media} ${out ? styles.out : ''}`} src={cur.url} alt={alt(vi)} />}
        {n > 1 && (
          <>
            <button type="button" className={`${styles.vBtn} ${styles.vPrev}`} aria-label="Previous" onClick={(e) => { e.stopPropagation(); show(gi - 1) }}><Chevron dir="l" /></button>
            <button type="button" className={`${styles.vBtn} ${styles.vNext}`} aria-label="Next" onClick={(e) => { e.stopPropagation(); show(gi + 1) }}><Chevron dir="r" /></button>
          </>
        )}
      </div>
      <div className={styles.vMeta}>
        <p className={styles.vCap}>{sel.caption ?? ''}</p>
        <span className={styles.vCount}>{pad(gi + 1)} / {pad(n)}</span>
      </div>
      {n > 1 && (
        <div className={styles.thumbs}>
          {media.map((m, i) => (
            <button
              key={i}
              ref={(el) => { thumbRefs.current[i] = el }}
              type="button"
              className={styles.thumb}
              aria-current={i === gi ? 'true' : 'false'}
              aria-label={`Show ${alt(i)}`}
              onClick={() => show(i, false)}
            >
              {m.type === 'video'
                ? <span className={styles.play} aria-hidden="true">▶</span>
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={m.url} alt="" loading="lazy" />}
            </button>
          ))}
        </div>
      )}

      {mounted && createPortal(
        <div
          ref={lbRef}
          className={`${styles.lightbox} ${open ? styles.open : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          aria-hidden={!open}
          onClick={(e) => { if (e.target === e.currentTarget) closeLb() }}
          {...swipe}
        >
          {open && (sel.type === 'video'
            ? <Video url={sel.url} className={styles.lbMedia} />
            // eslint-disable-next-line @next/next/no-img-element
            : <img className={styles.lbMedia} src={sel.url} alt={alt(gi)} />)}
          <p className={styles.vCap}>{sel.caption ? `${sel.caption}  ·  ` : ''}{gi + 1} / {n}</p>
          <button ref={closeRef} type="button" className={`${styles.vBtn} ${styles.close}`} aria-label="Close" tabIndex={open ? 0 : -1} onClick={closeLb}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
          </button>
          {n > 1 && (
            <>
              <button type="button" className={`${styles.vBtn} ${styles.vPrev}`} aria-label="Previous image" tabIndex={open ? 0 : -1} onClick={() => show(gi - 1)}><Chevron dir="l" /></button>
              <button type="button" className={`${styles.vBtn} ${styles.vNext}`} aria-label="Next image" tabIndex={open ? 0 : -1} onClick={() => show(gi + 1)}><Chevron dir="r" /></button>
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  )
}
