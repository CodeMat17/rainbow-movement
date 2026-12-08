"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { ExternalLinkIcon, NewspaperIcon, PenSquareIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import { useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { buttonClass } from "@/components/ui/button-variants"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate } from "@/lib/format"

export default function PostsPage() {
  const posts = useQuery(api.posts.list)
  const remove = useMutation(api.posts.remove)
  const run = useRun()
  const [q, setQ] = useState("")
  const [tab, setTab] = useState<"all" | "published" | "draft">("all")

  const rows = useMemo(
    () =>
      (posts ?? []).filter(
        (p) => (tab === "all" || p.status === tab) && (!q || `${p.title} ${p.excerpt} ${p.category}`.toLowerCase().includes(q.toLowerCase()))
      ),
    [posts, q, tab]
  )

  return (
    <>
      <PageHeader
        title="News"
        description="Announcements, press releases and interface reports. Drafts are never shown on the website."
        actions={
          <Link href="/admin/posts/edit" className={buttonClass({ className: "h-9 px-3.5" })}>
            <PlusIcon /> New post
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="published">Published</TabsTrigger>
            <TabsTrigger value="draft">Drafts</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts" className="h-9 bg-background pl-9" aria-label="Search posts" />
        </div>
      </div>

      {posts === undefined ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={NewspaperIcon}
          title={posts.length ? "No matching posts" : "No posts yet"}
          description={posts.length ? "Try another search or filter." : "Write the first announcement for Ndi Enugu."}
          action={
            !posts.length && (
              <Link href="/admin/posts/edit" className={buttonClass({ className: "h-9 px-3.5" })}>
                <PlusIcon /> New post
              </Link>
            )
          }
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {rows.map((p) => (
            <li key={p._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={p.status === "published" ? "default" : "secondary"} className="rounded-full">
                    {p.status === "published" ? "Published" : "Draft"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {p.category} · {formatDate(p.date)}
                  </span>
                </div>
                <Link href={`/admin/posts/edit?id=${p._id}`} className="block truncate font-semibold hover:underline">
                  {p.title}
                </Link>
                <p className="line-clamp-1 text-sm text-muted-foreground">{p.excerpt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {p.status === "published" && (
                  <a href={`/news/${p.slug}`} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "ghost", size: "icon-sm" })} aria-label="View on site">
                    <ExternalLinkIcon />
                  </a>
                )}
                <Link href={`/admin/posts/edit?id=${p._id}`} className={buttonClass({ variant: "ghost", size: "icon-sm" })} aria-label="Edit">
                  <PenSquareIcon />
                </Link>
                <ConfirmButton
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete"
                  className="text-destructive hover:text-destructive"
                  title={`Delete “${p.title}”?`}
                  description="This removes the post from the website permanently."
                  onConfirm={() => run(() => remove({ id: p._id }), { success: "Post deleted" })}
                >
                  <Trash2Icon />
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
