import Book from './projects/Book'
import Stack from './projects/Stack'
import type { BookItem, HomeProject } from './projects/types'

const KIND_COLORS = ['var(--acc3)', 'var(--acc2)', '#B9A3E0']
const MAX_PAGES = 4

// Which projects open the book: those the admin ticked for the homepage, in
// order. Falls back to the featured one(s), then the first few, if none are ticked.
function pick(projects: HomeProject[]): HomeProject[] {
  const visible = projects.filter(p => !p.hidden).sort((a, b) => a.order - b.order)
  const home = visible.filter(p => p.showOnHomepage)
  if (home.length) return home
  const featured = visible.filter(p => p.featured)
  const rest = visible.filter(p => !p.featured)
  return [...featured, ...rest].slice(0, MAX_PAGES)
}

function toItem(p: HomeProject, i: number): BookItem {
  const media = p.media?.find(m => m.type === 'image')
  const image = p.imageUrl || media?.url
  const cover = p.imageUrl ? p.media?.find(m => m.url === p.imageUrl) : media
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    kind: p.type,
    color: KIND_COLORS[i % KIND_COLORS.length],
    description: p.description,
    outcome: p.outcome,
    stack: p.stack,
    liveUrl: p.liveUrl && p.liveUrl !== '#' ? p.liveUrl : undefined,
    repoUrl: p.repoUrl && p.repoUrl !== '#' ? p.repoUrl : undefined,
    image,
    cap: cover?.caption || p.category || p.type,
    year: p.year,
  }
}

export default function Projects({ projects }: { projects: HomeProject[] }) {
  const items = pick(projects).map(toItem)
  if (!items.length) return null
  return (
    <>
      <Book items={items} />
      <Stack items={items} />
    </>
  )
}
