// Server-side preparation of a project's rich-text body for the case study:
// plain-text bodies become paragraphs, every <h3> gets an id and a two-digit
// number, and the headings are returned for the "On this page" list.

export type CaseHeading = { id: string; label: string; n: string }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
const pad = (n: number) => (n < 10 ? '0' : '') + n

function decode(s: string) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}

export function prepareCaseBody(body: string | undefined, fallback: string): { html: string; headings: CaseHeading[] } {
  let html = (body ?? '').trim()
  if (!html) html = `<p>${esc(fallback)}</p>`
  else if (!/<[a-z][\s\S]*>/i.test(html)) {
    html = html.split(/\n\s*\n/).map((para) => `<p>${esc(para.trim()).replace(/\n/g, '<br>')}</p>`).join('')
  }

  const headings: CaseHeading[] = []
  html = html.replace(/<h3(\s[^>]*)?>([\s\S]*?)<\/h3>/gi, (_m, attrs: string | undefined, inner: string) => {
    const i = headings.length + 1
    const id = `sec-${i}`
    const label = decode(inner.replace(/<[^>]+>/g, '')).trim()
    headings.push({ id, label, n: pad(i) })
    const rest = (attrs ?? '').replace(/\sid=("[^"]*"|'[^']*'|\S+)/i, '')
    return `<h3 id="${id}"${rest}><small>${pad(i)}</small>${inner}</h3>`
  })
  return { html, headings }
}

/* title: split "Main: subtitle" or "Main (subtitle)" so long names stay readable */
export function splitTitle(title: string): { main: string; sub: string } {
  const m = title.match(/^(.*?)(?::\s+|\s+\()(.+?)\)?$/)
  return m ? { main: m[1], sub: m[2] } : { main: title, sub: '' }
}
