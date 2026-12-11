'use client'
import dynamic from 'next/dynamic'

const HeroSceneLaptop    = dynamic(() => import('./HeroSceneLaptop'),    { ssr: false })
const HeroSceneParticles = dynamic(() => import('./HeroSceneParticles'), { ssr: false })
const HeroSceneSpace     = dynamic(() => import('./HeroSceneSpace'),     { ssr: false })

function Scene({ style }: { style: string }) {
  if (style === 'particles') return <HeroSceneParticles />
  if (style === 'space') return <HeroSceneSpace />
  return <HeroSceneLaptop />
}

export default function GlobalBackground({ style = 'laptop' }: { style?: string }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Scene style={style} />
    </div>
  )
}
