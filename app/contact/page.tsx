export const dynamic = 'force-dynamic'
import type { Metadata } from 'next'
import { BioModel }     from '@/lib/models/BioModel'
import { ContactModel } from '@/lib/models/ContactModel'
import ContactClient from './ContactClient'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with Franca Uvere — open to full-time roles, freelance collaborations, and automation projects.',
}

export default async function ContactPage() {
  const [bio, contact] = await Promise.all([BioModel.get(), ContactModel.get()])
  // The Contact record owns these fields; Bio's copies are a fallback for older data.
  const details = {
    email:        contact?.email ?? '',
    location:     contact?.location || bio?.location || '',
    availability: contact?.availability || bio?.availability || '',
    responseTime: contact?.responseTime || bio?.responseTime || '',
    github:       contact?.github ?? null,
    linkedin:     contact?.linkedin ?? null,
    instagram:    contact?.instagram ?? null,
    whatsapp:     contact?.whatsapp ?? null,
    formEnabled:  contact?.formEnabled ?? true,
  }

  return (
    <main>
      <header className="page-h wrap">
        <p className="eyebrow">Get in touch</p>
        <h1><span><i>Got a</i></span><span><i>Project?</i></span></h1>
        <p className="lede">Open to full-time roles and freelance collaborations. Tell me what you&apos;re building and I&apos;ll get back to you.</p>
      </header>
      <ContactClient contact={details} />
    </main>
  )
}
