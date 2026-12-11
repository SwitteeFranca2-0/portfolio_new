export const dynamic = 'force-dynamic'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Fragment } from 'react'
import { ProjectModel } from '@/lib/models/ProjectModel'
import MediaGallery from '@/components/projects/MediaGallery'
import RichText from '@/components/ui/RichText'
import { CaseCover, CaseScroll, CaseToc } from '@/components/projects/CaseEffects'
import { prepareCaseBody, splitTitle } from '@/components/projects/caseBody'
import { categoryColor } from '@/components/projects/categoryColor'
import styles from './page.module.css'

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await ProjectModel.findBySlug(slug)
  if (!project) return {}
  return {
    title: project.title,
    description: project.description,
    openGraph: {
      title: `${project.title} | Franca Uvere`,
      description: project.description,
      images: project.imageUrl
        ? [{ url: project.imageUrl, width: 1200, height: 630 }]
        : [{ url: '/api/og?title=' + encodeURIComponent(project.title) }],
    },
  }
}

const pad = (n: number) => (n < 10 ? '0' : '') + n

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
)
const Back = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
)

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params
  const project = await ProjectModel.findBySlug(slug)
  if (!project) notFound()

  const [allProjects, categories] = await Promise.all([ProjectModel.findAll(), ProjectModel.getCategories()])
  const catIds = categories.map((c) => c.id)
  const idx = allProjects.findIndex((p) => p.slug === slug)
  const next = allProjects.length > 1 ? allProjects[(idx + 1) % allProjects.length] : null

  const color = categoryColor(project.category, catIds)
  const { main, sub } = splitTitle(project.title)
  const { html, headings } = prepareCaseBody(project.body, project.description)
  const [kind, builtFor] = project.type.split('·').map((s) => s.trim())
  const a = project.automation
  const links = [
    project.liveUrl ? { href: project.liveUrl, label: 'View live' } : null,
    project.repoUrl ? { href: project.repoUrl, label: 'Source code' } : null,
  ].filter((l): l is { href: string; label: string } => !!l)

  const runCells = a ? ([
    ['Tool', a.tool, false],
    ['Trigger', a.trigger, false],
    ['Nodes', a.workflowNodes != null ? String(a.workflowNodes) : '', true],
    ['Time saved', a.timeSaved ?? '', /^~?\d/.test(a.timeSaved ?? '')],
  ] as [string, string, boolean][]).filter((c) => c[1]) : []

  return (
    <main className={styles.main}>
      <CaseScroll heroId="cs-hero" className={styles.progress} />

      <header id="cs-hero" className={styles.hero} style={{ '--c': color } as React.CSSProperties}>
        {project.imageUrl ? (
          <CaseCover src={project.imageUrl} className={styles.cover} fitClassName={styles.fit} />
        ) : (
          <div className={styles.cover}><span className={styles.phLetter} aria-hidden="true">{project.title[0]}</span></div>
        )}
        <div className="wrap">
          <Link className={styles.back} href="/projects"><Back /> All projects</Link>
          <p className={styles.csType}>{project.type} · {project.year}</p>
          <h1 className={styles.title}>
            <span className={styles.ln} style={{ '--n': 0 } as React.CSSProperties}><span>{main}</span></span>
            {sub && <span className={`${styles.ln} ${styles.sub}`} style={{ '--n': 1 } as React.CSSProperties}><span>{sub}</span></span>}
          </h1>
          <p className={styles.lead}>{project.description}</p>
        </div>
      </header>

      <div className="wrap">
        <div className={styles.facts}>
          <div className={styles.fact}><small>Category</small><b>{kind}</b></div>
          <div className={styles.fact}><small>Built for</small><b>{builtFor || '—'}</b></div>
          <div className={styles.fact}><small>Year</small><b>{project.year}</b></div>
          {a?.status ? (
            <div className={styles.fact}><small>Status</small><b><span className={`${styles.status} ${a.status === 'active' ? '' : styles.statusWip}`}>{a.status.replace(/-/g, ' ')}</span></b></div>
          ) : (
            <div className={styles.fact}><small>Stack</small><b>{project.stack.length} technologies</b></div>
          )}
          <div className={styles.factLinks}>
            {links.length ? links.map((l, i) => (
              <a key={l.href} className={`${styles.btn} ${i === 0 ? styles.primary : ''}`} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            )) : (
              <span className={styles.private}><small>Links</small><b>Private build</b></span>
            )}
          </div>
        </div>
      </div>

      <div className="wrap">
        <section className={styles.story}>
          <div className={styles.storyMain}>
            {project.outcome && <div className={`${styles.outcome} rv`}><p>{project.outcome}</p></div>}
            {a && (
              <div className={`${styles.run} rv`}>
                <div className={styles.secH}><small>AUTOMATION</small><h2>How it runs</h2></div>
                <div className={styles.runGrid}>
                  {runCells.map(([label, value, big]) => (
                    <div key={label} className={styles.runCell}><small>{label}</small><b className={big ? styles.big : undefined}>{value}</b></div>
                  ))}
                </div>
                {a.integrations.length > 0 && (
                  <div className={styles.flow} aria-label="Integrations">
                    {a.integrations.map((x, i) => (
                      <Fragment key={x + i}>
                        {i > 0 && <i aria-hidden="true" />}<span>{x}</span>
                      </Fragment>
                    ))}
                  </div>
                )}
              </div>
            )}
            <article className={`${styles.article} rv`}>
              <RichText html={html} />
            </article>
          </div>
          <aside className={`${styles.side} rv`} style={{ '--k': 1 } as React.CSSProperties}>
            {headings.length > 0 && (
              <div className={`${styles.sideBox} ${styles.tocBox}`}>
                <small>On this page</small>
                <CaseToc headings={headings} className={styles.toc} onClassName={styles.on} />
              </div>
            )}
            {project.stack.length > 0 && (
              <div className={styles.sideBox}>
                <small>Stack</small>
                <div className="chips">{project.stack.map((s) => <span key={s}>{s}</span>)}</div>
              </div>
            )}
          </aside>
        </section>

        {project.features.length > 0 && (
          <section className={styles.feats}>
            <div className={`${styles.secH} rv`}><small>{pad(project.features.length)}</small><h2>Key features</h2></div>
            <div className={styles.featGrid}>
              {project.features.map((f, i) => (
                <div key={i} className={`${styles.feat} rv`} style={{ '--k': i % 3 } as React.CSSProperties}>
                  <b>{pad(i + 1)}</b><p>{f}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {project.media.length > 0 && (
          <section className={`${styles.gal} rv`} aria-label="Gallery">
            <div className={styles.secH}><small>{pad(project.media.length)}</small><h2>Gallery</h2></div>
            <MediaGallery media={project.media} title={project.title} />
          </section>
        )}
      </div>

      {next && (
        <Link className={styles.next} href={`/projects/${next.slug}`} style={{ '--c': categoryColor(next.category, catIds) } as React.CSSProperties}>
          <div className={styles.nextBg}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {next.imageUrl && <img src={next.imageUrl} alt="" loading="lazy" />}
          </div>
          <div className="wrap">
            <div>
              <small>Next project</small>
              <h2>{next.title.replace(/\s*[:(].*$/, '')}</h2>
              <p>{next.type} · {next.year}</p>
            </div>
            <span className={styles.nextGo} aria-hidden="true"><Arrow /></span>
          </div>
        </Link>
      )}
      <div className={styles.browse}><Link href="/projects">Browse all projects ↗</Link></div>
    </main>
  )
}
