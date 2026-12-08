"use client"

import { useEffect, useState } from "react"
import { useConvex, useMutation, usePaginatedQuery, useQuery } from "convex/react"
import { DownloadIcon, Loader2Icon, MailIcon, MessageCircleIcon, PhoneIcon, SearchIcon, Trash2Icon, UserPlusIcon } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { useStaff } from "@/components/admin/auth-gate"
import { atLeast } from "@/components/admin/roles"
import { errorMessage, timeAgo, useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { telLink, waLink, zones } from "@/lib/site"

type Member = Omit<Doc<"members">, "searchText">

const PAGE = 50
const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })
const ALL = "__all"
const lgaItems = [{ value: ALL, label: "All LGAs" }, ...zones.flatMap((z) => z.lgas.map((l) => ({ value: l, label: l })))]

/** 2348030000000 → 0803 000 0000 */
function localPhone(p: string) {
  const d = p.startsWith("234") ? `0${p.slice(3)}` : p
  return d.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3")
}

function toCsv(rows: Member[]) {
  const head = ["Joined", "Full name", "Phone", "Email", "Party", "Occupation", "LGA", "Ward", "Polling unit", "Can help with", "Note"]
  // Prefix formula-like cells so spreadsheets don't execute them.
  const cell = (v: string | undefined) => {
    let s = v ?? ""
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }
  const lines = rows.map((m) =>
    [fmt.format(m._creationTime), m.fullName, `+${m.phone}`, m.email, m.party, m.occupation, m.lga, m.ward, m.pollingUnit, m.help.join("; "), m.note]
      .map(cell)
      .join(",")
  )
  return [head.map(cell).join(","), ...lines].join("\r\n")
}

function download(rows: Member[], lga?: string) {
  const blob = new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  const area = lga ? `-${lga.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""
  a.download = `rainbow-members${area}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/** Waits until typing pauses before searching. */
function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

export default function MembersPage() {
  const convex = useConvex()
  const total = useQuery(api.members.count)
  const [q, setQ] = useState("")
  const [lga, setLga] = useState<string>(ALL)
  const [open, setOpen] = useState<Member | null>(null)
  const [exporting, setExporting] = useState(false)

  const search = useDebounced(q.trim())
  const lgaArg = lga === ALL ? undefined : lga
  const { results, status, loadMore, isLoading } = usePaginatedQuery(
    api.members.list,
    { q: search || undefined, lga: lgaArg },
    { initialNumItems: PAGE }
  )
  const filtering = !!search || !!lgaArg

  const exportCsv = async () => {
    setExporting(true)
    try {
      const rows = await convex.query(api.members.exportAll, { lga: lgaArg })
      download(rows, lgaArg)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Members"
        description="Everyone who registered through the Join page on the website, newest first."
        actions={
          !!total && (
            <Button variant="outline" className="h-9 px-3.5" disabled={exporting} onClick={exportCsv}>
              {exporting ? <Loader2Icon className="animate-spin" /> : <DownloadIcon />} Export CSV{lgaArg ? ` (${lgaArg})` : ""}
            </Button>
          )
        }
      />

      {total === undefined ? (
        <ListSkeleton rows={6} />
      ) : total === 0 ? (
        <EmptyState icon={UserPlusIcon} title="No members yet" description="Registrations from the Join page will appear here." />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, phone, ward, email or occupation"
                aria-label="Search members"
                className="h-9 pl-9"
              />
            </div>
            <Select items={lgaItems} value={lga} onValueChange={(v) => setLga((v as string | null) ?? ALL)}>
              <SelectTrigger aria-label="Filter by LGA" className="h-9 w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All LGAs</SelectItem>
                {zones.map((z) => (
                  <SelectGroup key={z.id}>
                    <SelectLabel>{z.name}</SelectLabel>
                    {z.lgas.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {status === "LoadingFirstPage"
              ? "Loading…"
              : filtering
                ? `Showing ${results.length}${status === "Exhausted" ? "" : "+"} matching member${results.length === 1 ? "" : "s"} of ${total}`
                : `Showing ${results.length} of ${total} member${total === 1 ? "" : "s"}`}
          </p>

          {status === "LoadingFirstPage" ? (
            <ListSkeleton rows={6} />
          ) : results.length === 0 ? (
            <EmptyState icon={SearchIcon} title="No matches" description="Try a different search or LGA." />
          ) : (
            <>
            <div className="overflow-hidden rounded-2xl border bg-card">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Phone</th>
                    <th className="hidden px-4 py-3 md:table-cell">LGA · Ward</th>
                    <th className="hidden px-4 py-3 lg:table-cell">Can help with</th>
                    <th className="px-4 py-3 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {results.map((m) => (
                    <tr key={m._id} onClick={() => setOpen(m)} className="cursor-pointer align-top hover:bg-muted/40">
                      <td className="max-w-0 px-4 py-3">
                        <button type="button" className="block w-full truncate text-left font-semibold hover:underline">
                          {m.fullName}
                        </button>
                        <span className="block truncate text-xs text-muted-foreground sm:hidden">
                          {localPhone(m.phone)} · {m.lga}
                        </span>
                        <span className="hidden truncate text-xs text-muted-foreground sm:block">{m.party}</span>
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap tabular-nums sm:table-cell">{localPhone(m.phone)}</td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <span className="block">{m.lga}</span>
                        <span className="block text-xs text-muted-foreground">{m.ward}</span>
                      </td>
                      <td className="hidden px-4 py-3 lg:table-cell">
                        {m.help.length ? (
                          <span className="flex flex-wrap gap-1">
                            {m.help.map((h) => (
                              <Badge key={h} variant="secondary" className="rounded-full">
                                {h}
                              </Badge>
                            ))}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap text-muted-foreground" title={fmt.format(m._creationTime)}>
                        {timeAgo(m._creationTime)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {status !== "Exhausted" && (
              <div className="mt-4 text-center">
                <Button variant="outline" disabled={isLoading} onClick={() => loadMore(PAGE)}>
                  {isLoading && <Loader2Icon className="animate-spin" />} Load more
                </Button>
              </div>
            )}
            </>
          )}
        </>
      )}

      <MemberDialog member={open} onClose={() => setOpen(null)} />
    </>
  )
}

function MemberDialog({ member: m, onClose }: { member: Member | null; onClose: () => void }) {
  const me = useStaff()
  const remove = useMutation(api.members.remove)
  const run = useRun()
  return (
    <Dialog open={m !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {m && (
          <>
            <DialogHeader>
              <DialogTitle>{m.fullName}</DialogTitle>
              <DialogDescription>
                Joined {fmt.format(m._creationTime)}
                {m.updatedAt && ` · details updated ${fmt.format(m.updatedAt)}`}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" nativeButton={false} render={<a href={telLink(`+${m.phone}`)} />}>
                <PhoneIcon /> Call
              </Button>
              <Button variant="outline" size="sm" nativeButton={false} render={<a href={waLink(m.phone)} target="_blank" rel="noopener noreferrer" />}>
                <MessageCircleIcon /> WhatsApp
              </Button>
              {m.email && (
                <Button variant="outline" size="sm" nativeButton={false} render={<a href={`mailto:${m.email}`} />}>
                  <MailIcon /> Email
                </Button>
              )}
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
              {(
                [
                  ["Phone", localPhone(m.phone)],
                  ["Email", m.email],
                  ["Party", m.party],
                  ["Occupation", m.occupation],
                  ["LGA", m.lga],
                  ["Ward", m.ward],
                  ["Polling unit", m.pollingUnit],
                  ["Can help with", m.help.length ? m.help.join(", ") : undefined],
                  ["Note", m.note],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words whitespace-pre-line">{v || "—"}</dd>
                </div>
              ))}
            </dl>

            {atLeast(me.role, "superadmin") && (
              <div className="flex justify-end border-t pt-4">
                <ConfirmButton
                  title={`Remove ${m.fullName}?`}
                  description="Their registration will be permanently deleted from the members list."
                  confirmLabel="Remove"
                  onConfirm={async () => {
                    const ok = await run(() => remove({ id: m._id }), { success: "Member removed.", publish: false })
                    if (ok !== undefined) onClose()
                  }}
                >
                  <Trash2Icon /> Remove member
                </ConfirmButton>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
