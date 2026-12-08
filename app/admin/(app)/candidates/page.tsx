"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { EyeIcon, EyeOffIcon, LandmarkIcon, Loader2Icon, PenSquareIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { ImageField, Thumb } from "@/components/admin/media"
import { useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader, TextField } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { criteria, offices, statusMeta } from "@/lib/content"
import type { CandidateStatus, CriterionKey, Img, Office } from "@/lib/cms-types"
import { parties } from "@/lib/site"
import { cn } from "@/lib/utils"

type Row = Doc<"candidates"> & { photo?: Img }
type Form = {
  name: string
  office: Office
  constituency: string
  party: string
  status: CandidateStatus
  scores: Partial<Record<CriterionKey, number>>
  summary: string
  photoId?: Id<"media">
  photo?: Img
  published: boolean
}

const blank: Form = { name: "", office: "governorship", constituency: "", party: "", status: "profiled", scores: {}, summary: "", published: false }
const statuses = Object.keys(statusMeta) as CandidateStatus[]

export default function CandidatesAdminPage() {
  const rows = useQuery(api.candidates.list)
  const setPublished = useMutation(api.candidates.setPublished)
  const remove = useMutation(api.candidates.remove)
  const run = useRun()
  const [office, setOffice] = useState<Office | "all">("all")
  const [q, setQ] = useState("")
  const [editing, setEditing] = useState<Row | "new" | null>(null)

  const list = useMemo(
    () =>
      (rows ?? []).filter(
        (c) => (office === "all" || c.office === office) && (!q || `${c.name} ${c.party} ${c.constituency}`.toLowerCase().includes(q.toLowerCase()))
      ),
    [rows, office, q]
  )

  return (
    <>
      <PageHeader
        title="Candidates"
        description="Profile, interface and score aspirants. Only published candidates appear on the scorecard board; scores show once a candidate is assessed."
        actions={
          <Button className="h-9 px-3.5" onClick={() => setEditing("new")}>
            <PlusIcon /> Add candidate
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={office} onValueChange={(v) => setOffice(v as Office | "all")}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All</TabsTrigger>
            {offices.map((o) => (
              <TabsTrigger key={o.id} value={o.id}>
                {o.short}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, party, constituency" className="h-9 bg-background pl-9" aria-label="Search candidates" />
        </div>
      </div>

      {rows === undefined ? (
        <ListSkeleton />
      ) : list.length === 0 ? (
        <EmptyState
          icon={LandmarkIcon}
          title={rows.length ? "No matching candidates" : "No candidates yet"}
          description={rows.length ? "Try another office or search." : "Add aspirants as the movement profiles and interfaces with them."}
          action={!rows.length && <Button onClick={() => setEditing("new")}><PlusIcon /> Add candidate</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const vals = Object.values(c.scores ?? {}).filter((v): v is number => typeof v === "number")
            const overall = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null
            return (
              <article key={c._id} className={cn("flex flex-col rounded-2xl border bg-card p-5", !c.published && "border-dashed")}>
                <div className="flex items-start gap-3">
                  {c.photo ? (
                    <Thumb image={c.photo} size={96} className="size-12 shrink-0 rounded-full" alt={c.name} />
                  ) : (
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-deep text-gold">
                      <LandmarkIcon className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-sans font-semibold">{c.name}</h3>
                    <p className="truncate text-sm text-muted-foreground">
                      {offices.find((o) => o.id === c.office)?.short} · {c.constituency}
                    </p>
                  </div>
                  {overall && <span className="type-numeral text-2xl">{overall}</span>}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="rounded-full">{c.party}</Badge>
                  <Badge className={cn("rounded-full", c.status === "adopted" ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground")}>
                    {statusMeta[c.status].label}
                  </Badge>
                  {!c.published && <Badge variant="outline" className="rounded-full text-muted-foreground">Hidden</Badge>}
                </div>
                <div className="mt-5 flex items-center justify-end gap-1 border-t pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => run(() => setPublished({ id: c._id, published: !c.published }), { success: c.published ? "Hidden from the site" : "Published" })}
                  >
                    {c.published ? <EyeOffIcon /> : <EyeIcon />} {c.published ? "Hide" : "Publish"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(c)}>
                    <PenSquareIcon /> Edit
                  </Button>
                  <ConfirmButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete"
                    className="text-destructive hover:text-destructive"
                    title={`Delete ${c.name}?`}
                    description="Their profile and scores will be removed permanently."
                    onConfirm={() => run(() => remove({ id: c._id }), { success: "Candidate deleted" })}
                  >
                    <Trash2Icon />
                  </ConfirmButton>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent side="right" className="w-full gap-0 sm:max-w-xl">
          {editing !== null && <CandidateForm key={editing === "new" ? "new" : editing._id} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </SheetContent>
      </Sheet>
    </>
  )
}

function CandidateForm({ row, onDone }: { row: Row | null; onDone: () => void }) {
  const create = useMutation(api.candidates.create)
  const update = useMutation(api.candidates.update)
  const run = useRun()
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState<Form>(
    row
      ? {
          name: row.name,
          office: row.office,
          constituency: row.constituency,
          party: row.party,
          status: row.status,
          scores: Object.fromEntries(Object.entries(row.scores ?? {}).filter(([, v]) => v != null)) as Form["scores"],
          summary: row.summary ?? "",
          photoId: row.photoId,
          photo: row.photo,
          published: row.published,
        }
      : blank
  )
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))
  const scoring = f.status === "assessed" || f.status === "adopted"

  async function save() {
    setSaving(true)
    const args = {
      name: f.name,
      office: f.office,
      constituency: f.constituency,
      party: f.party,
      status: f.status,
      scores: f.scores,
      summary: f.summary || undefined,
      photoId: f.photoId,
      published: f.published,
    }
    const ok = row
      ? await run(() => update({ id: row._id, ...args }).then(() => true), { success: "Candidate saved" })
      : await run(() => create(args).then(() => true), { success: "Candidate added" })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <>
      <SheetHeader className="border-b px-6 py-5">
        <SheetTitle className="font-sans text-lg font-semibold">{row ? "Edit candidate" : "Add candidate"}</SheetTitle>
        <SheetDescription>Scores are only shown publicly once the candidate is assessed or adopted.</SheetDescription>
      </SheetHeader>
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
        <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
          <ImageField label="Photo" aspect="aspect-square" value={f.photoId} image={f.photo} onChange={(id, m) => setF((p) => ({ ...p, photoId: id, photo: m ? { publicId: m.publicId, version: m.version, alt: m.alt, width: m.width, height: m.height } : undefined }))} />
          <div className="space-y-4">
            <TextField label="Full name" required value={f.name} max={100} onChange={(v) => set("name", v)} />
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Party</p>
              <Input list="party-options" value={f.party} maxLength={40} onChange={(e) => set("party", e.target.value)} className="h-10 bg-background" aria-label="Party" />
              <datalist id="party-options">
                {parties.filter((p) => !p.startsWith("Not") && !p.startsWith("Other")).map((p) => <option key={p} value={p} />)}
              </datalist>
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Office</p>
            <Select items={offices.map((o) => ({ value: o.id, label: o.label }))} value={f.office} onValueChange={(v) => v && set("office", v as Office)}>
              <SelectTrigger className="h-10 w-full bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>{offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Stage</p>
            <Select items={statuses.map((s) => ({ value: s, label: statusMeta[s].label }))} value={f.status} onValueChange={(v) => v && set("status", v as CandidateStatus)}>
              <SelectTrigger className="h-10 w-full bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{statusMeta[s].label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <TextField label="Constituency / district" required value={f.constituency} max={100} onChange={(v) => set("constituency", v)} placeholder="e.g. Enugu East Senatorial District" />
        <TextField label="Summary" multiline rows={4} value={f.summary} max={1200} onChange={(v) => set("summary", v)} hint="A short, fair assessment shown on their scorecard." />

        <fieldset className={cn("space-y-4 rounded-xl border p-4", !scoring && "opacity-60")}>
          <legend className="px-1 text-sm font-medium">Scorecard (0–5)</legend>
          {!scoring && <p className="text-xs text-muted-foreground">Set the stage to Assessed or Adopted to publish scores.</p>}
          {criteria.map((c) => (
            <div key={c.key} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">{c.label}</p>
                <p className="text-xs text-muted-foreground">{c.hint}</p>
              </div>
              <div role="radiogroup" aria-label={c.label} className="flex shrink-0 gap-1">
                {[0, 1, 2, 3, 4, 5].map((n) => {
                  const on = f.scores[c.key] === n
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set("scores", { ...f.scores, [c.key]: on ? undefined : n })}
                      className={cn(
                        "grid size-8 place-items-center rounded-md border text-sm font-semibold tabular-nums transition-colors",
                        on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
                      )}
                    >
                      {n}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </fieldset>

        <label className="flex items-center justify-between gap-3 rounded-xl border p-4">
          <span>
            <span className="block text-sm font-medium">Show on the website</span>
            <span className="block text-xs text-muted-foreground">Hidden candidates are only visible in the dashboard.</span>
          </span>
          <Switch checked={f.published} onCheckedChange={(v) => set("published", v)} />
        </label>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
        <Button variant="ghost" onClick={onDone} disabled={saving}>Cancel</Button>
        <Button onClick={save} disabled={saving || !f.name.trim() || !f.party.trim() || !f.constituency.trim()} className="min-w-24">
          {saving && <Loader2Icon className="animate-spin" />} Save
        </Button>
      </SheetFooter>
    </>
  )
}
