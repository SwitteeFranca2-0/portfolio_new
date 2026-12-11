export const dynamic = 'force-dynamic'
import type { Metadata } from 'next'
import { ProjectModel } from '@/lib/models/ProjectModel'
import { categoryColor } from '@/components/projects/categoryColor'
import ProjectsClient, { type CardProject } from './ProjectsClient'

export const metadata: Metadata = {
  title: 'Projects',
  description: 'A full collection of software projects, automation workflows, and scripts built by Franca Uvere.',
}

interface Props { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }

export default async function ProjectsPage({ searchParams }: Props) {
  const [projects, categories, sp] = await Promise.all([
    ProjectModel.findAll(),
    ProjectModel.getCategories(),
    searchParams,
  ])
  const catIds = categories.map((c) => c.id)
  const cards: CardProject[] = projects.map((p) => ({
    slug: p.slug,
    title: p.title,
    type: p.type,
    category: p.category,
    color: categoryColor(p.category, catIds),
    year: p.year,
    description: p.description,
    imageUrl: p.imageUrl ?? null,
    stack: p.stack,
  }))
  const cats = [{ id: 'all', label: 'All' }, ...categories.map((c) => ({ id: c.id, label: c.label }))]
  const q = typeof sp.cat === 'string' ? sp.cat : ''
  const initial = cats.some((c) => c.id === q) ? q : 'all'

  return <ProjectsClient projects={cards} categories={cats} initialCat={initial} />
}
