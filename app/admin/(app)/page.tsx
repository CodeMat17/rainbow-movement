"use client"

import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  DatabaseIcon,
  ImagesIcon,
  NewspaperIcon,
  PenSquareIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  UsersIcon,
  VoteIcon,
} from "lucide-react"
import { api } from "@/convex/_generated/api"
import { useStaff } from "@/components/admin/auth-gate"
import { atLeast } from "@/components/admin/roles"
import { timeAgo, useRun } from "@/components/admin/lib"
import { ListSkeleton, PageHeader, Panel } from "@/components/admin/ui"
import { Button } from "@/components/ui/button"
import { buttonClass } from "@/components/ui/button-variants"
import { photos } from "@/lib/media"

export default function OverviewPage() {
  const me = useStaff()
  const data = useQuery(api.dashboard.overview)
  const importDefaults = useMutation(api.settings.importDefaults)
  const run = useRun()
  const first = me.name.split(" ").find((w) => !w.endsWith(".")) ?? me.name
  const hour = new Date().getHours()
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

  return (
    <>
      <PageHeader
        title={`${greeting}, ${first}.`}
        description="Everything on the public website is managed from here. Changes go live within seconds of saving."
        actions={
          <Link href="/admin/posts/edit" className={buttonClass({ className: "h-9 px-3.5" })}>
            <PenSquareIcon /> Write a post
          </Link>
        }
      />

      {data && !data.seeded && (
        <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-gold/40 bg-gold/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <DatabaseIcon className="mt-0.5 size-5 shrink-0 text-accent-foreground" />
            <div>
              <p className="font-semibold">Import the website&apos;s current content</p>
              <p className="text-sm text-muted-foreground">
                The site is still showing its built-in copy. Import it once to make every page editable here.
              </p>
            </div>
          </div>
          {atLeast(me.role, "admin") ? (
            <Button onClick={() => run(() => importDefaults({}), { success: "Content imported. Everything is now editable." })}>
              Import content
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">Ask an admin to import it.</p>
          )}
        </div>
      )}

      {!me.twoFactorEnabled && (
        <Link
          href="/admin/account"
          className="mb-8 flex items-center justify-between gap-4 rounded-2xl border bg-card p-5 transition-colors hover:bg-muted/50"
        >
          <div className="flex gap-3">
            <ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold">Protect your account with two-factor authentication</p>
              <p className="text-sm text-muted-foreground">It takes a minute and stops anyone who learns your password.</p>
            </div>
          </div>
          <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {!data ? (
        <ListSkeleton rows={3} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <Stat href="/admin/members" icon={UserPlusIcon} label="Members" value={data.members.total} sub={`${data.members.thisWeek} joined this week`} />
          <Stat href="/admin/posts" icon={NewspaperIcon} label="News posts" value={data.posts.total} sub={data.posts.drafts ? `${data.posts.drafts} draft${data.posts.drafts > 1 ? "s" : ""}` : "All published"} />
          <Stat href="/admin/candidates" icon={VoteIcon} label="Candidates" value={data.candidates.total} sub={`${data.candidates.published} published · ${data.candidates.adopted} adopted`} />
          <Stat href="/admin/events" icon={CalendarDaysIcon} label="Events" value={data.events.total} sub={`${data.events.upcoming} upcoming`} />
          <Stat href="/admin/media" icon={ImagesIcon} label="Photos" value={data.media} sub={`${data.slotsFilled}/${Object.keys(photos).length} site slots filled`} />
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Panel title="Quick actions" className="lg:col-span-2">
          <div className="grid gap-2">
            {[
              { href: "/admin/posts/edit", label: "Publish an announcement", icon: NewspaperIcon },
              { href: "/admin/candidates", label: "Add or score a candidate", icon: VoteIcon },
              { href: "/admin/events", label: "Schedule an event", icon: CalendarDaysIcon },
              { href: "/admin/media", label: "Change site photos", icon: ImagesIcon },
              { href: "/admin/leaders", label: "Update leadership contacts", icon: UsersIcon },
            ].map((a) => (
              <Link key={a.href + a.label} href={a.href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                <a.icon className="size-4 text-primary" />
                <span className="flex-1">{a.label}</span>
                <ArrowRightIcon className="size-3.5 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </Panel>
        <Panel
          title="Recent activity"
          className="lg:col-span-3"
          actions={
            atLeast(me.role, "admin") && (
              <Link href="/admin/activity" className="text-sm font-medium text-primary hover:underline">
                View all
              </Link>
            )
          }
        >
          {!atLeast(me.role, "admin") ? (
            <p className="text-sm text-muted-foreground">The activity log is visible to admins.</p>
          ) : !data ? (
            <ListSkeleton rows={3} />
          ) : data.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes yet.</p>
          ) : (
            <ol className="space-y-4">
              {data.recent.map((r) => (
                <li key={r._id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary/60" />
                  <div className="min-w-0">
                    <p className="truncate">{r.summary}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.who} · {timeAgo(r.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </>
  )
}

function Stat({ href, icon: Icon, label, value, sub }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string; value: number; sub: string }) {
  return (
    <Link href={href} className="group rounded-2xl border bg-card p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="type-numeral mt-3 text-4xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </Link>
  )
}
