"use client"

import { useState } from "react"
import { useQuery } from "convex/react"
import { ActivityIcon, ShieldIcon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import { useStaff } from "@/components/admin/auth-gate"
import { atLeast } from "@/components/admin/roles"
import { timeAgo } from "@/components/admin/lib"
import { EmptyState, ListSkeleton, PageHeader } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })

export default function ActivityPage() {
  const me = useStaff()
  if (!atLeast(me.role, "admin")) return <EmptyState icon={ShieldIcon} title="Admins only" />
  return <Log />
}

function Log() {
  const [limit, setLimit] = useState(100)
  const rows = useQuery(api.dashboard.activity, { limit })
  return (
    <>
      <PageHeader title="Activity log" description="Every change made in the dashboard, who made it and when. Entries can't be edited or deleted." />
      {rows === undefined ? (
        <ListSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState icon={ActivityIcon} title="Nothing yet" />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Who</th>
                  <th className="hidden px-4 py-3 md:table-cell">Area</th>
                  <th className="px-4 py-3">What</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r._id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap" title={fmt.format(r.at)}>{timeAgo(r.at)}</td>
                    <td className="max-w-[10rem] truncate px-4 py-3 text-muted-foreground">{r.who}</td>
                    <td className="hidden px-4 py-3 md:table-cell"><Badge variant="secondary" className="rounded-full capitalize">{r.entity}</Badge></td>
                    <td className="px-4 py-3">{r.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length >= limit && limit < 500 && (
            <div className="mt-4 text-center">
              <Button variant="outline" onClick={() => setLimit((l) => Math.min(l + 100, 500))}>Load more</Button>
            </div>
          )}
        </>
      )}
    </>
  )
}
