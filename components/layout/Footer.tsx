export default function Footer({ location, role }: { location?: string | null; role?: string | null }) {
  return (
    <footer className="foot">
      <p><span className="foot-dot" aria-hidden="true" />Available for work{location ? ` · ${location}` : ''}</p>
      <p>© {new Date().getFullYear()} Franca Uvere</p>
      <p>{role || 'Full-Stack & Backend Engineer'}</p>
    </footer>
  )
}
