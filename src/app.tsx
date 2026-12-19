import * as React from "react"
import { registry, type Control, type Entry, type Values } from "./registry"

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ")

function useHashSlug() {
  const read = () => location.hash.replace(/^#\/?/, "") || registry[0].slug
  const [slug, setSlug] = React.useState(read)
  React.useEffect(() => {
    const on = () => setSlug(read())
    addEventListener("hashchange", on)
    return () => removeEventListener("hashchange", on)
  }, [])
  return slug
}

function useTheme() {
  const [dark, setDark] = React.useState(() => document.documentElement.classList.contains("dark"))
  const toggle = () => {
    const next = !dark
    document.documentElement.classList.toggle("dark", next)
    localStorage.theme = next ? "dark" : "light"
    setDark(next)
  }
  return [dark, toggle] as const
}

export function App() {
  const slug = useHashSlug()
  const entry = registry.find((e) => e.slug === slug) ?? registry[0]
  const [dark, toggleTheme] = useTheme()
  const categories = [...new Set(registry.map((e) => e.category))]

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <a href="#/" className="flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span aria-hidden className="relative size-5 rounded-full bg-foreground">
              <span className="absolute inset-[5px] rounded-full bg-background" />
            </span>
            Singularity KIT
          </a>
          <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums">v0.1</span>
          <div className="ml-auto flex items-center gap-1">
            <a
              href="https://github.com/cheeseburgerss4/singularity-kit"
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-10 px-4 sm:px-6">
        <nav aria-label="Components" className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-52 shrink-0 overflow-y-auto py-8 lg:block">
          {categories.map((cat) => (
            <div key={cat} className="mb-6">
              <p className="mb-2 px-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{cat}</p>
              {registry
                .filter((e) => e.category === cat)
                .map((e) => (
                  <a
                    key={e.slug}
                    href={`#/${e.slug}`}
                    aria-current={e.slug === entry.slug ? "page" : undefined}
                    className={cx(
                      "block rounded-md px-2 py-1.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      e.slug === entry.slug ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {e.name}
                  </a>
                ))}
            </div>
          ))}
        </nav>
        <main className="min-w-0 flex-1 py-8 sm:py-10">
          <ComponentPage key={entry.slug} entry={entry} />
        </main>
      </div>
    </div>
  )
}

function ComponentPage({ entry }: { entry: Entry }) {
  const [values, setValues] = React.useState<Values>(entry.defaults)
  const [preset, setPreset] = React.useState(entry.presets[0]?.name)
  const [tab, setTab] = React.useState<"preview" | "code">("preview")
  const set = (key: string, v: unknown) => setValues((prev) => ({ ...prev, [key]: v }))
  const applyPreset = (p: Entry["presets"][number]) => {
    setPreset(p.name)
    setValues({ ...entry.defaults, ...p.values })
  }
  const Preview = entry.Preview

  return (
    <article>
      <p className="text-sm text-muted-foreground">
        Components <span aria-hidden>›</span> {entry.category} <span aria-hidden>›</span> <span className="text-foreground">{entry.name}</span>
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{entry.name}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{entry.tagline}</p>

      <div role="tablist" aria-label="View" className="mt-8 inline-flex rounded-lg border border-border bg-card p-1">
        {(["preview", "code"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx(
              "rounded-md px-3 py-1 text-sm capitalize transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === t ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        {tab === "preview" ? (
          <div className="h-[440px] overflow-hidden rounded-2xl border border-border sm:h-[540px]">
            <Preview values={values} />
          </div>
        ) : (
          <CodeBlock code={entry.source} className="h-[440px] sm:h-[540px]" />
        )}
        <Customize entry={entry} values={values} set={set} preset={preset} applyPreset={applyPreset} />
      </div>

      <Section title="Installation">
        <p className="mb-3 text-sm text-muted-foreground">
          Copy <code className="rounded bg-muted px-1.5 py-0.5 text-[13px] text-foreground">components/ui/{entry.slug}.tsx</code> into your project. It is a
          single file whose only dependency is React, styled with Tailwind and your shadcn theme tokens.
        </p>
      </Section>

      <Section title="Usage">
        <CodeBlock code={entry.usage} />
      </Section>

      <Section title={`Props (${entry.props.length})`}>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Prop</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Default</th>
                <th className="px-4 py-2.5 font-medium">Description</th>
              </tr>
            </thead>
            <tbody>
              {entry.props.map((p) => (
                <tr key={p.name} className="border-t border-border align-top">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[13px] text-foreground">{p.name}</td>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{p.type}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{p.default}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </article>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

function CodeBlock({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }
  return (
    <div className={cx("relative overflow-hidden rounded-2xl border border-border bg-card", className)}>
      <button
        type="button"
        onClick={copy}
        className="absolute right-3 top-3 z-10 rounded-md border border-border bg-background/80 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="h-full overflow-auto p-4 pr-20 font-mono text-[12.5px] leading-relaxed text-foreground/90">
        <code>{code}</code>
      </pre>
    </div>
  )
}

const label = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())

function Customize({
  entry,
  values,
  set,
  preset,
  applyPreset,
}: {
  entry: Entry
  values: Values
  set: (key: string, v: unknown) => void
  preset?: string
  applyPreset: (p: Entry["presets"][number]) => void
}) {
  return (
    <aside aria-label="Customize" className="rounded-2xl border border-border bg-card xl:h-[540px] xl:overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Customize</h2>
        <button
          type="button"
          onClick={() => applyPreset(entry.presets[0])}
          className="rounded-md px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Reset
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5 border-b border-border px-4 py-3">
        {entry.presets.map((p) => (
          <button
            key={p.name}
            id={`preset-${p.name.toLowerCase()}`}
            type="button"
            aria-pressed={preset === p.name}
            onClick={() => applyPreset(p)}
            className={cx(
              "rounded-full border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              preset === p.name ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {p.name}
          </button>
        ))}
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-1">
        {entry.controls.map((c) => (
          <ControlField key={c.key} control={c} value={values[c.key]} onChange={(v) => set(c.key, v)} />
        ))}
      </div>
    </aside>
  )
}

function ControlField({ control: c, value, onChange }: { control: Control; value: unknown; onChange: (v: unknown) => void }) {
  const id = `ctl-${c.key}`
  if (c.type === "toggle")
    return (
      <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-3 text-sm">
        {label(c.key)}
        <input id={id} type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span
          aria-hidden
          className="relative h-5 w-9 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:shadow after:transition-transform peer-checked:after:translate-x-4"
        />
      </label>
    )
  if (c.type === "range")
    return (
      <div className="grid gap-1.5">
        <div className="flex justify-between text-sm">
          <label htmlFor={id}>{label(c.key)}</label>
          <span className="tabular-nums text-muted-foreground">
            {Number(value)}
            {c.unit}
          </span>
        </div>
        <input id={id} type="range" min={c.min} max={c.max} step={c.step} value={Number(value)} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
      </div>
    )
  const list = c.type === "colors" ? ((value as string[] | undefined) ?? []) : [value as string]
  return (
    <div className="grid gap-1.5">
      <span className="text-sm">{label(c.key)}</span>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: c.type === "colors" ? c.count : 1 }, (_, i) => {
          const v = list[i]
          const hex = typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : null
          return (
            <label
              key={i}
              className="relative flex h-8 items-center gap-2 rounded-md border border-border px-2 font-mono text-[11px] text-muted-foreground focus-within:ring-2 focus-within:ring-ring"
            >
              <span aria-hidden className="size-4 rounded-sm border border-border" style={{ background: v ?? "transparent" }} />
              {hex ?? (v ? "theme" : "auto")}
              <input
                type="color"
                aria-label={c.type === "colors" ? `${label(c.key)} ${i + 1}` : label(c.key)}
                value={hex ?? "#000000"}
                onChange={(e) => {
                  if (c.type !== "colors") return onChange(e.target.value)
                  const next = [...list]
                  next[i] = e.target.value
                  onChange(next)
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          )
        })}
      </div>
    </div>
  )
}
