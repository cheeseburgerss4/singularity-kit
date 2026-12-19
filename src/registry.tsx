import type * as React from "react"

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

// One docs entry per component, in publishing order. Append new components here.
import { eventHorizon } from "./docs/event-horizon"
import { pulsarBeam } from "./docs/pulsar-beam"

export const registry: Entry[] = [eventHorizon, pulsarBeam]
