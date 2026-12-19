# Singularity KIT

Interactive, themeable React components. Each one is a single file: copy it into your project and it works. React is the only dependency, styling uses Tailwind, and colors follow your shadcn theme tokens.

## Components

| Component | Category | What it does |
| --- | --- | --- |
| [Event Horizon](components/ui/event-horizon.tsx) ([21st](https://21st.dev/@moonshot/components/event-horizon)) | Backgrounds | A black hole drawn in glowing dots. The accretion disk orbits at Keplerian speed, its far side bends over the shadow through point-lens optics, and clicks send gravitational waves. |
| [Pulsar Beam](components/ui/pulsar-beam.tsx) ([21st](https://21st.dev/@moonshot/components/pulsar-beam)) | Backgrounds | A spinning neutron star sweeps lighthouse beams across a dot starfield. Stars flare and leave a glowing wake as a beam passes, and clicks send timing pulse rings. |

## Use a component

Install from [21st.dev](https://21st.dev/@moonshot/library/singularity-kit):

```bash
npx @21st-dev/cli add @moonshot/event-horizon
```

Or copy it by hand:

1. Copy `components/ui/<slug>.tsx` into your app's `components/ui/`.
2. Import it:

```tsx
import { EventHorizon } from "@/components/ui/event-horizon"

<EventHorizon className="h-[560px]">
  <h1>Beyond the event horizon</h1>
</EventHorizon>
```

## Docs site

```bash
npm install
npm run dev      # http://localhost:5173 — live preview, customize panel, code and props for each component
npm run build    # typecheck and production build
```

## Layout

```
components/ui/<slug>.tsx          the component (self-contained, shadcn-style path)
components/demos/<slug>.demo.tsx  a standalone demo with a `settings` object (21st.dev compatible)
src/registry.tsx                  docs metadata: controls, presets, props table, preview
src/app.tsx                       the docs site
```

## House style

All components share the look of the first one:

- **Dots and light.** GPU-rendered dots with soft glow on dark surfaces and ink on light ones. The default palette is violet (`#6A4BFF` → `#B8A6FF`).
- **Alive, not busy.** Continuous slow motion, pointer response (brush and parallax), and a click effect that travels through the scene.
- **Theme aware.** Colors accept any CSS color, including `var(--color-primary)`. `backgroundColor="transparent"` follows the page's light/dark theme.
- **Responsive and well behaved.** Fits any container with `ResizeObserver`, caps the device pixel ratio, pauses off screen and in hidden tabs, shows a still frame for `prefers-reduced-motion`, paints the first frame without waiting for `requestAnimationFrame`, recovers from WebGL context loss, and falls back to CSS without WebGL.
- **Customizable.** Rich props, each with a docs control and presets.
