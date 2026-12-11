import Link from 'next/link'
import styles from '../Projects.module.css'
import type { BookItem } from './types'

export const pad = (n: number) => (n < 10 ? '0' : '') + n

// Cover plate: the project's image, or (no image) its stack drawn as a pipeline,
// in the spirit of the prototype's decorative plates.
export function Plate({ p }: { p: BookItem }) {
  const steps = p.stack.slice(0, 4)
  return (
    <div className={styles.plate}>
      <div className={styles.plateCap}>
        <span>{p.cap}</span>
        <span>{p.year}</span>
      </div>
      <div className={`${styles.plateArt} ${p.image ? styles.hasImg : ''}`}>
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt="" decoding="async" />
        ) : steps.length > 0 ? (
          <div className={styles.pipe} aria-hidden="true">
            {steps.map((s, i) => (
              <PipeStep key={`${s}-${i}`} label={s} arrow={i > 0} />
            ))}
          </div>
        ) : (
          <div className={styles.mono} aria-hidden="true">{p.title.charAt(0)}</div>
        )}
      </div>
    </div>
  )
}

function PipeStep({ label, arrow }: { label: string; arrow: boolean }) {
  return (
    <>
      {arrow && <div className={styles.arrow}>↓</div>}
      <div>{label}</div>
    </>
  )
}

export function PageText({ p, i, n }: { p: BookItem; i: number; n: number }) {
  return (
    <>
      <div className={styles.text}>
        <div className={styles.num}>{pad(i + 1)}</div>
        <div className={styles.kind} style={{ color: p.color }}>{p.kind}</div>
        <h3>{p.title}</h3>
        <p>{p.description}</p>
        {p.outcome && <div className={styles.outcome}>{p.outcome}</div>}
        {p.stack.length > 0 && (
          <div className={`chips ${styles.chips}`}>
            {p.stack.map((s, k) => <span key={`${s}-${k}`}>{s}</span>)}
          </div>
        )}
        <div className={styles.foot}>
          <span className={styles.links}>
            <Link href={`/projects/${p.slug}`}>Case study ↗</Link>
            {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">Live ↗</a>}
            {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noopener noreferrer">Code ↗</a>}
          </span>
          <span className={styles.folio}>p. {i + 1} of {n}</span>
        </div>
      </div>
      <span className={styles.corner} />
    </>
  )
}
