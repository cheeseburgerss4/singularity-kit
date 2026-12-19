import * as React from "react"
import { PulsarBeam, type PulsarBeamHandle } from "@/components/ui/pulsar-beam"
import source from "@/components/ui/pulsar-beam.tsx?raw"
import type { Entry, Values } from "../registry"
import { isLight } from "./shared"

function PulsarBeamPreview({ values }: { values: Values }) {
  const ref = React.useRef<PulsarBeamHandle>(null)
  const [pulses, setPulses] = React.useState(0)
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
    <PulsarBeam ref={ref} {...values} onPulse={(src) => src !== "auto" && setPulses((n) => n + 1)} className="h-full w-full">
      <div className="pointer-events-none flex h-full flex-col items-center justify-end gap-3 px-6 pb-8 text-center sm:pb-10">
        <p className={`text-[11px] uppercase tracking-[0.2em] ${sub}`}>Singularity KIT</p>
        <h2 className={`max-w-md text-2xl font-semibold tracking-tight sm:text-4xl ${text}`}>Keep perfect time</h2>
        <button
          id="send-pulse"
          type="button"
          onClick={() => ref.current?.pulse(undefined, undefined, 1.4)}
          className={`pointer-events-auto mt-1 rounded-full border px-4 py-2 text-sm font-medium backdrop-blur transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${chip} ${text}`}
        >
          Send a pulse
        </button>
        <p role="status" aria-live="polite" className={`text-xs tabular-nums ${sub}`}>
          {pulses === 0 ? "Click anywhere to send a pulse" : `${pulses} pulse${pulses === 1 ? "" : "s"} sent`}
        </p>
      </div>
    </PulsarBeam>
  )
}

export const pulsarBeam: Entry = {
  slug: "pulsar-beam",
  name: "Pulsar Beam",
  category: "Backgrounds",
  tagline: "A spinning neutron star sweeps lighthouse beams across a dot starfield. Stars flare as a beam passes, and clicks send timing pulses.",
  source,
  usage: `import { PulsarBeam } from "@/components/ui/pulsar-beam"

export function Hero() {
  return (
    <PulsarBeam className="h-[560px]" beams={2} afterglow={1}>
      <h1>Keep perfect time</h1>
    </PulsarBeam>
  )
}

// Follow your shadcn theme: ink dots on light, glow on dark.
<PulsarBeam backgroundColor="transparent" colors={["var(--color-muted-foreground)", "var(--color-primary)"]} />

// Send a pulse from code (form submit, success state, …) and listen for pulses.
const ref = useRef<PulsarBeamHandle>(null)
ref.current?.pulse()
<PulsarBeam ref={ref} onPulse={(source) => console.log(source)} />`,
  defaults: {
    colors: ["#7a7a7a", "#ffffff", "#ffffff"],
    backgroundColor: "#0a0a0a",
    center: [0.5, 0.4],
    density: 1,
    dotSize: 1,
    beams: 2,
    beamWidth: 8,
    beamLength: 1,
    beamIntensity: 1,
    afterglow: 1,
    angle: 25,
    speed: 1,
    coreSize: 1,
    twinkle: 0.6,
    drift: 1,
    softness: 0.5,
    intensity: 1,
    pulseEvery: 1,
    pulseSpeed: 1,
    parallax: 1,
    pointerLight: 1,
    seed: 0,
    interactive: true,
    pointerEcho: true,
    clickPulses: true,
    paused: false,
  },
  controls: [
    { key: "colors", type: "colors", count: 3 },
    { key: "backgroundColor", type: "color" },
    { key: "density", type: "range", min: 0.2, max: 3, step: 0.1 },
    { key: "dotSize", type: "range", min: 0.5, max: 3, step: 0.1 },
    { key: "beams", type: "range", min: 1, max: 4, step: 1 },
    { key: "beamWidth", type: "range", min: 1, max: 40, step: 1, unit: "°" },
    { key: "beamLength", type: "range", min: 0.2, max: 3, step: 0.05 },
    { key: "beamIntensity", type: "range", min: 0, max: 3, step: 0.05 },
    { key: "afterglow", type: "range", min: 0, max: 3, step: 0.05 },
    { key: "angle", type: "range", min: -180, max: 180, step: 1, unit: "°" },
    { key: "speed", type: "range", min: -4, max: 4, step: 0.1 },
    { key: "coreSize", type: "range", min: 0.3, max: 3, step: 0.05 },
    { key: "twinkle", type: "range", min: 0, max: 1, step: 0.05 },
    { key: "drift", type: "range", min: 0, max: 5, step: 0.1 },
    { key: "softness", type: "range", min: 0, max: 1, step: 0.05 },
    { key: "intensity", type: "range", min: 0.2, max: 2, step: 0.05 },
    { key: "pulseEvery", type: "range", min: 0, max: 4, step: 0.5 },
    { key: "pulseSpeed", type: "range", min: 0.3, max: 3, step: 0.1 },
    { key: "parallax", type: "range", min: 0, max: 3, step: 0.1 },
    { key: "pointerLight", type: "range", min: 0, max: 2, step: 0.05 },
    { key: "seed", type: "range", min: 0, max: 100, step: 1 },
    { key: "interactive", type: "toggle" },
    { key: "pointerEcho", type: "toggle" },
    { key: "clickPulses", type: "toggle" },
    { key: "paused", type: "toggle" },
  ],
  presets: [
    { name: "Mono", values: {} },
    { name: "Ink", values: { backgroundColor: "#FAFAFA", colors: ["#9a9a9a", "#1a1a1a", "#000000"] } },
    { name: "Lighthouse", values: { beams: 1, beamWidth: 14, afterglow: 2.2, speed: 0.6, beamIntensity: 1.6, pulseEvery: 0, density: 1.4 } },
    { name: "Magnetar", values: { beams: 4, beamWidth: 4, speed: 2.4, afterglow: 0.5, coreSize: 1.8, pulseEvery: 0.5, pulseSpeed: 1.6, intensity: 1.2 } },
    { name: "Theme", values: { backgroundColor: "transparent", colors: [] } },
  ],
  props: [
    { name: "colors", type: "string[]", default: "white glow / black ink", description: "Resting stars, lit stars and beams, and the core. Any CSS color, including var(--color-primary). Missing entries use the monochrome palette." },
    { name: "backgroundColor", type: "string", default: '"#0a0a0a"', description: 'Any CSS color. "transparent" sits on the page and follows its light/dark theme.' },
    { name: "appearance", type: '"auto" | "glow" | "ink"', default: '"auto"', description: "Additive glowing dots for dark surfaces or ink dots for light ones. Auto chooses from the background." },
    { name: "center", type: "[number, number]", default: "[0.5, 0.5]", description: "Position of the pulsar as fractions of the width and height." },
    { name: "density", type: "number", default: "1", description: "Number of stars, 0.2–3. Scales with the container area." },
    { name: "dotSize", type: "number", default: "1", description: "Dot size multiplier." },
    { name: "beams", type: "number", default: "2", description: "Number of beams, 1–4, evenly spaced. A real pulsar has two." },
    { name: "beamWidth", type: "number", default: "8", description: "Angular width of each beam, in degrees." },
    { name: "beamLength", type: "number", default: "1", description: "How far the beams reach before fading, relative to the container." },
    { name: "beamIntensity", type: "number", default: "1", description: "Brightness of the beam haze. 0 shows the beam only through the stars it lights." },
    { name: "afterglow", type: "number", default: "1", description: "Length of the glowing wake that stars leave behind each beam. 0 turns it off." },
    { name: "angle", type: "number", default: "25", description: "Starting beam angle in degrees (0 points right, clockwise). Also the still frame for reduced motion." },
    { name: "speed", type: "number", default: "1", description: "Rotation speed. 1 is one turn every 8 s; negative values spin the other way; 0 stops the beams." },
    { name: "coreSize", type: "number", default: "1", description: "Size of the neutron star and its glow." },
    { name: "twinkle", type: "number", default: "0.6", description: "How much resting stars twinkle, 0–1." },
    { name: "drift", type: "number", default: "1", description: "Slow orbit of the star field around the pulsar. 0 keeps it still." },
    { name: "softness", type: "number", default: "0.5", description: "0 for crisp dots, 1 for a soft glow." },
    { name: "intensity", type: "number", default: "1", description: "Overall brightness." },
    { name: "pulseEvery", type: "number", default: "1", description: "The star sends a faint timing pulse every N turns. 0 turns it off." },
    { name: "pulseSpeed", type: "number", default: "1", description: "Travel speed of pulse rings." },
    { name: "interactive", type: "boolean", default: "true", description: "Enables parallax, the pointer light, beam echoes and click pulses." },
    { name: "parallax", type: "number", default: "1", description: "How far stars shift toward the pointer; nearer stars move more." },
    { name: "pointerLight", type: "number", default: "1", description: "Brightness of the soft light around the pointer." },
    { name: "pointerEcho", type: "boolean", default: "true", description: "When a beam crosses the pointer, a small echo ring pings there." },
    { name: "clickPulses", type: "boolean", default: "true", description: "Each click sends a pulse ring that lights and pushes the stars it passes." },
    { name: "onPulse", type: '(source: "click" | "auto" | "api") => void', default: "—", description: "Called whenever a pulse is sent (not for pointer echoes)." },
    { name: "seed", type: "number", default: "0", description: "Changes the random layout of the stars." },
    { name: "paused", type: "boolean", default: "false", description: "Stops the rotation. Pulses and the pointer still respond." },
    { name: "dpr", type: "number", default: "2", description: "Maximum device pixel ratio." },
    { name: "respectReducedMotion", type: "boolean", default: "true", description: "Shows a still frame when the user prefers reduced motion." },
    { name: "ref", type: "PulsarBeamHandle", default: "—", description: "pulse(x?, y?, strength?) sends a pulse from code. Coordinates are pixels within the component; omit them to pulse from the star and flash the beams." },
    { name: "className / style / children", type: "—", default: "—", description: "Give the root a height. Children render above the canvas." },
  ],
  Preview: PulsarBeamPreview,
}
