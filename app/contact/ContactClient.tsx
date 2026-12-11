'use client'
import { useEffect, useRef, useState } from 'react'
import styles from './contact.module.css'

export type ContactDetails = {
  email: string
  location: string
  availability: string
  responseTime: string
  github: string | null
  linkedin: string | null
  instagram: string | null
  whatsapp: string | null
  formEnabled: boolean
}

type Field = 'name' | 'email' | 'subject' | 'message'
type FormState = Record<Field, string>
type SubmitState = 'idle' | 'sending' | 'sent'

const EMPTY: FormState = { name: '', email: '', subject: '', message: '' }
const TOPICS = ['Freelance project', 'Full-time role', 'AI / automation build', 'Just saying hi']
const MAX = 2000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REQUIRED: [Field, string][] = [['name', 'your name'], ['email', 'a valid email'], ['message', 'a message']]

const Arrow = ({ size = 20, width = 1.7 }: { size?: number; width?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth={width} />
  </svg>
)

/** A short handle for the social row, taken from the profile URL. */
function handle(url: string, at = false): string {
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean).pop() ?? ''
    return seg ? `${at ? '@' : ''}${decodeURIComponent(seg)}` : ''
  } catch {
    return ''
  }
}

/** City for the clock label: "Lagos, Nigeria" → "Lagos". */
const city = (location: string) => location.split(',')[0]?.trim() || 'Lagos'

export default function ContactClient({ contact }: { contact: ContactDetails }) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [topic, setTopic] = useState<string | null>(null)
  const [bad, setBad] = useState<Partial<Record<Field, boolean>>>({})
  const [error, setError] = useState('')
  const [status, setStatus] = useState<SubmitState>('idle')
  const [copy, setCopy] = useState<'idle' | 'done' | 'fail' | 'none'>('idle')
  const [clock, setClock] = useState('--:--')
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const againRef = useRef<HTMLButtonElement>(null)
  const copyTimer = useRef<number | undefined>(undefined)

  // Live clock in Lagos (rendered client-side only, so server and client agree).
  useEffect(() => {
    let fmt: Intl.DateTimeFormat | null = null
    try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }) } catch { fmt = null }
    const tick = () => { if (fmt) setClock(fmt.format(new Date())) }
    tick()
    const id = window.setInterval(tick, 15000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  useEffect(() => { if (status === 'sent') againRef.current?.focus() }, [status])

  const copyEmail = () => {
    if (!navigator.clipboard) { setCopy('none'); return }
    navigator.clipboard.writeText(contact.email).then(() => {
      setCopy('done')
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopy('idle'), 1800)
    }, () => setCopy('fail'))
  }

  const pickTopic = (t: string) => {
    const on = topic !== t
    setTopic(on ? t : null)
    setForm(f => ({ ...f, subject: on ? t : '' }))
  }

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const name = e.target.name as Field
    setForm(f => ({ ...f, [name]: e.target.value }))
    if (bad[name]) setBad(b => ({ ...b, [name]: false }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    const nextBad: Partial<Record<Field, boolean>> = {}
    const missing: string[] = []
    let firstBad: Field | null = null
    for (const [f, label] of REQUIRED) {
      const v = form[f].trim()
      const isBad = !v || (f === 'email' && !EMAIL_RE.test(v))
      nextBad[f] = isBad
      if (isBad) { missing.push(label); firstBad = firstBad ?? f }
    }
    setBad(nextBad)
    if (firstBad) {
      setError(`Please add ${missing.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`)
      const focusRef = { name: nameRef, email: emailRef, message: messageRef, subject: null }[firstBad]
      focusRef?.current?.focus()
      return
    }
    setError('')
    setStatus('sending')
    const payload = {
      name:    form.name.trim(),
      email:   form.email.trim(),
      // The API needs a subject; the form treats it as optional.
      subject: form.subject.trim() || topic || `Message from ${form.name.trim()}`,
      message: form.message.trim(),
    }
    try {
      const res = await fetch('/api/contact', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })
      if (res.ok) {
        setStatus('sent')
      } else {
        const data: { error?: string } = await res.json().catch(() => ({}))
        setError(data.error ?? 'Something went wrong — please try again.')
        setStatus('idle')
      }
    } catch {
      setError('Something went wrong — please try again.')
      setStatus('idle')
    }
  }

  const again = () => {
    setForm(EMPTY); setTopic(null); setBad({}); setError(''); setStatus('idle')
    window.setTimeout(() => nameRef.current?.focus(), 0)
  }

  const socials = [
    { label: 'GitHub',    url: contact.github,    meta: contact.github ? handle(contact.github) : '' },
    { label: 'LinkedIn',  url: contact.linkedin,  meta: contact.linkedin ? handle(contact.linkedin) : '' },
    { label: 'Instagram', url: contact.instagram, meta: contact.instagram ? handle(contact.instagram, true) : '' },
    { label: 'WhatsApp',  url: contact.whatsapp,  meta: 'Chat directly' },
  ].filter((s): s is { label: string; url: string; meta: string } => !!s.url)

  const copyLabel = { idle: 'Copy email', done: 'Copied ✓', fail: 'Press ⌘C', none: 'Copy unavailable' }[copy]
  const fieldClass = (f: Field) => `${styles.f} ${bad[f] ? styles.bad : ''}`
  const sending = status === 'sending'

  return (
    <section className={`wrap ${styles.ct}`}>
      <div className={styles.reach}>
        {contact.email && (
          <div className="rv">
            <a className={styles.mail} href={`mailto:${contact.email}`}>{contact.email}</a>
            <div className={styles.mailRow}>
              <button type="button" className={`${styles.mini} ${copy === 'done' ? styles.done : ''}`} onClick={copyEmail}>
                <span aria-live="polite">{copyLabel}</span>
              </button>
              <a className={styles.mini} href={`mailto:${contact.email}`}>Open mail app ↗</a>
            </div>
          </div>
        )}

        <div className={`${styles.live} rv`} style={{ '--k': 1 } as React.CSSProperties}>
          <div><small>Time in {city(contact.location)}</small><span className={styles.clock} suppressHydrationWarning>{clock}</span></div>
          {contact.availability && <div><small>Availability</small><b className={styles.open}>{contact.availability}</b></div>}
        </div>

        {(contact.location || contact.responseTime) && (
          <ul className={`${styles.details} rv`} style={{ '--k': 2 } as React.CSSProperties}>
            {contact.location && <li><span>Location</span>{contact.location}</li>}
            {contact.responseTime && <li><span>Response</span>{contact.responseTime}</li>}
          </ul>
        )}

        {socials.length > 0 && (
          <div className={`${styles.socials} rv`} style={{ '--k': 3 } as React.CSSProperties}>
            <small>Elsewhere</small>
            {socials.map(s => (
              <a key={s.label} className={styles.soc} href={s.url} target="_blank" rel="noopener noreferrer">
                {s.label}{s.meta && <span>{s.meta}</span>}<Arrow />
              </a>
            ))}
          </div>
        )}
      </div>

      {contact.formEnabled ? (
        <form className={`${styles.form} rv`} noValidate onSubmit={onSubmit} style={{ '--k': 1 } as React.CSSProperties}>
          <h2>Send a message</h2>
          <p>What&apos;s it about?</p>
          <div className={styles.topics} role="group" aria-label="Topic">
            {TOPICS.map(t => (
              <button key={t} type="button" className={styles.topic} aria-pressed={topic === t} onClick={() => pickTopic(t)}>{t}</button>
            ))}
          </div>
          <div className={styles.row2}>
            <div className={fieldClass('name')}>
              <input ref={nameRef} id="f-name" name="name" type="text" autoComplete="name" placeholder=" " required
                value={form.name} onChange={onChange} aria-invalid={!!bad.name} />
              <label htmlFor="f-name">Your name</label>
            </div>
            <div className={fieldClass('email')}>
              <input ref={emailRef} id="f-email" name="email" type="email" autoComplete="email" placeholder=" " required
                value={form.email} onChange={onChange} aria-invalid={!!bad.email} />
              <label htmlFor="f-email">Your email</label>
            </div>
          </div>
          <div className={fieldClass('subject')}>
            <input id="f-subject" name="subject" type="text" placeholder=" " value={form.subject} onChange={onChange} />
            <label htmlFor="f-subject">Subject</label>
          </div>
          <div className={fieldClass('message')}>
            <textarea ref={messageRef} id="f-msg" name="message" maxLength={MAX} placeholder=" " required
              value={form.message} onChange={onChange} aria-invalid={!!bad.message} />
            <label htmlFor="f-msg">Tell me about your project or idea</label>
            <span className={styles.count}>{form.message.length} / {MAX}</span>
          </div>
          <p className={styles.err} role="alert">{error}</p>
          <div className={styles.sendRow}>
            <button type="submit" className={styles.send} disabled={sending} aria-busy={sending}>
              {sending ? 'Sending…' : 'Send message'} <Arrow size={16} width={1.8} />
            </button>
            {contact.responseTime && <small>I usually reply {contact.responseTime.charAt(0).toLowerCase() + contact.responseTime.slice(1)}.</small>}
          </div>
          <div className={`${styles.sent} ${status === 'sent' ? styles.show : ''}`} aria-live="polite" aria-hidden={status !== 'sent'}>
            <span className={styles.tick} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </span>
            <h3>Message sent</h3>
            <p>Thanks{form.name.trim() ? `, ${form.name.trim().split(/\s+/)[0]}` : ''}. Your message is in my inbox{contact.responseTime ? ` and I'll reply ${contact.responseTime.charAt(0).toLowerCase() + contact.responseTime.slice(1)}` : ''}.</p>
            <button type="button" ref={againRef} className={styles.mini} onClick={again} tabIndex={status === 'sent' ? 0 : -1}>Write another</button>
          </div>
        </form>
      ) : (
        <div className={`${styles.form} ${styles.off} rv`} style={{ '--k': 1 } as React.CSSProperties}>
          <h2>Send a message</h2>
          <p>The contact form is switched off for now. Email is the fastest way to reach me.</p>
          {contact.email && (
            <a className={styles.send} href={`mailto:${contact.email}`}>Email me <Arrow size={16} width={1.8} /></a>
          )}
        </div>
      )}
    </section>
  )
}
