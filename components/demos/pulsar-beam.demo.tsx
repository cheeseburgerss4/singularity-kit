import * as React from "react"
import { PulsarBeam, type PulsarBeamHandle } from "@/components/ui/pulsar-beam"

const settings = { density: 1, beams: 2, beamWidth: 8, afterglow: 1, speed: 1, coreSize: 1, softness: 0.5 }

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props }
  const pulsar = React.useRef<PulsarBeamHandle>(null)
  const [pulses, setPulses] = React.useState(0)

  React.useEffect(() => {
    const id = setTimeout(() => pulsar.current?.pulse(), 350)
    return () => clearTimeout(id)
  }, [])

  return (
    <PulsarBeam ref={pulsar} {...s} center={[0.5, 0.4]} className="h-[420px] w-full">
      <div className="pointer-events-none flex h-full flex-col items-center justify-end gap-4 px-6 pb-8 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Singularity KIT</p>
        <h1 className="max-w-md text-3xl font-semibold tracking-tight text-white sm:text-4xl">Keep perfect time</h1>
        <button
          id="send-pulse"
          type="button"
          onClick={() => {
            pulsar.current?.pulse(undefined, undefined, 1.4)
            setPulses((n) => n + 1)
          }}
          className="pointer-events-auto rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/20 outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Send a pulse{pulses > 0 ? ` · ${pulses}` : ""}
        </button>
      </div>
    </PulsarBeam>
  )
}
