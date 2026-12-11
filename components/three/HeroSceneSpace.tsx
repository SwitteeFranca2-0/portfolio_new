'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { frameLimiter, ease, scrollProgress, RENDERER_OPTS, pixelRatio } from '@/lib/sceneLoop'

// ── Deep Space background ───────────────────────────────────────────────────
// Scrolling flies the camera forward through a starfield; planets sit along
// the route and swell, then slide past as you reach them. The mouse turns the
// view a few degrees (a cockpit-style look-around). Stars keep a very slow
// forward drift when you stop. The last planet ends up framed at the bottom.
// Everything stays dim so it never competes with the content.
// Reduced motion → one still frame.

type PlanetDef = {
  radius: number
  pos: [number, number, number]
  rim: number           // atmosphere colour
  rimOpacity: number
  spin: number          // radians turned across the full scroll
  tilt: number
  ring: boolean
  seed: number
}

const TRAVEL = 700        // world units the camera moves across the whole page
const DEPTH = 640         // depth of the repeating star volume
const DRIFT = 0.4         // world units per second of idle forward drift
const MAX_YAW = 0.11      // ~6° look left/right
const MAX_PITCH = 0.07    // ~4° look up/down

const PLANETS: PlanetDef[] = [
  // Ahead and to the right at the start; passed by the projects section
  { radius: 30, pos: [62, 22, -270],  rim: 0x3ecfcf, rimOpacity: 0.32, spin: 1.2, tilt: 0.35,  ring: false, seed: 7 },
  // Swells on the left through the projects section, passes after it
  { radius: 14, pos: [-40, -10, -470], rim: 0x7b5ea7, rimOpacity: 0.4,  spin: 1.6, tilt: -0.2,  ring: false, seed: 19 },
  // Framed to the right when you reach the bottom of the page
  { radius: 9,  pos: [26, 5, -820],    rim: 0xe85d75, rimOpacity: 0.35, spin: 2.0, tilt: 0.45,  ring: true,  seed: 31 },
]

const STAR_TINTS = [0xffffff, 0xf0eef8, 0xd8d6e6, 0x3ecfcf, 0x7b5ea7, 0xe85d75]

// Stars live in a repeating slab in front of the camera: as you move forward,
// the ones that pass you reappear far ahead, so the field never runs out.
const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aTwinkle;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTravel;
  uniform float uDepth;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float z = mod(position.z + uTravel, uDepth) - uDepth;      // always in [-depth, 0)
    vec4 mv = modelViewMatrix * vec4(position.xy, z, 1.0);
    gl_Position = projectionMatrix * mv;
    float near = clamp(110.0 / max(-z, 1.0), 0.55, 2.6);        // grow slightly as they approach
    gl_PointSize = aSize * near * uPixelRatio;
    float fadeFar = smoothstep(-uDepth, -uDepth * 0.72, z);
    float fadeNear = 1.0 - smoothstep(-36.0, -6.0, z);
    float tw = 1.0 - aTwinkle * 0.55 * (0.5 + 0.5 * sin(uTime * 1.1 + aPhase));
    vAlpha = tw * fadeFar * fadeNear;
    vColor = aColor;
  }
`

const STAR_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, d), 1.6);
    gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
  }
`

const RIM_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`

const RIM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = pow(1.0 - abs(dot(vN, vV)), 2.6);
    gl_FragColor = vec4(uColor, f * uOpacity);
  }
`

// Small seeded RNG so the sky looks the same on every visit
function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v }

// Faint horizontal bands, like a gas giant seen in low light
function bandTexture(seed: number): THREE.CanvasTexture {
  const r = rng(seed)
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#1b1926'
    ctx.fillRect(0, 0, 256, 128)
    for (let y = 0; y < 128; y += 2) {
      const l = 18 + Math.round(r() * 14 + Math.sin(y * 0.18 + seed) * 6)
      ctx.fillStyle = `rgba(${l + 8},${l + 4},${l + 16},${0.35 + r() * 0.3})`
      ctx.fillRect(0, y, 256, 1 + Math.round(r() * 3))
    }
  }
  return new THREE.CanvasTexture(c)
}

export default function HeroSceneSpace() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.innerWidth < 760
    const pr = pixelRatio()

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, ...RENDERER_OPTS })
    renderer.setPixelRatio(pr)
    renderer.setSize(canvas.offsetWidth, canvas.offsetHeight)
    renderer.setClearColor(0x060608, 1)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x060608, 0.0024)   // distant planets fade into the dark
    const camera = new THREE.PerspectiveCamera(60, canvas.offsetWidth / canvas.offsetHeight, 0.1, 1600)
    camera.rotation.order = 'YXZ'

    const disposables: { dispose: () => void }[] = []

    // ── Stars ──
    const r = rng(101)
    const count = small ? 750 : 1500
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    const twinkle = new Float32Array(count)
    const col = new Float32Array(count * 3)
    const tmp = new THREE.Color()
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() * 2 - 1) * 440
      pos[i * 3 + 1] = (r() * 2 - 1) * 270
      pos[i * 3 + 2] = -r() * DEPTH
      size[i] = 0.7 + r() * 1.1
      phase[i] = r() * Math.PI * 2
      twinkle[i] = r() < 0.15 ? 1 : 0
      tmp.setHex(r() < 0.82 ? STAR_TINTS[Math.floor(r() * 3)] : STAR_TINTS[3 + Math.floor(r() * 3)])
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    starGeo.setAttribute('aTwinkle', new THREE.BufferAttribute(twinkle, 1))
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: {
        uTime: { value: 0 }, uPixelRatio: { value: pr }, uOpacity: { value: 0.62 },
        uTravel: { value: 0 }, uDepth: { value: DEPTH },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const stars = new THREE.Points(starGeo, starMat)
    stars.frustumCulled = false
    scene.add(stars)
    disposables.push(starGeo, starMat)

    // ── Lights (kept low so the planets stay shadowy) ──
    scene.add(new THREE.AmbientLight(0x2a2838, 0.35))
    const key = new THREE.DirectionalLight(0x3ecfcf, 0.55)
    key.position.set(1, 0.35, 0.6)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0x7b5ea7, 0.35)
    fill.position.set(-1, -0.4, 0.2)
    scene.add(fill)

    // ── Planets along the route ──
    const planets = PLANETS.map((def) => {
      const group = new THREE.Group()
      group.position.set(def.pos[0], def.pos[1], def.pos[2])
      const tex = bandTexture(def.seed)
      const bodyGeo = new THREE.SphereGeometry(def.radius, 48, 32)
      const bodyMat = new THREE.MeshStandardMaterial({ map: tex, color: 0x8a86a0, roughness: 1, metalness: 0 })
      const body = new THREE.Mesh(bodyGeo, bodyMat)
      body.rotation.z = def.tilt
      group.add(body)

      const rimGeo = new THREE.SphereGeometry(def.radius * 1.06, 48, 32)
      const rimMat = new THREE.ShaderMaterial({
        vertexShader: RIM_VERT,
        fragmentShader: RIM_FRAG,
        uniforms: { uColor: { value: new THREE.Color(def.rim) }, uOpacity: { value: def.rimOpacity } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
      group.add(new THREE.Mesh(rimGeo, rimMat))
      disposables.push(tex, bodyGeo, bodyMat, rimGeo, rimMat)

      if (def.ring) {
        const ringGeo = new THREE.RingGeometry(def.radius * 1.5, def.radius * 2.3, 96)
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xb9a3e0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.rotation.x = Math.PI / 2.4
        ring.rotation.y = def.tilt
        group.add(ring)
        const innerGeo = new THREE.RingGeometry(def.radius * 1.28, def.radius * 1.42, 96)
        const inner = new THREE.Mesh(innerGeo, ringMat)
        inner.rotation.copy(ring.rotation)
        group.add(inner)
        disposables.push(ringGeo, ringMat, innerGeo)
      }

      scene.add(group)
      return { body, rimMat, def }
    })

    // ── Input ──
    let mouseX = 0, mouseY = 0, curX = 0, curY = 0
    let curScroll = 0
    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX / window.innerWidth - 0.5
      mouseY = e.clientY / window.innerHeight - 0.5
    }
    if (!reduce) document.addEventListener('mousemove', onMove)


    const place = (p: number, lookX: number, lookY: number, time: number, drift: number) => {
      const camZ = -p * TRAVEL
      camera.position.set(0, 0, camZ)
      camera.rotation.y = -lookX * 2 * MAX_YAW
      camera.rotation.x = -lookY * 2 * MAX_PITCH

      // the star slab rides with the camera; travel + drift scroll it past
      stars.position.set(0, 0, camZ)
      starMat.uniforms.uTravel.value = p * TRAVEL + drift
      starMat.uniforms.uTime.value = time

      planets.forEach(({ body, rimMat, def }) => {
        body.rotation.y = def.seed + p * def.spin
        // atmosphere ignores fog, so fade it with distance by hand
        const dist = camZ - def.pos[2]
        rimMat.uniforms.uOpacity.value = def.rimOpacity * clamp(1.15 - dist / 520, 0, 1)
      })
    }

    // ── Animate ──
    let rafId = 0
    let last = performance.now()
    let drift = 0
    const start = last
    const limit = frameLimiter(30)
    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      const k = limit(now)
      if (!k) return
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      drift += dt * DRIFT
      curScroll += (scrollProgress() - curScroll) * ease(0.08, k)
      curX += (mouseX - curX) * ease(0.05, k)
      curY += (mouseY - curY) * ease(0.05, k)
      place(curScroll, curX, curY, (now - start) / 1000, drift)
      renderer.render(scene, camera)
    }

    if (reduce) {
      place(0, 0, 0, 0, 0)
      renderer.render(scene, camera)
    } else {
      curScroll = scrollProgress()
      rafId = requestAnimationFrame(render)
    }

    const onResize = () => {
      const w = canvas.offsetWidth, h = canvas.offsetHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      if (reduce) renderer.render(scene, camera)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('mousemove', onMove)
      window.removeEventListener('resize', onResize)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
    }
  }, [])

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
      {/* soft vignette keeps the edges quiet and the content area clear */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 50% 45%, rgba(6,6,8,0) 40%, rgba(6,6,8,.55) 100%)',
        }}
      />
    </>
  )
}
