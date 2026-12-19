import * as React from "react"
import { EventHorizon, type EventHorizonHandle } from "@/components/ui/event-horizon"

const settings = { density: 1, lensing: 1, doppler: 1, arms: 3, tilt: 12, speed: 1, softness: 0.6 }

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props }
  const horizon = React.useRef<EventHorizonHandle>(null)

  React.useEffect(() => {
    const id = setTimeout(() => horizon.current?.pulse(), 350)
    return () => clearTimeout(id)
  }, [])

  return (
    <EventHorizon ref={horizon} {...s} center={[0.5, 0.36]} className="h-[420px] w-full">
      <div className="pointer-events-none flex h-full flex-col items-center justify-end gap-4 px-6 pb-8 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Singularity KIT</p>
        <h1 className="max-w-md text-3xl font-semibold tracking-tight text-white sm:text-4xl">Beyond the event horizon</h1>
        <button
          id="send-wave"
          type="button"
          onClick={() => horizon.current?.pulse(undefined, undefined, 1.4)}
          className="pointer-events-auto rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/20 outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Send a gravitational wave
        </button>
      </div>
    </EventHorizon>
  )
}
