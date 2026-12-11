// One shared requestAnimationFrame loop for every scroll/pointer animation on
// the public site (ported from the redesign prototype's `window.Motion`).
//
//   const job = Motion.add(el, () => { ...; return stillEasing }, { loop })
//   ...
//   Motion.remove(job)   // in the effect cleanup
//
// A step returns true while it still has work to do. Jobs tied to elements are
// gated by an IntersectionObserver: looping jobs (marquees) run only while
// their elements are near the viewport; easing jobs may finish settling off
// screen. The loop sleeps when nothing is busy and wakes on scroll, resize and
// pointer moves. `Motion.put` only touches the DOM when a value changes.

type Step = (now: number) => boolean | void

export type MotionJob = {
  els: Element[] | null
  step: Step
  loop: boolean
  vis: boolean
  busy: boolean
  seen: boolean[]
}

type Cache = Record<string, string>
type Cached = HTMLElement & { __mc?: Cache }

const jobs: MotionJob[] = []
let running = false
let io: IntersectionObserver | null = null
let listening = false

function frame(now: number) {
  let again = false
  for (const j of jobs.slice()) {
    if (!(j.vis || (j.busy && !j.loop))) continue
    j.busy = !!j.step(now)
    if (j.busy) again = true
  }
  if (again) requestAnimationFrame(frame)
  else running = false
}

function wake() {
  if (typeof window === 'undefined' || running) return
  running = true
  requestAnimationFrame(frame)
}

function setup() {
  if (listening || typeof window === 'undefined') return
  listening = true
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(entries => {
      for (const e of entries) {
        for (const j of jobs) {
          if (!j.els) continue
          const k = j.els.indexOf(e.target)
          if (k > -1) j.seen[k] = e.isIntersecting
          j.vis = j.seen.some(Boolean)
        }
      }
      wake()
    }, { rootMargin: '25% 0px' })
  }
  addEventListener('scroll', wake, { passive: true })
  addEventListener('resize', wake)
  addEventListener('pointermove', wake, { passive: true })
}

function add(els: Element | (Element | null | undefined)[] | null, step: Step, opts?: { loop?: boolean }): MotionJob {
  setup()
  const list = els ? ([] as (Element | null | undefined)[]).concat(els).filter((e): e is Element => !!e) : null
  const job: MotionJob = { els: list, step, loop: !!opts?.loop, vis: true, busy: true, seen: list ? list.map(() => true) : [] }
  jobs.push(job)
  if (list && io) list.forEach(el => io!.observe(el))
  wake()
  return job
}

function remove(job: MotionJob | null | undefined) {
  if (!job) return
  const i = jobs.indexOf(job)
  if (i > -1) jobs.splice(i, 1)
  if (job.els && io) {
    for (const el of job.els) {
      if (!jobs.some(j => j.els?.includes(el))) io.unobserve(el)
    }
  }
}

function put(el: HTMLElement | null | undefined, k: string, v: string) {
  if (!el) return
  const c = (el as Cached).__mc || ((el as Cached).__mc = {})
  if (c[k] === v) return
  c[k] = v
  if (k.charCodeAt(0) === 45) el.style.setProperty(k, v)
  else (el.style as unknown as Record<string, string>)[k] = v
}

export const Motion = { add, remove, wake, put }

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
