'use client'
import { useEffect, useRef } from 'react'
import styles from './Cursor.module.css'

// Teal dot + trailing ring. Grows over links and buttons (delegated, so it
// also works on content rendered after navigation). Mouse/trackpad only.
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cur = dot.current, curR = ring.current
    if (!cur || !curR || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    document.documentElement.classList.add('has-cursor')

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cur.style.left = curR.style.left = e.clientX + 'px'
      cur.style.top = curR.style.top = e.clientY + 'px'
      cur.style.opacity = '1'
      curR.style.opacity = curR.dataset.hover ? '0' : '.35'
    }
    const onOver = (e: PointerEvent) => {
      const hit = (e.target as Element | null)?.closest?.('a, button, [role="button"], label')
      if (hit) { curR.dataset.hover = '1'; cur.style.transform = 'translate(-50%,-50%) scale(3)'; curR.style.opacity = '0' }
      else { delete curR.dataset.hover; cur.style.transform = 'translate(-50%,-50%) scale(1)'; curR.style.opacity = '.35' }
    }
    const onLeave = () => { cur.style.opacity = '0'; curR.style.opacity = '0' }

    document.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <>
      <div ref={dot} className={styles.cur} aria-hidden="true" />
      <div ref={ring} className={styles.curR} aria-hidden="true" />
    </>
  )
}
