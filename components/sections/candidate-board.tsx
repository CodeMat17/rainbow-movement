"use client"

import { CalendarClockIcon, LandmarkIcon, SearchIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { criteria, offices, statusMeta, type Office } from "@/lib/content"
import type { PublicCandidate as Candidate } from "@/lib/cms-types"
import { cldUrl } from "@/lib/cloudinary"
import { cn } from "@/lib/utils"

export function CandidateBoard({ candidates }: { candidates: Candidate[] }) {
  const [query, setQuery] = useState("")
  const [office, setOffice] = useState<Office>("governorship")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return candidates.filter(
      (c) =>
        c.office === office &&
        (!q || [c.name, c.party, c.constituency].some((v) => v.toLowerCase().includes(q)))
    )
  }, [query, office, candidates])

  return (
    <Tabs value={office} onValueChange={(v) => setOffice(v as Office)} className="gap-10">
      <div className="flex flex-col gap-6 border-b hairline md:flex-row md:items-end md:justify-between">
        <div>
          <TabsList variant="line" className="h-auto group-data-horizontal/tabs:h-auto w-full justify-between gap-0 p-0 sm:w-auto sm:justify-start sm:gap-8">
            {offices.map((o) => (
              <TabsTrigger key={o.id} value={o.id} className="h-auto flex-none px-0 pb-4 text-[0.95rem] font-semibold after:bg-gold data-active:text-foreground">
                <span className="sm:hidden">{o.short}</span>
                <span className="hidden sm:inline">{o.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div className="relative pb-4 md:w-80">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, party, constituency"
            className="h-12 rounded-full bg-card pl-11"
            aria-label="Search candidates"
          />
        </div>
      </div>

      {offices.map((o) => (
        <TabsContent key={o.id} value={o.id}>
          {filtered.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c, i) => (
                <div key={c.id} className="animate-rise-sm" style={{ "--d": `${i * 0.05}s` } as React.CSSProperties}>
                  <Scorecard candidate={c} />
                </div>
              ))}
            </div>
          ) : (
            <Card className="items-center gap-6 rounded-2xl bg-card px-6 py-20 text-center ring-foreground/10 sm:py-28">
              <span className="grid size-14 place-items-center rounded-full border hairline text-primary">
                <CalendarClockIcon className="size-6" />
              </span>
              <div className="max-w-md space-y-2">
                <h3 className="type-title">
                  {query ? "No matching candidates" : `${o.label} interfaces are coming`}
                </h3>
                <p className="text-muted-foreground">
                  {query
                    ? "Try a different name, party or constituency."
                    : `We are tracking ${o.seats} ${o.seatLabel}. Scorecards will appear here as each aspirant is interfaced and assessed.`}
                </p>
              </div>
            </Card>
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}

export function Scorecard({ candidate, sample = false }: { candidate: Candidate; sample?: boolean }) {
  const status = statusMeta[candidate.status]
  const scores = candidate.scores ?? {}
  const values = Object.values(scores).filter((v): v is number => typeof v === "number")
  const overall = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null

  return (
    <Card className="relative h-full gap-0 overflow-hidden rounded-2xl bg-card p-0 ring-foreground/10">
      {sample && (
        <span className="absolute top-4 right-4 rounded-full bg-gold px-2.5 py-1 text-[0.65rem] font-bold tracking-wider text-gold-foreground uppercase">
          Sample
        </span>
      )}
      <div className="space-y-5 p-7 sm:p-8">
        <div className="flex items-start gap-4">
          {candidate.photo && cldUrl(candidate.photo) ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised thumbnail
            <img
              src={cldUrl(candidate.photo, { width: 96, height: 96, crop: "thumb", gravity: "face" })}
              alt={candidate.photo.alt || candidate.name}
              width={48}
              height={48}
              loading="lazy"
              className="size-12 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-deep text-gold">
              <LandmarkIcon className="size-5" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold tracking-[-0.02em]">{candidate.name}</h3>
            <p className="text-sm text-muted-foreground">{candidate.constituency}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="rounded-full font-bold">
            {candidate.party}
          </Badge>
          <Badge
            className={cn(
              "rounded-full font-bold",
              candidate.status === "adopted" ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground"
            )}
          >
            {status.label}
          </Badge>
        </div>
        {candidate.summary && <p className="text-sm leading-relaxed text-muted-foreground">{candidate.summary}</p>}
      </div>
      <div className="mt-auto space-y-4 border-t hairline p-7 sm:p-8">
        {criteria.map((cr) => {
          const v = scores[cr.key]
          return (
            <div key={cr.key} className="space-y-1.5">
              <div className="flex justify-between text-[0.8rem] font-semibold">
                <span className="text-foreground/80">{cr.label}</span>
                <span className="text-muted-foreground tabular-nums">{v != null ? `${v}/5` : "–"}</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-foreground/8">
                <div className="animate-grow-x h-full rounded-full bg-primary" style={{ width: `${((v ?? 0) / 5) * 100}%` }} />
              </div>
            </div>
          )
        })}
        <div className="flex items-baseline justify-between border-t hairline pt-5">
          <span className="type-kicker text-muted-foreground">Overall</span>
          <span className="type-numeral text-4xl">{overall != null ? overall.toFixed(1) : "Pending"}</span>
        </div>
      </div>
    </Card>
  )
}
