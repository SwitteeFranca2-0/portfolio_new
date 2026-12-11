'use client'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Motion, reducedMotion } from '@/lib/motion'
import s from './Contact.module.css'

type Props = {
  bio: { location: string; availability: string; responseTime: string }
  contact: {
    email: string; github?: string | null; linkedin?: string | null
    instagram?: string | null; whatsapp?: string | null; formEnabled?: boolean
  }
}

type SendState = 'idle' | 'sending' | 'sent'
type Field = 'name' | 'email' | 'message'

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const delay = (d: number) => ({ '--d': d }) as CSSProperties

export default function Contact({ bio, contact }: Props) {
  const secRef = useRef<HTMLElement>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [invalid, setInvalid] = useState<Record<Field, boolean>>({ name: false, email: false, message: false })
  const [sendState, setSendState] = useState<SendState>('idle')
  const [error, setError] = useState('')

  // lead-in: pieces fade up as the section scrolls into view (0 at the bottom edge, 1 when two-thirds up)
  useEffect(() => {
    const sec = secRef.current
    if (!sec || reducedMotion()) return
    let ce = 0
    const job = Motion.add(sec, () => {
      const t = clamp((1 - sec.getBoundingClientRect().top / innerHeight) / 0.66, 0, 1)
      ce += (t - ce) * 0.12
      if (Math.abs(t - ce) < 0.0005) ce = t
      Motion.put(sec, '--ce', ce.toFixed(4))
      return ce !== t
    })
    return () => { Motion.remove(job); sec.style.removeProperty('--ce') }
  }, [])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const bad: Record<Field, boolean> = {
      name: !name.trim(),
      email: !EMAIL_RE.test(email.trim()),
      message: !message.trim(),
    }
    setInvalid(bad)
    const missing = [bad.name && 'your name', bad.email && 'a valid email', bad.message && 'a message'].filter(Boolean)
    if (missing.length) { setError(`Please add ${missing.join(', ')}.`); return }

    setSendState('sending')
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), subject: 'Landing page enquiry', message: message.trim() }),
      })
      if (res.ok) { setSendState('sent'); return }
      const data: { error?: string } = await res.json().catch(() => ({}))
      setError(data.error ?? 'Something went wrong — please try again.')
    } catch {
      setError('Something went wrong — please try again.')
    }
    setSendState('idle')
  }

  const socials = [
    ['GitHub', contact.github],
    ['LinkedIn', contact.linkedin],
    ['Instagram', contact.instagram],
    ['WhatsApp', contact.whatsapp],
  ].filter((x): x is [string, string] => !!x[1])

  const details = [
    ['Location', bio.location],
    ['Availability', bio.availability],
    ['Response', bio.responseTime],
  ].filter(([, v]) => !!v)

  const formEnabled = contact.formEnabled !== false

  return (
    <section ref={secRef} className={s.lt} id="contact" aria-labelledby="lt-title">
      <div className={s['lt-stick']}>
        <div className={s['lt-portal']}>
          <div className={s['lt-content']}>
            <p className={`${s['lt-eyebrow']} ${s['lt-in']}`} style={delay(0)}>04 — Let&apos;s Talk</p>
            <h2 className={s['lt-headline']} id="lt-title">
              <span className={s['lt-line']} style={delay(0.06)}>GOT A</span>
              <span className={`${s['lt-line']} ${s['lt-outline']}`} style={delay(0.13)}>PROJECT?</span>
            </h2>
            <p className={`${s['lt-sub']} ${s['lt-in']}`} style={delay(0.2)}>
              Open to full-time roles and freelance collaborations. Let&apos;s build something together.
            </p>
            {contact.email && (
              <a className={`${s['lt-email']} ${s['lt-in']}`} style={delay(0.26)} href={`mailto:${contact.email}`}>{contact.email}</a>
            )}
            {details.length > 0 && (
              <div className={`${s['lt-details']} ${s['lt-in']}`} style={delay(0.32)}>
                {details.map(([label, val]) => (
                  <div key={label} className={s['lt-detail']}>
                    <p className={s['lt-label']}>{label}</p>
                    <p className={s['lt-val']}>{val}</p>
                  </div>
                ))}
              </div>
            )}
            {socials.length > 0 && (
              <div className={`${s['lt-socials']} ${s['lt-in']}`} style={delay(0.38)}>
                {socials.map(([label, href]) => (
                  <a key={label} className={s['lt-soc']} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                ))}
              </div>
            )}

            {formEnabled && (sendState === 'sent' ? (
              <p className={s['lt-success']} role="status"><span>✓</span> Message sent — I&apos;ll be in touch.</p>
            ) : (
              <form className={`${s['lt-form']} ${s['lt-in']}`} style={delay(0.44)} onSubmit={handleSubmit} noValidate>
                <input
                  className={s['lt-input']} type="text" placeholder="Name" aria-label="Name" autoComplete="name" required
                  value={name} onChange={e => setName(e.target.value)} aria-invalid={invalid.name}
                />
                <input
                  className={s['lt-input']} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required
                  value={email} onChange={e => setEmail(e.target.value)} aria-invalid={invalid.email}
                />
                <textarea
                  className={`${s['lt-input']} ${s['lt-textarea']}`} rows={4} placeholder="Message" aria-label="Message" required
                  value={message} onChange={e => setMessage(e.target.value)} aria-invalid={invalid.message}
                />
                <p className={s['lt-error']} role="alert">{error}</p>
                <button className={s['lt-btn']} type="submit" disabled={sendState === 'sending'}>
                  {sendState === 'sending' ? 'Sending…' : 'Send →'}
                </button>
              </form>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
