export const dynamic = 'force-dynamic'
import type { Metadata } from 'next'
import { ExperienceModel } from '@/lib/models/ExperienceModel'
import { BioModel } from '@/lib/models/BioModel'
import ExperienceClient, { type Role } from './ExperienceClient'
import styles from './experience.module.css'

export const metadata: Metadata = {
  title: 'Experience',
  description: 'Full work history — roles, companies, and the technologies used along the way.',
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** "Feb 2026" / "2023" / "February 2026" → months since year 0 (null if unparseable). */
function parseDate(s: string | undefined): number | null {
  const m = s?.trim().match(/^(?:([A-Za-z]+)\.?\s+)?(\d{4})$/)
  if (!m) return null
  const month = m[1] ? MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) : 0
  return Number(m[2]) * 12 + Math.max(0, month)
}

const isPresent = (end: string | undefined) => !end || /present|current|now/i.test(end)

/** Plain-text descriptions become a single bullet; Tiptap HTML is kept as-is (minus empty paragraphs). */
function toPoints(desc: string): string {
  const clean = desc.replace(/<p>\s*<\/p>/g, '').trim()
  if (!clean) return ''
  if (/<[a-z][\s\S]*>/i.test(clean)) return clean
  const esc = clean.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return `<ul><li>${esc}</li></ul>`
}

export default async function ExperiencePage() {
  const [experiences, bio] = await Promise.all([ExperienceModel.findAll(), BioModel.get()])

  // Newest first: roles still running lead, then by start date. The admin `order`
  // only breaks ties, since a timeline has to read chronologically.
  const roles: Role[] = experiences
    .map(e => {
      const now = isPresent(e.endDate)
      const start = parseDate(e.startDate)
      const m = e.role.match(/^(.*?)\s*\((.+)\)$/)
      return {
        id:        e.id,
        company:   e.company,
        title:     m ? m[1] : e.role,
        sub:       m ? m[2] : null,
        period:    `${e.startDate} — ${now ? 'Present' : e.endDate}`,
        year:      start != null ? String(Math.floor(start / 12)) : e.startDate,
        now,
        start:     start ?? -1,
        order:     e.order,
        points:    toPoints(e.description),
        tags:      e.tags.map(t => t.name),
      }
    })
    .sort((a, b) => (Number(b.now) - Number(a.now)) || (b.start - a.start) || (a.order - b.order))

  const starts = roles.map(r => r.start).filter(s => s >= 0)
  const facts: [string, string][] = [
    [String(roles.length), 'Roles'],
    [String(roles.filter(r => r.now).length), 'Current'],
  ]
  if (starts.length) facts.push([String(Math.floor(Math.min(...starts) / 12)), 'Since'])

  return (
    <main>
      <header className="page-h wrap">
        <p className="eyebrow">Background</p>
        <div className={styles.hRow}>
          <div>
            <h1><span><i>Work</i></span><span><i>Experience</i></span></h1>
            <p className="lede">The full history: roles, companies, and what I built along the way.</p>
          </div>
          {roles.length > 0 && (
            <div className={styles.facts}>
              {facts.map(([v, label]) => <div key={label}><b>{v}</b><small>{label}</small></div>)}
            </div>
          )}
        </div>
      </header>
      <ExperienceClient roles={roles} resumeUrl={bio?.resumeUrl ?? null} />
    </main>
  )
}
