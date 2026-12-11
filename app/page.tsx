export const dynamic = 'force-dynamic'
import * as DemoData from '@/lib/data'
import { BioModel }           from '@/lib/models/BioModel'
import { ContactModel }       from '@/lib/models/ContactModel'
import { SkillModel }         from '@/lib/models/SkillModel'
import { ProjectModel }       from '@/lib/models/ProjectModel'
import { ExperienceModel }    from '@/lib/models/ExperienceModel'
import { EducationModel }     from '@/lib/models/EducationModel'
import { TestimonialModel }   from '@/lib/models/TestimonialModel'
import { CertificationModel } from '@/lib/models/CertificationModel'
import { ServiceModel }       from '@/lib/models/ServiceModel'
import { StatModel }          from '@/lib/models/StatModel'

const BIO_FALLBACK     = { name: 'Portfolio', headline: '', tagline: '', typedRole: '', location: '', availability: '', responseTime: '', photoUrl: null, resumeUrl: null, backgroundStyle: 'laptop', demoMode: false }
const CONTACT_FALLBACK = { email: '', github: null, linkedin: null, instagram: null, whatsapp: null }

import Hero              from '@/components/home/Hero'
import Stats             from '@/components/home/Stats'
import Skills            from '@/components/home/Skills'
import Services          from '@/components/home/Services'
import Projects          from '@/components/home/Projects'
import Experience        from '@/components/home/Experience'
import Education         from '@/components/home/Education'
import Certifications    from '@/components/home/Certifications'
import Testimonials      from '@/components/home/Testimonials'
import Contact           from '@/components/home/Contact'
import SectionDivider     from '@/components/ui/SectionDivider'

export default async function Home() {
  // Start the content queries straight away, alongside the bio (each database
  // round trip costs ~0.3s); demo mode simply ignores them.
  const live = Promise.all([
    ContactModel.get(),
    SkillModel.findAll(),
    ProjectModel.findAll(),
    ExperienceModel.findHomepage(),
    SkillModel.findHeroItems(),
    EducationModel.findAll(),
    TestimonialModel.findFeatured(),
    CertificationModel.findAll(),
    ServiceModel.findAll(),
    StatModel.findAll(),
  ])
  live.catch(() => {})   // demo mode never awaits it

  const bioRaw = await BioModel.get().catch(() => null)
  const bio    = bioRaw ?? BIO_FALLBACK

  // If demo mode is on, serve lib/data.ts placeholder content
  if (bio.demoMode) {
    const demoContact = DemoData.contact
    const demoBio     = { ...DemoData.bio, backgroundStyle: bio.backgroundStyle ?? 'particles', demoMode: true }

    return (
      <>
        <main style={{ position: 'relative', zIndex: 1 }}>
          <Hero bio={demoBio} techBadges={DemoData.marqueeItems} />
          <Stats stats={[]} />
          <Skills skills={DemoData.skills} />
          <Services services={[]} />
          <Projects projects={DemoData.projects} />
          <Experience experiences={DemoData.experiences} />
          <Education education={[]} />
          <Certifications certifications={[]} />
          <Testimonials testimonials={[]} />
          <Contact bio={demoBio} contact={demoContact} />
        </main>
      </>
    )
  }

  // Live mode — content from the database
  const [
    contactRaw, skills, projects, experiences, marqueeItems,
    education, testimonials, certifications, services, stats,
  ] = await live
  const contact = contactRaw ?? CONTACT_FALLBACK

  return (
    <>
      <main style={{ position: 'relative', zIndex: 1 }}>
        <Hero bio={bio} techBadges={marqueeItems} />
        <Stats stats={stats} />
        <Skills skills={skills} />
        <Services services={services} />
        <Projects projects={projects} />
        <Experience experiences={experiences} />
        <Education education={education} />
        {certifications.length > 0 && <SectionDivider />}
        <Certifications certifications={certifications} />
        {testimonials.length > 0 && <SectionDivider />}
        <Testimonials testimonials={testimonials} />
        <SectionDivider />
        <Contact bio={bio} contact={contact} />
      </main>
    </>
  )
}
