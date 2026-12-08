"use client"

import { useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { ArrowDownIcon, ArrowUpIcon, CalendarDaysIcon, CalendarIcon, Loader2Icon, MapPinIcon, PenSquareIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { dateToIso, isoToDate, useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader, TextField } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

type Status = "upcoming" | "tba" | "past"
const statusLabel: Record<Status, string> = { upcoming: "Upcoming", tba: "Date TBA", past: "Past" }

export default function EventsAdminPage() {
  const events = useQuery(api.events.list)
  const remove = useMutation(api.events.remove)
  const reorder = useMutation(api.events.reorder)
  const run = useRun()
  const [editing, setEditing] = useState<Doc<"events"> | "new" | null>(null)

  const move = (i: number, d: -1 | 1) => {
    if (!events) return
    const ids = events.map((e) => e._id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    run(() => reorder({ ids }))
  }

  return (
    <>
      <PageHeader
        title="Events"
        description="Interfaces and town halls listed on the News & Events page, in this order."
        actions={<Button className="h-9 px-3.5" onClick={() => setEditing("new")}><PlusIcon /> Add event</Button>}
      />
      {events === undefined ? (
        <ListSkeleton />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDaysIcon} title="No events yet" description="Add a town hall or candidate interface." action={<Button onClick={() => setEditing("new")}><PlusIcon /> Add event</Button>} />
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {events.map((e, i) => (
            <li key={e._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
              <div className="w-32 shrink-0">
                <p className="text-sm font-semibold">{e.date ? formatDate(e.date) : "Date TBA"}</p>
                <Badge variant={e.status === "upcoming" ? "default" : "secondary"} className="mt-1 rounded-full">{statusLabel[e.status]}</Badge>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{e.title}</p>
                <p className="line-clamp-1 text-sm text-muted-foreground">{e.description}</p>
                {e.location && <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><MapPinIcon className="size-3" /> {e.location}</p>}
              </div>
              <div className="flex shrink-0 gap-0.5">
                <Button variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon /></Button>
                <Button variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === events.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon /></Button>
                <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(e)}><PenSquareIcon /></Button>
                <ConfirmButton variant="ghost" size="icon-sm" aria-label="Delete" className="text-destructive hover:text-destructive" title={`Delete “${e.title}”?`} onConfirm={() => run(() => remove({ id: e._id }), { success: "Event deleted" })}>
                  <Trash2Icon />
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          {editing !== null && <EventForm key={editing === "new" ? "new" : editing._id} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function EventForm({ row, onDone }: { row: Doc<"events"> | null; onDone: () => void }) {
  const create = useMutation(api.events.create)
  const update = useMutation(api.events.update)
  const run = useRun()
  const [saving, setSaving] = useState(false)
  const [dateOpen, setDateOpen] = useState(false)
  const [f, setF] = useState({
    title: row?.title ?? "",
    description: row?.description ?? "",
    date: row?.date ?? "",
    location: row?.location ?? "",
    status: (row?.status ?? "tba") as Status,
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  async function save() {
    setSaving(true)
    const args = { ...f, date: f.date || undefined, location: f.location || undefined }
    const ok = row
      ? await run(() => update({ id: row._id, ...args }).then(() => true), { success: "Event saved" })
      : await run(() => create(args).then(() => true), { success: "Event added" })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{row ? "Edit event" : "Add event"}</DialogTitle>
        <DialogDescription>Leave the date empty while it&apos;s still to be announced.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <TextField label="Title" required value={f.title} max={140} onChange={(v) => set("title", v)} />
        <TextField label="Description" required multiline rows={3} value={f.description} max={800} onChange={(v) => set("description", v)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Date</p>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger
                render={
                  <Button type="button" variant="outline" className={cn("h-10 w-full justify-start bg-background font-normal", !f.date && "text-muted-foreground")} />
                }
              >
                <CalendarIcon />
                <span className="flex-1 truncate text-left">{f.date ? formatDate(f.date) : "To be announced"}</span>
                {f.date && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label="Clear date"
                    className="-mr-1 rounded p-0.5 text-muted-foreground hover:text-foreground"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      set("date", "")
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation()
                        e.preventDefault()
                        set("date", "")
                      }
                    }}
                  >
                    <XIcon className="size-3.5" />
                  </span>
                )}
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={isoToDate(f.date)}
                  defaultMonth={isoToDate(f.date)}
                  onSelect={(d) => {
                    if (!d) return
                    set("date", dateToIso(d))
                    setDateOpen(false)
                  }}
                  className="rounded-lg border"
                  captionLayout="dropdown"
                  startMonth={new Date(2000, 0)}
                  endMonth={new Date(new Date().getFullYear() + 2, 11)}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Status</p>
            <Select items={Object.entries(statusLabel).map(([value, label]) => ({ value, label }))} value={f.status} onValueChange={(v) => v && set("status", v as Status)}>
              <SelectTrigger className="h-10 w-full bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(statusLabel) as Status[]).map((s) => <SelectItem key={s} value={s}>{statusLabel[s]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <TextField label="Location" value={f.location} max={140} onChange={(v) => set("location", v)} placeholder="e.g. Nike Lake Resort, Enugu" />
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={saving}>Cancel</Button>
        <Button onClick={save} disabled={saving || !f.title.trim() || !f.description.trim()} className="min-w-24">
          {saving && <Loader2Icon className="animate-spin" />} Save
        </Button>
      </DialogFooter>
    </>
  )
}
