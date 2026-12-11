'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Adds `.in` to `.rv` (and the older `.reveal`) elements as they scroll into
// view. Watches the DOM so content rendered after navigation or on the client
// is picked up too. Reduced motion → everything shows at once.
const SEL = '.rv:not(.in), .reveal:not(.in)'

export default function ScrollReveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !('IntersectionObserver' in window)) {
      const showAll = () => root.querySelectorAll(SEL).forEach(e => e.classList.add('in'))
      showAll()
      const mo = new MutationObserver(showAll)
      mo.observe(root, { childList: true, subtree: true })
      return () => mo.disconnect()
    }
    // React rewrites className when a component's state changes, which would
    // drop `.in` again; remember what has been shown and put it back
    const shown = new WeakSet<Element>()
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { shown.add(e.target); e.target.classList.add('in'); io.unobserve(e.target) }
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    const watched = new WeakSet<Element>()
    const scan = () => root.querySelectorAll(SEL).forEach(e => {
      if (shown.has(e)) { if (!e.classList.contains('in')) e.classList.add('in') }
      else if (!watched.has(e)) { watched.add(e); io.observe(e) }
    })
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
    return () => { io.disconnect(); mo.disconnect() }
  }, [pathname])

  return <div ref={ref} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</div>
}
