"use client"

import { useSyncExternalStore } from "react"
import { Reveal } from "@/components/motion/reveal"
import { useSiteData } from "@/components/site/site-data"
import { cn } from "@/lib/utils"

const fmt = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
})

function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 1000)
  return () => window.clearInterval(id)
}
/** Current time to the second; null during SSR so markup never mismatches. */
function useNow() {
  const sec = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000),
    () => null
  )
  return sec == null ? null : sec * 1000
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  }
}

/** A single digit group that rolls when its value changes. */
function Unit({ value, label, pad = 2 }: { value: number | null; label: string; pad?: number }) {
  const text = value == null ? "––" : String(value).padStart(pad, "0")
  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      <span className="relative block h-[1em] overflow-hidden text-[clamp(2.4rem,1.2rem+5vw,5.5rem)] type-numeral">
        <span key={text} className={cn("block", value != null && "animate-tick")}>
          {text}
        </span>
      </span>
      <span className="text-[0.68rem] font-semibold tracking-[0.18em] text-white/60 uppercase sm:text-xs">{label}</span>
    </div>
  )
}

export function ElectionCountdown() {
  const { elections } = useSiteData()
  const now = useNow()
  const next = now == null ? elections[0] : elections.find((e) => new Date(e.date).getTime() > now)
  const remaining = now != null && next ? split(new Date(next.date).getTime() - now) : null

  return (
    <section aria-label="Countdown to the 2027 elections" className="relative overflow-hidden bg-[#08130e] text-white">
      <div
        className="pointer-events-none absolute -bottom-64 left-1/2 size-[56rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--gold)_7%,transparent),transparent)]"
        aria-hidden
      />
      <div className="container-x relative py-16 sm:py-24">
        <div className="grid grid-cols-1 gap-12 border-t border-white/12 pt-12 sm:pt-16 lg:grid-cols-12 lg:gap-16">
          <Reveal className="space-y-5 lg:col-span-4">
            <p className="type-kicker flex items-center gap-3 text-gold">
              <span className="relative flex size-2">
                <span className="animate-pulse-ring absolute inset-0 rounded-full bg-gold" />
                <span className="relative size-2 rounded-full bg-gold" />
              </span>
              {next ? "Countdown" : "Election season"}
            </p>
            <h2 className="type-headline text-[clamp(1.9rem,1.3rem+2.2vw,3.1rem)]">
              {next ? (
                <>
                  Until Ndi Enugu <em className="text-gold-gradient">choose.</em>
                </>
              ) : (
                <>
                  Ndi Enugu have <em className="text-gold-gradient">spoken.</em>
                </>
              )}
            </h2>
            {next && <p className="max-w-sm text-white/60">Polls open for the {next.label} elections.</p>}
          </Reveal>

          <div className="min-w-0 space-y-10 lg:col-span-8">
            {next && (
              <Reveal delay={0.05}>
                <div role="timer" aria-live="off" className="grid grid-cols-4 gap-3 sm:gap-6">
                  {(
                    [
                      ["days", "Days", 2],
                      ["hours", "Hours", 2],
                      ["minutes", "Mins", 2],
                      ["seconds", "Secs", 2],
                    ] as const
                  ).map(([k, label, pad], i) => (
                    <div key={k} className={cn(i > 0 && "border-l border-white/12 pl-3 sm:pl-6")}>
                      <Unit value={remaining ? remaining[k] : null} label={label} pad={pad} />
                    </div>
                  ))}
                </div>
              </Reveal>
            )}

            <Reveal delay={0.1}>
              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {elections.map((e) => {
                  const isNext = next?.id === e.id
                  const past = now != null && new Date(e.date).getTime() <= now
                  return (
                    <li
                      key={e.id}
                      className={cn(
                        "flex min-w-0 items-center justify-between gap-4 rounded-2xl border px-5 py-4 transition-colors",
                        isNext ? "border-gold/40 bg-gold/[0.08]" : "border-white/10 bg-white/[0.03]",
                        past && "opacity-50"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block text-[0.95rem] leading-snug font-semibold text-pretty">{e.label}</span>
                        <span className="block text-sm text-white/55 tabular-nums">{fmt.format(new Date(e.date))}</span>
                      </span>
                      {isNext && (
                        <span className="shrink-0 rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-bold tracking-wider text-gold-foreground uppercase">
                          Next
                        </span>
                      )}
                      {past && <span className="shrink-0 text-xs font-semibold text-white/50">Held</span>}
                    </li>
                  )
                })}
              </ol>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
