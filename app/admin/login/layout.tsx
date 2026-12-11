export const dynamic = 'force-dynamic'

// The admin sidebar/topbar layout lives in app/admin/(panel)/layout.tsx, so the
// sign-in screen renders on its own, full screen.
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
