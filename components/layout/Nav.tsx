'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type NavBio = { name: string; resumeUrl?: string | null; photoUrl?: string | null; typedRole?: string | null }

// One list drives the desktop nav and the phone menu.
const PAGES = [
  { href: '/', label: 'Home' },
  { href: '/skills', label: 'Skills' },
  { href: '/projects', label: 'Projects' },
  { href: '/experience', label: 'Experience' },
  { href: '/contact', label: 'Contact' },
]

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
      <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function isOn(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/')
}

export default function Nav({ bio }: { bio: NavBio }) {
  const pathname = usePathname() ?? '/'
  const [first, ...rest] = bio.name.split(' ')
  const last = rest.join(' ')
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)
  const pillRef = useRef<HTMLLIElement>(null)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)

  // glass background after a little scroll (home waits until the hero copy has gone)
  useEffect(() => {
    const at = pathname === '/' ? window.innerHeight * 0.35 : 24
    const onScroll = () => setSolid(window.scrollY > at)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  // the teal pill slides under the current page's link
  const movePill = useCallback(() => {
    const pill = pillRef.current, list = listRef.current
    if (!pill || !list) return
    const a = list.querySelector<HTMLAnchorElement>('a[aria-current="page"]')
    if (!a || !a.offsetWidth) { pill.style.opacity = '0'; return }
    pill.style.opacity = '1'
    pill.style.width = a.offsetWidth + 'px'
    pill.style.transform = `translateX(${a.offsetLeft}px)`
  }, [])
  useLayoutEffect(movePill, [pathname, movePill])
  useEffect(() => {
    window.addEventListener('resize', movePill)
    document.fonts?.ready.then(movePill)
    return () => window.removeEventListener('resize', movePill)
  }, [movePill])

  // phone menu: lock scroll, Escape closes, focus stays inside
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.style.overflow = 'hidden'
    const t = setTimeout(() => drawerRef.current?.querySelector<HTMLElement>('a')?.focus(), 50)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); burgerRef.current?.focus(); return }
      if (e.key !== 'Tab' || !drawerRef.current || !burgerRef.current) return
      const f: HTMLElement[] = [burgerRef.current, ...drawerRef.current.querySelectorAll<HTMLElement>('a')]
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() }
    }
    const mq = window.matchMedia('(min-width: 901px)')
    const onWide = (m: MediaQueryListEvent) => { if (m.matches) setOpen(false) }
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onWide)
    return () => {
      clearTimeout(t)
      root.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onWide)
    }
  }, [open])

  const resume = bio.resumeUrl ?? undefined
  const photo = bio.photoUrl ? { ['--photo' as string]: `url("${bio.photoUrl}")` } : undefined

  return (
    <>
      <Link className="dock" href="/" aria-label={`${bio.name}, home`}>
        <span className="dock-avatar" aria-hidden="true" style={photo} />
        <span className="dock-text">
          <span className="dock-name">{first} <em>{last}</em></span>
          <span className="dock-role">{bio.typedRole?.split('·')[0].trim() || 'Software engineer'}</span>
        </span>
      </Link>

      <nav className={`nav${solid ? ' solid' : ''}`} id="main-nav" aria-label="Main">
        <ul className="nav-links" ref={listRef}>
          <li className="nav-pill" role="presentation" aria-hidden="true" ref={pillRef} />
          {PAGES.map(p => {
            const on = isOn(pathname, p.href)
            return (
              <li key={p.href}>
                <Link href={p.href} className={on ? 'on' : undefined} aria-current={on ? 'page' : undefined}>{p.label}</Link>
              </li>
            )
          })}
        </ul>
        {resume && <a className="nav-cta" href={resume} target="_blank" rel="noopener noreferrer">Resume <Arrow /></a>}
        <button
          ref={burgerRef}
          type="button"
          className="nav-burger"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="drawer"
          onClick={() => setOpen(o => !o)}
        ><i /><i /><i /></button>
      </nav>

      {/* outside <nav>: the nav's backdrop-filter would otherwise clip this fixed overlay */}
      <div
        className={`drawer${open ? ' open' : ''}`}
        id="drawer"
        ref={drawerRef}
        aria-hidden={!open}
        inert={!open}
        onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
      >
        {PAGES.map((p, i) => {
          const on = isOn(pathname, p.href)
          return (
            <Link key={p.href} className={`dl${on ? ' on' : ''}`} href={p.href} aria-current={on ? 'page' : undefined}
              style={{ ['--n' as string]: i }} onClick={() => setOpen(false)}>
              <small>0{i + 1}</small>{p.label}
            </Link>
          )
        })}
        {resume && <a className="nav-cta" href={resume} target="_blank" rel="noopener noreferrer">Resume <Arrow /></a>}
      </div>
    </>
  )
}
