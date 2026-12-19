import * as React from "react"
import { EventHorizon, type EventHorizonHandle } from "@/components/ui/event-horizon"
import eventHorizonSource from "@/components/ui/event-horizon.tsx?raw"

export type Values = Record<string, unknown>

export type Control =
  | { key: string; type: "range"; min: number; max: number; step: number; unit?: string }
  | { key: string; type: "toggle" }
  | { key: string; type: "colors"; count: number }
  | { key: string; type: "color" }

export type PropDoc = { name: string; type: string; default: string; description: string }

export type Entry = {
  slug: string
  name: string
  category: string
  tagline: string
  source: string
  usage: string
  defaults: Values
  controls: Control[]
  presets: { name: string; values: Values }[]
  props: PropDoc[]
  Preview: (props: { values: Values }) => React.ReactNode
}

const isLight = (color: unknown) => {
  const m = typeof color === "string" && /^#([0-9a-f]{6})$/i.exec(color)
  if (!m) return null
  const n = parseInt(m[1], 16)
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 128
}

function EventHorizonPreview({ values }: { values: Values }) {
  const ref = React.useRef<EventHorizonHandle>(null)
  const light = isLight(values.backgroundColor)
  const text = light === null ? "text-foreground" : light ? "text-neutral-950" : "text-white"
  const sub = light === null ? "text-muted-foreground" : light ? "text-neutral-500" : "text-white/60"
  const chip =
    light === null
      ? "border-border bg-card/60 hover:bg-card"
      : light
        ? "border-black/10 bg-black/5 hover:bg-black/10"
        : "border-white/15 bg-white/10 hover:bg-white/20"
  return (
    <EventHorizon ref={ref} {...values} className="h-full w-full">
      <div className="pointer-events-none flex h-full flex-col items-center justify-end gap-3 px-6 pb-8 text-center sm:pb-10">
        <p className={`text-[11px] uppercase tracking-[0.2em] ${sub}`}>Singularity KIT</p>
        <h2 className={`max-w-md text-2xl font-semibold tracking-tight sm:text-4xl ${text}`}>Beyond the event horizon</h2>
        <button
          id="send-wave"
          type="button"
          onClick={() => ref.current?.pulse(undefined, undefined, 1.4)}
          className={`pointer-events-auto mt-1 rounded-full border px-4 py-2 text-sm font-medium backdrop-blur transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${chip} ${text}`}
        >
          Send a gravitational wave
        </button>
      </div>
    </EventHorizon>
  )
}

const eventHorizon: Entry = {
  slug: "event-horizon",
  name: "Event Horizon",
  category: "Backgrounds",
  tagline: "A lensed black hole of glowing dots: its accretion disk bends over the shadow, and clicks send gravitational waves.",
  source: eventHorizonSource,
  usage: `import { EventHorizon } from "@/components/ui/event-horizon"

export function Hero() {
  return (
    <EventHorizon className="h-[560px]" lensing={1} arms={3}>
      <h1>Beyond the event horizon</h1>
    </EventHorizon>
  )
}

// Follow your shadcn theme: ink dots on light, glow on dark.
<EventHorizon backgroundColor="transparent" colors={["var(--color-primary)"]} />

// Trigger a wave from code (form submit, success state, …).
const ref = useRef<EventHorizonHandle>(null)
ref.current?.pulse()`,
  defaults: {
    colors: ["#6A4BFF", "#B8A6FF", "#FFF1E6"],
    backgroundColor: "#0a0a0a",
    center: [0.5, 0.4],
    density: 1,
    dotSize: 1,
    horizon: 1,
    lensing: 1,
    doppler: 1,
    arms: 3,
    turbulence: 1,
    thickness: 1,
    softness: 0.6,
    intensity: 1,
    colorShift: 0,
    tilt: 12,
    turn: 0,
    roll: -10,
    zoom: 1,
    speed: 1,
    brush: 1,
    brushRadius: 0.25,
    parallax: 1,
    seed: 0,
    interactive: true,
    clickRipples: true,
    paused: false,
  },
  controls: [
    { key: "colors", type: "colors", count: 3 },
    { key: "backgroundColor", type: "color" },
    { key: "density", type: "range", min: 0.2, max: 2.5, step: 0.1 },
    { key: "dotSize", type: "range", min: 0.5, max: 3, step: 0.1 },
    { key: "horizon", type: "range", min: 0.5, max: 2, step: 0.05 },
    { key: "lensing", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "doppler", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "arms", type: "range", min: 0, max: 8, step: 1 },
    { key: "turbulence", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "thickness", type: "range", min: 0, max: 3, step: 0.1 },
    { key: "softness", type: "range", min: 0, max: 1, step: 0.05 },
    { key: "intensity", type: "range", min: 0.2, max: 2, step: 0.05 },
    { key: "colorShift", type: "range", min: -1, max: 1, step: 0.05 },
    { key: "tilt", type: "range", min: -90, max: 90, step: 1, unit: "°" },
    { key: "turn", type: "range", min: -180, max: 180, step: 1, unit: "°" },
    { key: "roll", type: "range", min: -180, max: 180, step: 1, unit: "°" },
    { key: "zoom", type: "range", min: 0.4, max: 2, step: 0.05 },
    { key: "speed", type: "range", min: -3, max: 3, step: 0.1 },
    { key: "brush", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "brushRadius", type: "range", min: 0.05, max: 0.8, step: 0.01 },
    { key: "parallax", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "seed", type: "range", min: 0, max: 100, step: 1 },
    { key: "interactive", type: "toggle" },
    { key: "clickRipples", type: "toggle" },
    { key: "paused", type: "toggle" },
  ],
  presets: [
    { name: "Violet", values: {} },
    { name: "Ink", values: { backgroundColor: "#FAFAFA", colors: ["#A78BFA", "#4C1DD8", "#14082F"] } },
    { name: "Gargantua", values: { colors: ["#B4471A", "#FFB463", "#FFF6E8"], backgroundColor: "#050403", arms: 0, tilt: 6, doppler: 1.4, thickness: 0.6 } },
    { name: "Face-on", values: { tilt: 68, roll: 0, arms: 4, lensing: 0.6, colors: ["#1E6BFF", "#7FE7FF", "#F2FFFF"], backgroundColor: "#03060d" } },
    { name: "Theme", values: { backgroundColor: "transparent", colors: ["var(--color-primary)"] } },
  ],
  props: [
    { name: "colors", type: "string[]", default: "violet glow / ink", description: "Outer disk, inner disk and core. Any CSS color, including var(--color-primary). Missing entries are filled in from the default palette." },
    { name: "backgroundColor", type: "string", default: '"#0a0a0a"', description: 'Any CSS color. "transparent" sits on the page and follows its light/dark theme.' },
    { name: "appearance", type: '"auto" | "glow" | "ink"', default: '"auto"', description: "Additive glowing dots for dark surfaces or ink dots for light ones. Auto chooses from the background." },
    { name: "center", type: "[number, number]", default: "[0.5, 0.5]", description: "Position of the singularity as fractions of the width and height. Useful for heroes with text on one side." },
    { name: "density", type: "number", default: "1", description: "Number of dots, 0.2–2.5 (36k at 1)." },
    { name: "dotSize", type: "number", default: "1", description: "Dot size multiplier." },
    { name: "horizon", type: "number", default: "1", description: "Size of the black shadow." },
    { name: "lensing", type: "number", default: "1", description: "How strongly the far side of the disk bends over and under the shadow. 0 turns it off." },
    { name: "doppler", type: "number", default: "1", description: "Brightness and heat difference between the approaching and receding sides." },
    { name: "arms", type: "number", default: "3", description: "Number of spiral arms. 0 for a smooth disk." },
    { name: "turbulence", type: "number", default: "1", description: "Radial wobble of the orbiting dots." },
    { name: "thickness", type: "number", default: "1", description: "Vertical thickness of the disk." },
    { name: "softness", type: "number", default: "0.6", description: "0 for crisp dots, 1 for a soft glow." },
    { name: "intensity", type: "number", default: "1", description: "Overall brightness." },
    { name: "colorShift", type: "number", default: "0", description: "Shifts the palette toward the core (positive) or the outer color (negative)." },
    { name: "tilt / turn / roll", type: "number", default: "12 / 0 / -10", description: "Disk orientation in degrees. Tilt 0 is edge-on and 90 is face-on." },
    { name: "zoom", type: "number", default: "1", description: "Scale of the disk." },
    { name: "speed", type: "number", default: "1", description: "Orbit speed. 0 freezes the disk; negative values reverse it." },
    { name: "interactive", type: "boolean", default: "true", description: "Enables the brush, parallax and click ripples." },
    { name: "brush", type: "number", default: "1", description: "How strongly the pointer pushes dots aside. 0 turns it off." },
    { name: "brushRadius", type: "number", default: "0.25", description: "Brush radius, relative to the disk radius." },
    { name: "parallax", type: "number", default: "1", description: "How far the view turns toward the pointer." },
    { name: "clickRipples", type: "boolean", default: "true", description: "Each click sends a gravitational wave that lights the dots it passes. Rapid clicks stack." },
    { name: "seed", type: "number", default: "0", description: "Changes the random layout of the dots." },
    { name: "paused", type: "boolean", default: "false", description: "Freezes the orbit. The pointer and ripples still respond." },
    { name: "dpr", type: "number", default: "2", description: "Maximum device pixel ratio." },
    { name: "respectReducedMotion", type: "boolean", default: "true", description: "Shows a still frame when the user prefers reduced motion." },
    { name: "ref", type: "EventHorizonHandle", default: "—", description: "pulse(x?, y?, strength?) sends a wave from code. Coordinates are pixels within the component; omit them to start at the singularity." },
    { name: "className / style / children", type: "—", default: "—", description: "Give the root a height. Children render above the canvas." },
  ],
  Preview: EventHorizonPreview,
}

export const registry: Entry[] = [eventHorizon]
