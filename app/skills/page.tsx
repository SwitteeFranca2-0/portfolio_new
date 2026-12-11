export const dynamic = 'force-dynamic'
import type { Metadata } from 'next'
import { SkillModel } from '@/lib/models/SkillModel'
import SkillsClient, { type SkillArea } from './SkillsClient'

export const metadata: Metadata = {
  title: 'Skills',
  description: 'Technical skills, technologies, and expertise — frontend, backend, database, DevOps, and automation.',
}

export default async function SkillsPage() {
  const skills = await SkillModel.findAll()
  const areas: SkillArea[] = skills.map(s => ({
    id:          s.id,
    icon:        s.icon,
    title:       s.title,
    description: s.description,
    proficiency: s.proficiency,
    yearsExp:    s.yearsExp ?? null,
    items:       s.items.map(i => ({ name: i.name, highlight: i.highlight })),
  }))

  return (
    <main>
      <header className="page-h wrap">
        <p className="eyebrow">Capabilities</p>
        <h1><span><i>Skills &amp;</i></span><span><i>Expertise</i></span></h1>
        <p className="lede">Technologies and disciplines I work with, from frontend interfaces to backend systems and automation workflows.</p>
      </header>
      <SkillsClient areas={areas} />
    </main>
  )
}
