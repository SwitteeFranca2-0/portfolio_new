'use client'
import { usePathname } from 'next/navigation'
import Nav from './Nav'
import Footer from './Footer'
import Cursor from './Cursor'
import BackToTop from './BackToTop'
import ScrollReveal from '@/components/ui/ScrollReveal'
import GlobalBackground from '@/components/three/GlobalBackground'

export type ShellBio = {
  name: string
  resumeUrl?: string | null
  photoUrl?: string | null
  typedRole?: string | null
  location?: string | null
  backgroundStyle?: string | null
}

export default function PublicShell({ children, bio }: { children: React.ReactNode; bio: ShellBio }) {
  const pathname = usePathname()

  // Admin pages have their own layout — no portfolio chrome
  if (pathname?.startsWith('/admin')) return <>{children}</>

  return (
    <div className="site">
      <GlobalBackground style={bio.backgroundStyle ?? 'space'} />
      <div className="vignette" aria-hidden="true" />
      <Cursor />
      <Nav bio={bio} />
      <ScrollReveal>{children}</ScrollReveal>
      <Footer location={bio.location} />
      <BackToTop />
    </div>
  )
}
