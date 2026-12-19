"use client"

/**
 * Event Horizon — Singularity KIT
 *
 * A black hole drawn from tens of thousands of glowing dots. An accretion disk
 * orbits at Keplerian speed (the inner rim spins fastest), and its far side is
 * bent over and under the shadow by real point-lens optics, the way light
 * bends around a black hole. The side of the disk moving toward you is
 * brighter and hotter (Doppler beaming).
 *
 * Pointer: the cursor pushes dots aside and the view turns toward it.
 * Click (or call `ref.current.pulse()`): a gravitational wave rolls outward
 * and lights the dots it passes. Children render above the canvas.
 *
 *   <EventHorizon className="h-[560px]">
 *     <h1>Beyond the horizon</h1>
 *   </EventHorizon>
 *
 * Theme aware: `colors` and `backgroundColor` accept any CSS color, including
 * `var(--color-primary)`. With `backgroundColor="transparent"`, the effect
 * reads the page theme and switches between glowing dots (dark) and ink dots
 * (light). It pauses off screen and in background tabs, and it shows a still
 * frame when the user prefers reduced motion.
 *
 * Self-contained: React is the only import. Give the root a height.
 */

import * as React from "react"

export type EventHorizonHandle = {
  /** Sends a gravitational wave. x and y are pixels from the top-left corner of the component; omit them to start from the singularity. */
  pulse: (x?: number, y?: number, strength?: number) => void
}

export type EventHorizonProps = {
  /** Outer disk, inner disk, and core. Any CSS color, including `var(--color-primary)`. Omit for a palette that matches the appearance. */
  colors?: string[]
  /** Any CSS color, or "transparent" to sit on the page and follow its theme. */
  backgroundColor?: string
  /** "glow" (additive light) for dark surfaces, "ink" for light ones. "auto" chooses from the background. */
  appearance?: "auto" | "glow" | "ink"
  /** Position of the singularity as fractions of the width and height. */
  center?: [number, number]
  /** Number of dots (0.2–2.5). */
  density?: number
  dotSize?: number
  /** Shadow size multiplier (0.5–2). */
  horizon?: number
  /** Strength of the light bending around the shadow (0 = none). */
  lensing?: number
  /** Brightness difference between the approaching and receding sides (0–2). */
  doppler?: number
  /** Number of spiral arms (0–8). */
  arms?: number
  /** Radial turbulence of the disk (0–2). */
  turbulence?: number
  /** Vertical thickness of the disk (0–3). */
  thickness?: number
  /** 0 = crisp dots, 1 = soft glow. */
  softness?: number
  intensity?: number
  /** Shifts the palette toward the hot core (−1 to 1). */
  colorShift?: number
  /** Degrees. Tilt 0 is edge-on, 90 is face-on. */
  tilt?: number
  turn?: number
  roll?: number
  zoom?: number
  /** Orbit speed. 0 freezes the disk; negative values reverse it. */
  speed?: number
  /** Enables the pointer brush, parallax and click ripples. */
  interactive?: boolean
  /** How strongly the pointer pushes dots (0 = off). */
  brush?: number
  /** Brush radius, relative to the disk radius. */
  brushRadius?: number
  /** How far the view turns toward the pointer (0 = off). */
  parallax?: number
  clickRipples?: boolean
  seed?: number
  /** Freezes the orbit. The pointer and ripples still respond. */
  paused?: boolean
  /** Maximum device pixel ratio. */
  dpr?: number
  /** Shows a still frame when the user prefers reduced motion. */
  respectReducedMotion?: boolean
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}

const GLOW = ["#6A4BFF", "#B8A6FF", "#FFF1E6"]
const INK = ["#A78BFA", "#4C1DD8", "#14082F"]
const MAX_RIPPLES = 6
const SHADOW = 0.16 // shadow radius in disk units, at horizon = 1

const VERT = `
precision highp float;
attribute vec4 a_p; // radius, angle, height, random
attribute float a_k; // 0 disk, 1 secondary lensed image, 2 photon ring
uniform float u_t, u_spin, u_arms, u_turb, u_shadow, u_lens, u_doppler, u_dot, u_int, u_shift, u_ink, u_px, u_dpr;
uniform mat3 u_rot;
uniform vec2 u_scale, u_center;
uniform vec3 u_brush; // x, y, strength
uniform float u_brushR;
uniform vec4 u_rip[${MAX_RIPPLES}]; // x, y, age, strength
uniform vec3 u_c0, u_c1, u_c2;
varying vec3 v_c;
varying float v_a;

vec3 palette(float h) {
  h = clamp(h, 0.0, 1.0);
  return h < 0.5 ? mix(u_c0, u_c1, h * 2.0) : mix(u_c1, u_c2, h * 2.0 - 1.0);
}

void main() {
  float r = a_p.x, th = a_p.y, h = a_p.z, rnd = a_p.w;
  vec2 s;
  float bright, heat, persp = 1.0, behind = 0.0;
  float rin = u_shadow * 1.3;

  if (a_k > 1.5) {
    float ang = th + u_t * 0.9;
    s = vec2(cos(ang), sin(ang)) * u_shadow * (1.04 + h);
    bright = 0.55 + 0.45 * sin(ang * 3.0 + u_t * 1.7 + rnd * 2.0);
    heat = 0.85;
  } else {
    float w = u_spin * 0.34 / (r * sqrt(r) + 0.05);
    float a = th + w * u_t;
    float rr = r + u_turb * 0.03 * r * sin(a * 3.0 + rnd * 6.2832 + u_t * 0.8);
    vec3 p = u_rot * vec3(cos(a) * rr, h, sin(a) * rr);
    vec3 v = u_rot * vec3(-sin(a), 0.0, cos(a)) * sign(u_spin + 1e-4);
    float cam = 3.2;
    persp = cam / (cam - p.z);
    s = p.xy * persp;
    behind = smoothstep(0.02, -0.2, p.z);

    float arm = u_arms < 0.5 ? 0.5 : 0.5 + 0.5 * cos(u_arms * (a - u_t * 0.12 * u_spin) - 5.0 * log(r));
    float edge = clamp((r - rin) / (1.0 - rin), 0.0, 1.0);
    heat = pow(1.0 - edge, 1.6) * 0.85 + arm * 0.2 + u_shift * 0.35;
    bright = (0.4 + 0.6 * arm) * (0.75 - 0.2 * edge) * (0.6 + 0.4 * rnd);

    float beam = 1.0 + u_doppler * 0.3 * v.z * inversesqrt(max(r, 0.05));
    beam = clamp(beam, 0.25, 1.8);
    bright *= beam * beam;
    heat += (beam - 1.0) * 0.45;

    float b = length(s);
    vec2 dir = s / max(b, 1e-4);
    float te = u_shadow * 1.18 * u_lens;
    float root = sqrt(b * b + 4.0 * te * te);
    // Point-lens magnification: images near the Einstein ring brighten, which draws the arc over the shadow.
    float u = b / max(te, 1e-4);
    float mag = te > 0.0 ? (u * u + 2.0) / (u * sqrt(u * u + 4.0) + 1e-4) : 1.0;
    bright *= mix(1.0, min(mag, 2.6), behind);
    if (a_k > 0.5) {
      s = dir * (b - root) * 0.5;
      bright *= behind * 0.9;
    } else {
      s = dir * mix(b, (b + root) * 0.5, behind);
    }
  }

  vec2 world = s + u_center;
  vec2 d = world - u_brush.xy;
  float dl = length(d);
  float f = u_brush.z * exp(-dl * dl / (u_brushR * u_brushR));
  // A soft bulge: displacement grows with distance, so the brush parts the dots without punching a hole.
  world += d * f * 0.7;
  bright += f * 0.45;

  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 R = u_rip[i];
    if (R.w > 0.0) {
      vec2 rd = world - R.xy;
      float rl = length(rd);
      float g = exp(-pow((rl - R.z * 1.5) / 0.1, 2.0)) * R.w * exp(-R.z * 1.1);
      world += rd / max(rl, 1e-3) * g * 0.06;
      bright += g * 1.6;
      heat += g * 0.5;
    }
  }

  // Behind the hole and inside its shadow: hidden.
  float hidden = a_k < 1.5 ? behind * (1.0 - step(u_shadow, length(s))) : 0.0;
  if (a_k > 0.5 && a_k < 1.5 && length(s) < u_shadow) hidden = 1.0;

  gl_Position = vec4(world * u_scale, 0.0, 1.0);
  if (hidden > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  float size = a_k > 1.5 ? 1.0 : (0.9 + rnd * 1.3);
  gl_PointSize = max(1.0, u_dot * u_dpr * u_px * size * persp * (1.0 + min(bright, 2.0) * 0.18));
  v_c = palette(heat);
  v_a = clamp(bright * u_int * mix(0.55, 0.35, u_ink), 0.0, 1.0);
}
`

const FRAG = `
precision mediump float;
uniform float u_soft;
varying vec3 v_c;
varying float v_a;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  float a = mix(1.0 - smoothstep(0.55, 1.0, d), exp(-d * 3.2) * 1.25, u_soft) * v_a;
  gl_FragColor = vec4(v_c * a, a);
}
`

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Packs (radius, angle, height, random, kind) per dot. */
function buildDots(count: number, thickness: number, seed: number) {
  const rand = mulberry32(seed * 7919 + 17)
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.2832 * rand())
  const disk = count
  const lensed = Math.round(count * 0.35)
  const ring = Math.round(count * 0.05)
  const out = new Float32Array((disk + lensed + ring) * 5)
  const rin = SHADOW * 1.3
  let o = 0
  const push = (r: number, a: number, h: number, k: number) => {
    out[o++] = r
    out[o++] = a
    out[o++] = h
    out[o++] = rand()
    out[o++] = k
  }
  for (let i = 0; i < disk; i++) {
    const dust = rand() < 0.07
    const r = dust ? 1 + rand() * 0.45 : rin + (1 - rin) * Math.pow(rand(), 1.9)
    push(r, rand() * 6.2832, gauss() * thickness * 0.022 * (0.35 + r), 0)
  }
  for (let i = 0; i < lensed; i++) {
    const r = rin + (1 - rin) * Math.pow(rand(), 2.2)
    push(r, rand() * 6.2832, gauss() * thickness * 0.022 * (0.35 + r), 1)
  }
  for (let i = 0; i < ring; i++) push(0, rand() * 6.2832, Math.abs(gauss()) * 0.05, 2)
  return out
}

/** Rotation from tilt (x), turn (y) and roll (z), in degrees. Column-major for WebGL. */
function rotation(tilt: number, turn: number, roll: number) {
  const [a, b, c] = [tilt, turn, roll].map((d) => (d * Math.PI) / 180)
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]
  // R = Rz(roll) · Ry(turn) · Rx(tilt)
  return new Float32Array([
    cc * cb, sc * cb, -sb,
    cc * sb * sa - sc * ca, sc * sb * sa + cc * ca, cb * sa,
    cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca,
  ])
}

let probeCtx: CanvasRenderingContext2D | null | undefined
/** Resolves any CSS color (including `var(--x)` and oklch) to linear-ish RGB 0–1, in the context of `el`. */
function resolveColor(el: HTMLElement, color: string): [number, number, number, number] {
  const span = document.createElement("span")
  span.style.cssText = "position:absolute;visibility:hidden;pointer-events:none"
  span.style.color = color
  el.appendChild(span)
  const computed = getComputedStyle(span).color
  span.remove()
  probeCtx ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!probeCtx) return [1, 1, 1, 1]
  probeCtx.clearRect(0, 0, 1, 1)
  probeCtx.fillStyle = "#000"
  probeCtx.fillStyle = computed
  probeCtx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = probeCtx.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255, a / 255]
}

const luminance = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function compile(gl: WebGLRenderingContext) {
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader")
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? "link")
  return prog
}

export const EventHorizon = React.forwardRef<EventHorizonHandle, EventHorizonProps>(function EventHorizon(props, ref) {
  const { className, style, children, backgroundColor = "#0a0a0a" } = props
  const rootRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const propsRef = React.useRef(props)
  propsRef.current = props
  const pulseRef = React.useRef<EventHorizonHandle["pulse"]>(() => {})
  const rethemeRef = React.useRef(() => {})
  const [failed, setFailed] = React.useState(false)

  React.useImperativeHandle(ref, () => ({ pulse: (...args) => pulseRef.current(...args) }), [])

  React.useEffect(() => {
    const root = rootRef.current!
    const canvas = canvasRef.current!
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
    if (!gl) {
      setFailed(true)
      return
    }

    let prog: WebGLProgram
    let buffer: WebGLBuffer | null = null
    let loc: Record<string, WebGLUniformLocation | null> = {}
    let attr = { p: 0, k: 0 }
    let count = 0
    let geometryKey = ""

    const setup = () => {
      prog = compile(gl)
      gl.useProgram(prog)
      const names = ["t", "spin", "arms", "turb", "shadow", "lens", "doppler", "dot", "int", "shift", "ink", "px", "dpr", "rot", "scale", "center", "brush", "brushR", "rip", "c0", "c1", "c2", "soft"]
      loc = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, `u_${n}`)]))
      attr = { p: gl.getAttribLocation(prog, "a_p"), k: gl.getAttribLocation(prog, "a_k") }
      buffer = gl.createBuffer()
      geometryKey = ""
      gl.enable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
    }

    const s = {
      w: 0,
      h: 0,
      dpr: 1,
      unit: 1, // CSS px per disk unit
      t: 0,
      last: performance.now(),
      raf: 0,
      visible: true,
      reduced: false,
      ink: false,
      colors: [] as number[][],
      pointer: { x: 0, y: 0, nx: 0, ny: 0, inside: false },
      brush: { x: 0, y: 0, z: 0 },
      parallax: { x: 0, y: 0 },
      ripples: [] as { x: number; y: number; t0: number; w: number }[],
    }

    const theme = () => {
      const p = propsRef.current
      const bg = resolveColor(root, p.backgroundColor ?? "#0a0a0a")
      const surface = bg[3] < 0.5 ? resolveColor(root, getComputedStyle(root).color) : bg
      // Light text means a dark surface when the background is transparent.
      const dark = bg[3] < 0.5 ? luminance(surface) > 0.5 : luminance(surface) < 0.5
      s.ink = p.appearance === "ink" || (p.appearance !== "glow" && !dark)
      const base = s.ink ? INK : GLOW
      s.colors = [0, 1, 2].map((i) => resolveColor(root, p.colors?.[i] ?? (i === 2 && p.colors?.[1] ? (s.ink ? "#000" : "#fff") : base[i])).slice(0, 3))
    }

    const resize = () => {
      const p = propsRef.current
      const rect = root.getBoundingClientRect()
      s.w = Math.max(1, rect.width)
      s.h = Math.max(1, rect.height)
      s.dpr = Math.min(window.devicePixelRatio || 1, p.dpr ?? 2)
      canvas.width = Math.round(s.w * s.dpr)
      canvas.height = Math.round(s.h * s.dpr)
      // The tilted disk is wide and short: fit its width on portrait screens and its height on landscape ones.
      s.unit = Math.min(s.w * 0.46, s.h * 0.62)
    }

    /** CSS pixels from the top-left corner → disk units from the canvas middle (y up). */
    const toUnits = (x: number, y: number) => ({ x: (x - s.w / 2) / s.unit, y: -(y - s.h / 2) / s.unit })

    const draw = (now: number) => {
      const p = propsRef.current
      if (Math.min(window.devicePixelRatio || 1, p.dpr ?? 2) !== s.dpr) resize()
      const dt = Math.min((now - s.last) / 1000, 0.05)
      s.last = now
      const still = s.reduced && p.respectReducedMotion !== false
      if (!p.paused && !still) s.t += dt * (p.speed ?? 1)

      const key = `${p.density ?? 1}|${p.thickness ?? 1}|${p.seed ?? 0}`
      if (key !== geometryKey) {
        geometryKey = key
        const n = Math.round(36000 * Math.min(Math.max(p.density ?? 1, 0.2), 2.5))
        const data = buildDots(n, p.thickness ?? 1, p.seed ?? 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        count = data.length / 5
      }

      const interactive = p.interactive !== false && !still
      const ease = 1 - Math.exp(-dt * 6)
      const target = s.pointer.inside && interactive ? (p.brush ?? 1) : 0
      s.brush.x = s.pointer.x
      s.brush.y = s.pointer.y
      s.brush.z += (target - s.brush.z) * ease
      const par = interactive ? (p.parallax ?? 1) : 0
      s.parallax.x += (s.pointer.nx * par - s.parallax.x) * ease * 0.6
      s.parallax.y += (s.pointer.ny * par - s.parallax.y) * ease * 0.6

      const time = now / 1000
      s.ripples = s.ripples.filter((r) => time - r.t0 < 2.6)
      const rip = new Float32Array(MAX_RIPPLES * 4)
      s.ripples.slice(-MAX_RIPPLES).forEach((r, i) => rip.set([r.x, r.y, time - r.t0, r.w], i * 4))

      const [cx, cy] = p.center ?? [0.5, 0.5]
      const center = toUnits(s.w * cx, s.h * cy)
      const zoom = p.zoom ?? 1
      const sh = SHADOW * (p.horizon ?? 1)

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(prog)
      gl.blendFunc(gl.ONE, s.ink ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE)
      gl.uniform1f(loc.t, s.t)
      gl.uniform1f(loc.spin, Math.sign(p.speed ?? 1) || 1)
      gl.uniform1f(loc.arms, p.arms ?? 3)
      gl.uniform1f(loc.turb, p.turbulence ?? 1)
      gl.uniform1f(loc.shadow, sh)
      gl.uniform1f(loc.lens, p.lensing ?? 1)
      gl.uniform1f(loc.doppler, p.doppler ?? 1)
      gl.uniform1f(loc.dot, p.dotSize ?? 1)
      gl.uniform1f(loc.int, p.intensity ?? 1)
      gl.uniform1f(loc.shift, p.colorShift ?? 0)
      gl.uniform1f(loc.ink, s.ink ? 1 : 0)
      gl.uniform1f(loc.px, Math.min(Math.max((s.unit * zoom) / 340, 0.75), 1.5))
      gl.uniform1f(loc.dpr, s.dpr)
      gl.uniform1f(loc.soft, p.softness ?? 0.6)
      gl.uniformMatrix3fv(loc.rot, false, rotation((p.tilt ?? 12) - s.parallax.y * 8, (p.turn ?? 0) + s.parallax.x * 10, p.roll ?? -10))
      const k = zoom * s.unit * 2
      gl.uniform2f(loc.scale, k / s.w, k / s.h)
      gl.uniform2f(loc.center, center.x / zoom, center.y / zoom)
      gl.uniform3f(loc.brush, s.brush.x / zoom, s.brush.y / zoom, s.brush.z)
      gl.uniform1f(loc.brushR, p.brushRadius ?? 0.25)
      gl.uniform4fv(loc.rip, rip.map((v, i) => (i % 4 < 2 ? v / zoom : v)))
      gl.uniform3fv(loc.c0, s.colors[0])
      gl.uniform3fv(loc.c1, s.colors[1])
      gl.uniform3fv(loc.c2, s.colors[2])

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(attr.p)
      gl.vertexAttribPointer(attr.p, 4, gl.FLOAT, false, 20, 0)
      gl.enableVertexAttribArray(attr.k)
      gl.vertexAttribPointer(attr.k, 1, gl.FLOAT, false, 20, 16)
      gl.drawArrays(gl.POINTS, 0, count)
    }

    const frame = (now: number) => {
      s.raf = 0
      draw(now)
      if (s.visible && !document.hidden) s.raf = requestAnimationFrame(frame)
    }
    const start = () => {
      if (!s.raf && s.visible && !document.hidden && !gl.isContextLost()) {
        s.last = performance.now()
        s.raf = requestAnimationFrame(frame)
      }
    }
    const stop = () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // Paint immediately. Covers renderers, background tabs and frozen iframes that never run requestAnimationFrame.
    const paint = () => {
      if (!gl.isContextLost()) draw(performance.now())
    }

    try {
      setup()
    } catch {
      setFailed(true)
      return
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    s.reduced = motion.matches
    theme()
    resize()
    paint()
    start()

    const ro = new ResizeObserver(() => {
      resize()
      paint()
    })
    ro.observe(root)
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting
      s.visible ? start() : stop()
    })
    io.observe(root)
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVisibility)
    const onMotion = () => {
      s.reduced = motion.matches
      paint()
    }
    motion.addEventListener("change", onMotion)
    // Follow theme switches (class, style or data-theme on <html>/<body>).
    rethemeRef.current = () => {
      theme()
      paint()
    }
    const mo = new MutationObserver(() => rethemeRef.current())
    for (const el of [document.documentElement, document.body]) mo.observe(el, { attributes: true, attributeFilter: ["class", "style", "data-theme"] })

    const onMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      Object.assign(s.pointer, toUnits(x, y), { nx: (x / s.w) * 2 - 1, ny: (y / s.h) * 2 - 1, inside: true })
    }
    const onLeave = () => {
      s.pointer.inside = false
      s.pointer.nx = s.pointer.ny = 0
    }
    pulseRef.current = (x, y, strength = 1) => {
      const [cx, cy] = propsRef.current.center ?? [0.5, 0.5]
      const at = toUnits(x ?? s.w * cx, y ?? s.h * cy)
      s.ripples.push({ ...at, t0: performance.now() / 1000, w: strength })
      if (!s.raf) paint()
    }
    const onDown = (e: PointerEvent) => {
      const p = propsRef.current
      if (e.button !== 0 || p.interactive === false || p.clickRipples === false || (s.reduced && p.respectReducedMotion !== false)) return
      const rect = root.getBoundingClientRect()
      pulseRef.current(e.clientX - rect.left, e.clientY - rect.top)
    }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerdown", onDown)
    root.addEventListener("pointerleave", onLeave)

    const onLost = (e: Event) => {
      e.preventDefault()
      stop()
    }
    const onRestored = () => {
      setup()
      paint()
      start()
    }
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      motion.removeEventListener("change", onMotion)
      document.removeEventListener("visibilitychange", onVisibility)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerdown", onDown)
      root.removeEventListener("pointerleave", onLeave)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      pulseRef.current = () => {}
      rethemeRef.current = () => {}
    }
  }, [])

  // Colors are resolved outside the frame loop; refresh them when the props change.
  const colorKey = `${props.colors?.join(",")}|${backgroundColor}|${props.appearance}`
  React.useEffect(() => rethemeRef.current(), [colorKey])

  const [fx, fy] = (props.center ?? [0.5, 0.5]).map((v) => v * 100)

  return (
    <div
      ref={rootRef}
      className={["relative isolate overflow-hidden", className].filter(Boolean).join(" ")}
      style={{ background: backgroundColor, ...style }}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      {failed && (
        // No WebGL: a static CSS silhouette of the disk and shadow.
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 34% 9% at ${fx}% ${fy}%, ${props.colors?.[1] ?? GLOW[1]}, transparent 70%), radial-gradient(circle at ${fx}% ${fy}%, ${backgroundColor} 9%, ${props.colors?.[0] ?? GLOW[0]} 11%, transparent 24%)`,
          }}
        />
      )}
      {children != null && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  )
})

export default EventHorizon
