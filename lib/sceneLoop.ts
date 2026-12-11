// Helpers that keep the WebGL backgrounds cheap. The background sits behind
// every page, so whatever it does each frame, every page pays for.

// Page height, measured only when the page actually changes size. Reading
// scrollHeight inside a render loop forces the browser to recalculate styles
// on every frame.
let pageH = 0
let watching = false
function watch() {
  if (watching || typeof window === 'undefined') return
  watching = true
  const measure = () => { pageH = document.documentElement.scrollHeight - window.innerHeight }
  measure()
  window.addEventListener('resize', measure)
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body)
}
export function scrollProgress(): number {
  watch()
  return pageH > 0 ? Math.min(Math.max(window.scrollY / pageH, 0), 1) : 0
}

// Draw at most `fps` times a second. Returns 0 for frames to skip, otherwise
// how many 60fps frames have passed (so per-frame increments keep their speed).
export function frameLimiter(fps = 30) {
  const gap = 1000 / fps
  let last = 0
  return (now: number): number => {
    if (last && now - last < gap - 2) return 0
    const k = last ? Math.min((now - last) / (1000 / 60), 4) : 1
    last = now
    return k
  }
}

// Easing that behaves the same whatever the frame rate: `a` is the per-frame
// amount at 60fps, `k` the number of 60fps frames that passed.
export const ease = (a: number, k: number) => 1 - Math.pow(1 - a, k)

// Lighter renderer settings: no edge smoothing (thin lines and dots don't need
// it) and at most 1.5 device pixels per CSS pixel.
export const RENDERER_OPTS = { antialias: false, powerPreference: 'low-power' as const }
export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 1.5)
