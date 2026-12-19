"use client"

/**
 * Pulsar Beam — Singularity KIT
 *
 * A spinning neutron star sweeps lighthouse beams across a field of dots.
 * Stars flare as a beam crosses them and fade slowly behind it, so every sweep
 * leaves a glowing wake. The core is a tight cloud of dots that co-rotates
 * with the beams.
 *
 * Pointer: the star field shifts with depth (parallax), a soft light follows
 * the cursor, and when a beam crosses the cursor it pings a small echo ring.
 * Click (or call `ref.current.pulse()`): a timing pulse rings out, lighting and
 * pushing the dots it passes; pulses from the star also flash the beams.
 * The star can tick on its own with `pulseEvery`. Children render above.
 *
 *   <PulsarBeam className="h-[560px]">
 *     <h1>Keep perfect time</h1>
 *   </PulsarBeam>
 *
 * Theme aware: `colors` and `backgroundColor` accept any CSS color, including
 * `var(--color-primary)`. With `backgroundColor="transparent"` it reads the
 * page theme and switches between glowing dots (dark) and ink dots (light).
 * It pauses off screen and in background tabs, and shows a still frame when
 * the user prefers reduced motion.
 *
 * Self-contained: React is the only import. Give the root a height.
 */

import * as React from "react"

export type PulsarBeamPulseSource = "click" | "auto" | "api"

export type PulsarBeamHandle = {
  /** Sends a timing pulse. x and y are pixels from the top-left corner of the component; omit them to pulse from the star (which also flashes the beams). */
  pulse: (x?: number, y?: number, strength?: number) => void
}

export type PulsarBeamProps = {
  /** Resting stars, lit stars / beams, and the core. Any CSS color, including `var(--color-primary)`. Omit for a monochrome palette that matches the appearance. */
  colors?: string[]
  /** Any CSS color, or "transparent" to sit on the page and follow its theme. */
  backgroundColor?: string
  /** "glow" (additive light) for dark surfaces, "ink" for light ones. "auto" chooses from the background. */
  appearance?: "auto" | "glow" | "ink"
  /** Position of the pulsar as fractions of the width and height. */
  center?: [number, number]
  /** Number of stars (0.2–3). */
  density?: number
  dotSize?: number
  /** Number of beams (1–4). A real pulsar has 2. */
  beams?: number
  /** Angular width of each beam, in degrees. */
  beamWidth?: number
  /** How far the beams reach before fading, relative to the container (0.2–3). */
  beamLength?: number
  /** Brightness of the beam haze (0 = dots only). */
  beamIntensity?: number
  /** Length of the glowing wake behind each beam (0 = none, 3 = long). */
  afterglow?: number
  /** Starting beam angle, in degrees (0 = pointing right, clockwise). */
  angle?: number
  /** Rotation speed. 1 is one turn every ~8 s; negative values spin the other way; 0 stops the beams. */
  speed?: number
  /** Size of the neutron star and its glow (0.3–3). */
  coreSize?: number
  /** How much the resting stars twinkle (0–1). */
  twinkle?: number
  /** Slow orbit of the star field around the pulsar (0 = still). */
  drift?: number
  /** 0 = crisp dots, 1 = soft glow. */
  softness?: number
  intensity?: number
  /** Emit a timing pulse from the star every N turns (0 = off). */
  pulseEvery?: number
  /** Travel speed of pulse rings (0.3–3). */
  pulseSpeed?: number
  /** Enables parallax, the pointer light, beam echoes and click pulses. */
  interactive?: boolean
  /** How far stars shift toward the pointer, by depth (0 = off). */
  parallax?: number
  /** Brightness of the soft light around the pointer (0 = off). */
  pointerLight?: number
  /** A beam crossing the pointer pings a small echo ring. */
  pointerEcho?: boolean
  clickPulses?: boolean
  /** Called whenever a pulse is sent. */
  onPulse?: (source: PulsarBeamPulseSource) => void
  seed?: number
  /** Stops the rotation. Pulses and the pointer still respond. */
  paused?: boolean
  /** Maximum device pixel ratio. */
  dpr?: number
  /** Shows a still frame when the user prefers reduced motion. */
  respectReducedMotion?: boolean
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}

const GLOW = ["#7a7a7a", "#ffffff", "#ffffff"]
const INK = ["#9a9a9a", "#1a1a1a", "#000000"]
const MAX_RIPPLES = 8
const TURN_SECONDS = 8 // one rotation at speed 1

// Shared uniforms and the beam/pulse math used by both the haze and the dots.
const COMMON = `
uniform vec2 u_res, u_center;
uniform float u_beam, u_dir, u_count, u_width, u_len, u_glow, u_R, u_S, u_ringV, u_ringW;
uniform vec4 u_rip[${MAX_RIPPLES}]; // x, y (px), age (s), strength
float wrap(float x, float p) { return x - p * floor(x / p); }
// x: beam (0–1), y: wake behind the beam (0–1). rel is in px from the pulsar, y down.
vec2 sweep(vec2 rel, float widen) {
  float period = 6.2831853 / u_count;
  float phi = atan(rel.y, rel.x);
  float behind = wrap((u_beam - phi) * u_dir, period);
  float off = min(behind, period - behind);
  float w = u_width * widen;
  float cone = exp(-off * off / (w * w));
  // The wake fades to nothing by the time the next beam arrives.
  float wake = u_glow > 0.0 ? exp(-behind / (u_glow * 0.75)) * (1.0 - cone) * (1.0 - behind / period) : 0.0;
  return vec2(cone, wake);
}
// x: ring brightness, y: outward push (px). p is in px from the top-left corner.
vec2 rings(vec2 p, float band) {
  vec2 o = vec2(0.0);
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 R = u_rip[i];
    if (R.w > 0.0) {
      float d = length(p - R.xy);
      float rad = R.z * u_ringV;
      float g = exp(-pow((d - rad) / (u_ringW * band), 2.0)) * R.w * exp(-R.z * 0.75) * smoothstep(0.0, 0.15, R.z);
      o += vec2(g, g * 7.0);
    }
  }
  return o;
}
`

const DOT_VERT = `
precision highp float;
attribute vec4 a_p; // x, y (unit disk), depth, random
attribute float a_k; // 0 star, 1 core
uniform float u_t, u_tw, u_drift, u_dot, u_int, u_ink, u_dpr, u_core, u_flash;
uniform vec2 u_par;
uniform vec3 u_ptr; // x, y (px), strength
uniform vec3 u_c0, u_c1, u_c2;
${COMMON}
varying vec3 v_c;
varying float v_a;

void main() {
  float depth = a_p.z, rnd = a_p.w;
  vec2 rel;
  float lit, wake, base, size;
  vec3 col;
  if (a_k > 0.5) {
    // Core cloud: co-rotates with the beams and bunches up along the beam axis.
    float a = a_p.y * 6.2831853 + u_beam;
    float r = u_S * 0.05 * u_core * (0.35 + a_p.x * 1.3);
    rel = vec2(cos(a), sin(a)) * r;
    vec2 sw = sweep(rel, 2.4);
    lit = sw.x;
    wake = 0.0;
    base = 0.55 + 0.45 * sin(u_t * 3.0 + rnd * 30.0);
    size = 0.8 + rnd * 0.9;
  } else {
    float ang = u_t * u_drift * (0.02 + 0.05 * depth);
    float c = cos(ang), s = sin(ang);
    rel = mat2(c, s, -s, c) * a_p.xy * u_R;
    rel += u_par * (0.25 + depth);
    vec2 sw = sweep(rel, 1.0);
    float r = length(rel);
    float reach = 0.25 + 0.75 * exp(-r / max(u_len * u_R, 1.0));
    lit = sw.x * reach * (1.0 + u_flash * 1.5);
    wake = sw.y * reach;
    base = (0.22 + 0.3 * depth) * (1.0 - u_tw * 0.5 + u_tw * 0.5 * sin(u_t * (0.6 + rnd * 1.8) + rnd * 40.0));
    size = 0.6 + depth * 0.9 + (rnd > 0.97 ? 0.8 : 0.0);
  }
  vec2 world = u_center + rel;
  vec2 rg = rings(world, 1.0);
  vec2 away = world - u_center;
  world += away / max(length(away), 1.0) * rg.y;
  vec2 pd = world - u_ptr.xy;
  float pl = u_ptr.z * exp(-dot(pd, pd) / (u_S * u_S * 0.08));

  float bright = base + lit * 1.6 + wake * 1.3 + rg.x * 1.4 + pl * 0.8;
  float heat = clamp(lit + wake * 0.6 + rg.x + pl * 0.5, 0.0, 1.0);
  col = a_k > 0.5 ? mix(u_c1, u_c2, 0.5 + 0.5 * lit) : mix(u_c0, u_c1, heat);

  gl_Position = vec4(world.x / u_res.x * 2.0 - 1.0, 1.0 - world.y / u_res.y * 2.0, 0.0, 1.0);
  gl_PointSize = max(1.0, 1.5 * u_dot * u_dpr * size * (1.0 + min(lit + rg.x, 1.5) * 0.6));
  v_c = col;
  v_a = clamp(bright * u_int * mix(0.75, 0.6, u_ink), 0.0, 1.0);
}
`

const DOT_FRAG = `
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

const HAZE_VERT = `
attribute vec2 a_q;
void main() { gl_Position = vec4(a_q, 0.0, 1.0); }
`

const HAZE_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_dpr, u_hz, u_core, u_flash, u_int, u_ink;
uniform vec3 u_c1, u_c2;
${COMMON}
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y * u_dpr - gl_FragCoord.y) / u_dpr;
  vec2 rel = p - u_center;
  float r = length(rel);
  vec2 sw = sweep(rel, 1.7);
  float fall = exp(-r / max(u_len * u_R * 0.6, 1.0));
  // The beam is a cone: it starts as a needle at the star and opens outward.
  float beam = (sw.x + sw.y * 0.4) * fall * smoothstep(0.0, u_S * 0.03 * u_core, r) * u_hz * (0.22 + u_flash * 0.3);
  float cs = u_S * 0.05 * u_core;
  float core = exp(-r / (cs * 0.3)) * 1.4 + exp(-r / (cs * 1.1)) * 0.35 + exp(-r / (cs * 4.0)) * (0.12 + u_flash * 0.45);
  float ring = rings(p, 1.6).x * 0.1;
  float a = clamp((beam + core + ring) * u_int * mix(1.0, 0.7, u_ink), 0.0, 1.0);
  vec3 c = mix(u_c1, u_c2, clamp(core * 1.5, 0.0, 1.0));
  gl_FragColor = vec4(c * a, a);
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

/** Packs (x, y, depth, random, kind) per dot. Stars fill a unit disk; the core cloud stores (radius, angle). */
function buildDots(stars: number, seed: number) {
  const rand = mulberry32(seed * 7919 + 101)
  const core = 260
  const out = new Float32Array((stars + core) * 5)
  let o = 0
  for (let i = 0; i < stars; i++) {
    const r = Math.sqrt(rand())
    const a = rand() * 6.2832
    out.set([Math.cos(a) * r, Math.sin(a) * r, Math.pow(rand(), 1.8), rand(), 0], o)
    o += 5
  }
  for (let i = 0; i < core; i++) {
    out.set([Math.pow(rand(), 1.5), rand(), 1, rand(), 1], o)
    o += 5
  }
  return out
}

let probeCtx: CanvasRenderingContext2D | null | undefined
/** Resolves any CSS color (including `var(--x)` and oklch) to RGBA 0–1, in the context of `el`. */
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
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

function compile(gl: WebGLRenderingContext, vert: string, frag: string) {
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader")
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? "link")
  return prog
}

const UNIFORMS = [
  "res", "center", "beam", "dir", "count", "width", "len", "glow", "R", "S", "ringV", "ringW", "rip",
  "t", "tw", "drift", "dot", "int", "ink", "dpr", "core", "flash", "par", "ptr", "c0", "c1", "c2", "soft", "hz",
]

export const PulsarBeam = React.forwardRef<PulsarBeamHandle, PulsarBeamProps>(function PulsarBeam(props, ref) {
  const { className, style, children, backgroundColor = "#0a0a0a" } = props
  const rootRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const propsRef = React.useRef(props)
  propsRef.current = props
  // source null = an internal echo that does not call onPulse.
  const pulseRef = React.useRef<(x?: number, y?: number, strength?: number, source?: PulsarBeamPulseSource | null) => void>(() => {})
  const rethemeRef = React.useRef(() => {})
  const [failed, setFailed] = React.useState(false)

  React.useImperativeHandle(ref, () => ({ pulse: (x, y, strength) => pulseRef.current(x, y, strength, "api") }), [])

  React.useEffect(() => {
    const root = rootRef.current!
    const canvas = canvasRef.current!
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
    if (!gl) {
      setFailed(true)
      return
    }

    type Pass = { prog: WebGLProgram; loc: Record<string, WebGLUniformLocation | null> }
    let dots: Pass
    let haze: Pass
    let dotBuf: WebGLBuffer | null = null
    let quadBuf: WebGLBuffer | null = null
    let attr = { p: 0, k: 0, q: 0 }
    let count = 0
    let geometryKey = ""

    const pass = (vert: string, frag: string): Pass => {
      const prog = compile(gl, vert, frag)
      return { prog, loc: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, `u_${n}`)])) }
    }
    const setup = () => {
      dots = pass(DOT_VERT, DOT_FRAG)
      haze = pass(HAZE_VERT, HAZE_FRAG)
      attr = { p: gl.getAttribLocation(dots.prog, "a_p"), k: gl.getAttribLocation(dots.prog, "a_k"), q: gl.getAttribLocation(haze.prog, "a_q") }
      dotBuf = gl.createBuffer()
      quadBuf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      geometryKey = ""
      gl.enable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
    }

    const s = {
      w: 0,
      h: 0,
      dpr: 1,
      t: 0,
      beam: 0,
      turns: 0,
      last: performance.now(),
      raf: 0,
      drawing: false, // pulses sent from inside draw() must not repaint re-entrantly
      visible: true,
      reduced: false,
      ink: false,
      flash: 0,
      colors: [] as number[][],
      pointer: { x: 0, y: 0, nx: 0, ny: 0, inside: false },
      light: 0,
      parallax: { x: 0, y: 0 },
      echo: -1, // last wake distance at the pointer, to detect a beam crossing
      ripples: [] as { x: number; y: number; t0: number; w: number }[],
    }
    s.beam = ((propsRef.current.angle ?? 25) * Math.PI) / 180

    const theme = () => {
      const p = propsRef.current
      const bg = resolveColor(root, p.backgroundColor ?? "#0a0a0a")
      const surface = bg[3] < 0.5 ? resolveColor(root, getComputedStyle(root).color) : bg
      // Light text means a dark surface when the background is transparent.
      const dark = bg[3] < 0.5 ? luminance(surface) > 0.5 : luminance(surface) < 0.5
      s.ink = p.appearance === "ink" || (p.appearance !== "glow" && !dark)
      const base = s.ink ? INK : GLOW
      s.colors = [0, 1, 2].map((i) => resolveColor(root, p.colors?.[i] ?? (i === 2 && p.colors?.[1] ? p.colors[1] : base[i])).slice(0, 3))
    }

    const resize = () => {
      const p = propsRef.current
      const rect = root.getBoundingClientRect()
      s.w = Math.max(1, rect.width)
      s.h = Math.max(1, rect.height)
      s.dpr = Math.min(window.devicePixelRatio || 1, p.dpr ?? 2)
      canvas.width = Math.round(s.w * s.dpr)
      canvas.height = Math.round(s.h * s.dpr)
    }

    const centerPx = () => {
      const [cx, cy] = propsRef.current.center ?? [0.5, 0.5]
      return { x: s.w * cx, y: s.h * cy }
    }
    /** Radius that covers the whole container from the pulsar, wherever it sits. */
    const reach = () => {
      const c = centerPx()
      return Math.hypot(Math.max(c.x, s.w - c.x), Math.max(c.y, s.h - c.y)) + 24
    }

    const now = () => performance.now() / 1000

    const draw = (time: number) => {
      const p = propsRef.current
      if (Math.min(window.devicePixelRatio || 1, p.dpr ?? 2) !== s.dpr) resize()
      const dt = Math.min((time - s.last) / 1000, 0.05)
      s.last = time
      const still = s.reduced && p.respectReducedMotion !== false
      const speed = p.speed ?? 1
      const nBeams = clamp(Math.round(p.beams ?? 2), 1, 4)
      const period = (Math.PI * 2) / nBeams
      if (!still) s.t += dt
      if (!p.paused && !still) {
        const step = (dt * speed * Math.PI * 2) / TURN_SECONDS
        s.beam += step
        s.turns += Math.abs(step) / (Math.PI * 2)
        const every = p.pulseEvery ?? 1
        if (every > 0 && s.turns >= every) {
          s.turns -= every
          pulseRef.current(undefined, undefined, 0.55, "auto")
        }
      }
      s.flash *= Math.exp(-dt * 3)

      const R = reach()
      const area = R * R
      const key = `${p.density ?? 1}|${p.seed ?? 0}|${Math.round(clamp(area / 260000, 0.5, 4) * 4)}`
      if (key !== geometryKey) {
        geometryKey = key
        const n = Math.round(5200 * clamp(p.density ?? 1, 0.2, 3) * clamp(area / 260000, 0.5, 4))
        const data = buildDots(n, p.seed ?? 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf)
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
        count = data.length / 5
      }

      const interactive = p.interactive !== false && !still
      const ease = 1 - Math.exp(-dt * 5)
      const c = centerPx()
      s.light += ((s.pointer.inside && interactive ? (p.pointerLight ?? 1) : 0) - s.light) * ease
      const par = interactive ? (p.parallax ?? 1) * 14 : 0
      s.parallax.x += (s.pointer.nx * par - s.parallax.x) * ease * 0.6
      s.parallax.y += (s.pointer.ny * par - s.parallax.y) * ease * 0.6

      // A beam crossing the pointer pings an echo there.
      if (interactive && s.pointer.inside && p.pointerEcho !== false && !p.paused && speed !== 0) {
        const phi = Math.atan2(s.pointer.y - c.y, s.pointer.x - c.x)
        const behind = ((((s.beam - phi) * Math.sign(speed)) % period) + period) % period
        if (s.echo >= 0 && behind < s.echo && s.echo - behind > period / 2) pulseRef.current(s.pointer.x, s.pointer.y, 0.4, null)
        s.echo = behind
      } else s.echo = -1

      const t = now()
      s.ripples = s.ripples.filter((r) => t - r.t0 < 5)
      const rip = new Float32Array(MAX_RIPPLES * 4)
      s.ripples.slice(-MAX_RIPPLES).forEach((r, i) => rip.set([r.x, r.y, t - r.t0, r.w], i * 4))

      const S = Math.min(s.w, s.h) / 2
      const uniforms = (L: Pass["loc"]) => {
        gl.uniform2f(L.res, s.w, s.h)
        gl.uniform2f(L.center, c.x, c.y)
        gl.uniform1f(L.beam, s.beam)
        gl.uniform1f(L.dir, Math.sign(speed) || 1)
        gl.uniform1f(L.count, nBeams)
        gl.uniform1f(L.width, (clamp(p.beamWidth ?? 8, 1, 60) * Math.PI) / 180)
        gl.uniform1f(L.len, clamp(p.beamLength ?? 1, 0.2, 3))
        gl.uniform1f(L.glow, clamp(p.afterglow ?? 1, 0, 3))
        gl.uniform1f(L.R, R)
        gl.uniform1f(L.S, S)
        gl.uniform1f(L.ringV, R * 0.32 * clamp(p.pulseSpeed ?? 1, 0.3, 3))
        gl.uniform1f(L.ringW, 10 + S * 0.03)
        gl.uniform4fv(L.rip, rip)
        gl.uniform1f(L.int, p.intensity ?? 1)
        gl.uniform1f(L.ink, s.ink ? 1 : 0)
        gl.uniform1f(L.dpr, s.dpr)
        gl.uniform1f(L.core, clamp(p.coreSize ?? 1, 0.3, 3))
        gl.uniform1f(L.flash, s.flash)
        gl.uniform3fv(L.c0, s.colors[0])
        gl.uniform3fv(L.c1, s.colors[1])
        gl.uniform3fv(L.c2, s.colors[2])
      }

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFunc(gl.ONE, s.ink ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE)

      gl.useProgram(haze.prog)
      uniforms(haze.loc)
      gl.uniform1f(haze.loc.hz, Math.max(p.beamIntensity ?? 1, 0))
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.disableVertexAttribArray(attr.p)
      gl.disableVertexAttribArray(attr.k)
      gl.enableVertexAttribArray(attr.q)
      gl.vertexAttribPointer(attr.q, 2, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.disableVertexAttribArray(attr.q)

      gl.useProgram(dots.prog)
      uniforms(dots.loc)
      const L = dots.loc
      gl.uniform1f(L.t, s.t)
      gl.uniform1f(L.tw, clamp(p.twinkle ?? 0.6, 0, 1))
      gl.uniform1f(L.drift, p.drift ?? 1)
      gl.uniform1f(L.dot, p.dotSize ?? 1)
      gl.uniform1f(L.soft, p.softness ?? 0.5)
      gl.uniform2f(L.par, s.parallax.x, s.parallax.y)
      gl.uniform3f(L.ptr, s.pointer.x, s.pointer.y, s.light)
      gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf)
      gl.enableVertexAttribArray(attr.p)
      gl.vertexAttribPointer(attr.p, 4, gl.FLOAT, false, 20, 0)
      gl.enableVertexAttribArray(attr.k)
      gl.vertexAttribPointer(attr.k, 1, gl.FLOAT, false, 20, 16)
      gl.drawArrays(gl.POINTS, 0, count)
    }

    const frame = (time: number) => {
      s.raf = 0
      s.drawing = true
      try {
        draw(time)
      } finally {
        s.drawing = false
      }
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
      if (gl.isContextLost() || s.drawing) return
      s.drawing = true
      try {
        draw(performance.now())
      } finally {
        s.drawing = false
      }
    }

    pulseRef.current = (x, y, strength = 1, source = "api") => {
      const fromStar = x == null || y == null
      const c = centerPx()
      s.ripples.push({ x: fromStar ? c.x : x, y: fromStar ? c.y : y, t0: now(), w: strength })
      if (fromStar) s.flash = Math.min(1.5, s.flash + strength)
      if (source) propsRef.current.onPulse?.(source)
      if (!s.raf) paint()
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
      Object.assign(s.pointer, { x, y, nx: (x / s.w) * 2 - 1, ny: (y / s.h) * 2 - 1, inside: true })
    }
    const onLeave = () => {
      s.pointer.inside = false
      s.pointer.nx = s.pointer.ny = 0
    }
    const onDown = (e: PointerEvent) => {
      const p = propsRef.current
      // Clicks on the overlaid controls (buttons, links, inputs) are theirs, not the background's.
      if ((e.target as Element).closest?.("a,button,input,select,textarea,label,[role=button],[contenteditable=true]")) return
      if (e.button !== 0 || p.interactive === false || p.clickPulses === false || (s.reduced && p.respectReducedMotion !== false)) return
      const rect = root.getBoundingClientRect()
      pulseRef.current(e.clientX - rect.left, e.clientY - rect.top, 1, "click")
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
  const beamColor = props.colors?.[1] ?? (backgroundColor === "transparent" ? "currentColor" : GLOW[1])
  const startAngle = (props.angle ?? 25) + 90 // conic-gradient 0° points up

  return (
    <div
      ref={rootRef}
      className={["relative isolate overflow-hidden", className].filter(Boolean).join(" ")}
      style={{ background: backgroundColor, ...style }}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      {failed && (
        // No WebGL: static CSS beams and core.
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background: `radial-gradient(circle at ${fx}% ${fy}%, ${beamColor} 0, transparent 3%), repeating-conic-gradient(from ${startAngle - 4}deg at ${fx}% ${fy}%, ${beamColor} 0deg, transparent 8deg, transparent 180deg)`,
            maskImage: `radial-gradient(circle at ${fx}% ${fy}%, #000, transparent 70%)`,
          }}
        />
      )}
      {children != null && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  )
})

export default PulsarBeam
