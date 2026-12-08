"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeftIcon, CalendarIcon, EyeIcon, Loader2Icon, Trash2Icon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { richPlainText, wordCount } from "@/convex/lib/richtext"
import { ImageField } from "@/components/admin/media"
import { dateToIso as toIso, isoToDate as toDate, slugify, useRun, useUnsavedGuard } from "@/components/admin/lib"
import { RichTextEditor } from "@/components/admin/rich-text-editor"
import { ConfirmButton, EmptyState, ListSkeleton, Panel, TextField } from "@/components/admin/ui"
import { RichText } from "@/components/site/rich-text"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import type { Img, PostCategory, RichDoc } from "@/lib/cms-types"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

const categories: PostCategory[] = ["Announcement", "Press", "Town hall", "Interface"]

type Form = {
  title: string
  slug: string
  excerpt: string
  category: PostCategory
  date: string
  content: RichDoc
  coverId?: Id<"media">
  cover?: Img
  published: boolean
}

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" })

export function PostEditor() {
  const id = useSearchParams().get("id")
  const post = useQuery(api.posts.get, id ? { id } : "skip")

  if (id && post === undefined) return <ListSkeleton rows={5} />
  if (id && post === null)
    return (
      <EmptyState
        icon={Trash2Icon}
        title="Post not found"
        description="It may have been deleted."
        action={<Link href="/admin/posts" className="text-sm font-semibold text-primary hover:underline">Back to news</Link>}
      />
    )

  const initial: Form = post
    ? {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        category: post.category,
        date: post.date,
        content: post.content,
        coverId: post.coverId,
        cover: post.cover,
        published: post.status === "published",
      }
    : { title: "", slug: "", excerpt: "", category: "Announcement", date: today(), content: { type: "doc", content: [] }, published: false }

  return <Editor key={post?._id ?? "new"} id={post?._id} initial={initial} />
}

function Editor({ id, initial }: { id?: Id<"posts">; initial: Form }) {
  const router = useRouter()
  const create = useMutation(api.posts.create)
  const update = useMutation(api.posts.update)
  const remove = useMutation(api.posts.remove)
  const run = useRun()
  const [f, setF] = useState<Form>(initial)
  const [dateOpen, setDateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)

  const debouncedTitle = useDebounced(f.title.trim())
  const check = useQuery(api.posts.checkTitle, debouncedTitle ? { title: debouncedTitle, id } : "skip")
  const titleError = check && debouncedTitle === f.title.trim() ? check.error : null
  const checking = Boolean(f.title.trim()) && (debouncedTitle !== f.title.trim() || check === undefined)

  const dirty = useMemo(() => JSON.stringify(f) !== JSON.stringify(initial), [f, initial])
  useUnsavedGuard(dirty)

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))

  const payload = () => ({
    title: f.title,
    excerpt: f.excerpt,
    category: f.category,
    date: f.date,
    coverId: f.coverId,
    status: f.published ? ("published" as const) : ("draft" as const),
    content: JSON.stringify(f.content),
  })

  async function save() {
    setSaving(true)
    if (id) {
      await run(() => update({ id, ...payload() }), { success: f.published ? "Saved and live" : "Draft saved" })
    } else {
      const newId = await run(() => create(payload()), { success: f.published ? "Published" : "Draft saved" })
      if (newId) router.replace(`/admin/posts/edit?id=${newId}`)
    }
    setSaving(false)
  }

  const words = useMemo(() => wordCount(f.content), [f.content])
  const emptyBody = useMemo(() => !richPlainText(f.content).trim(), [f.content])

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/posts" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon className="size-4" /> All news
        </Link>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setPreview((v) => !v)}>
            <EyeIcon /> {preview ? "Edit" : "Preview"}
          </Button>
          {id && (
            <ConfirmButton
              title="Delete this post?"
              description="It will be removed from the website permanently."
              onConfirm={async () => {
                const ok = await run(() => remove({ id }), { success: "Post deleted" })
                if (ok !== undefined) router.replace("/admin/posts")
              }}
            >
              <Trash2Icon /> Delete
            </ConfirmButton>
          )}
          <Button type="button" size="sm" onClick={save} disabled={saving || (!dirty && !!id) || !!titleError || checking || (f.published && emptyBody)} className="min-w-24">
            {saving && <Loader2Icon className="animate-spin" />}
            {f.published ? (id && initial.published ? "Update" : "Publish") : "Save draft"}
          </Button>
        </div>
      </div>

      {preview ? (
        <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border bg-card p-6 sm:p-10">
          <p className="type-kicker text-muted-foreground">
            <span className="text-accent-foreground">{f.category}</span> · {f.date ? formatDate(f.date) : ""}
          </p>
          <h1 className="text-[clamp(2rem,1.5rem+2vw,3.2rem)] leading-[1.05] tracking-[-0.035em]">{f.title || "Untitled"}</h1>
          <p className="type-lede text-muted-foreground">{f.excerpt}</p>
          <RichText doc={f.content} className="text-[1.05rem]" />
        </article>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Panel>
              <div className="space-y-5">
                <TextField
                  label="Title"
                  required
                  value={f.title}
                  max={160}
                  onChange={(v) => setF((p) => ({ ...p, title: v, slug: slugify(v) }))}
                  inputProps={titleError ? { "aria-invalid": true } : undefined}
                  hint={titleError ? <span className="text-destructive">{titleError}</span> : undefined}
                />
                <TextField label="Excerpt" required multiline rows={3} value={f.excerpt} max={400} onChange={(v) => set("excerpt", v)} hint="Shown on the news page, in search results and when shared on WhatsApp." />
              </div>
            </Panel>

            <Panel
              title="Body"
              description={
                <>
                  {words} words · Paste from Word or Google Docs keeps headings, lists, bold and links — everything else is stripped.
                  {f.published && emptyBody && <span className="block text-destructive">Write the post body before publishing.</span>}
                </>
              }
            >
              <RichTextEditor value={f.content} onChange={(doc) => set("content", doc)} />
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Publishing">
              <div className="space-y-5">
                <label className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block text-sm font-medium">Published</span>
                    <span className={cn("block text-xs", f.published ? "text-primary" : "text-muted-foreground")}>
                      {f.published ? "Visible on the website" : "Draft — only visible here"}
                    </span>
                  </span>
                  <Switch checked={f.published} onCheckedChange={(v) => set("published", v)} />
                </label>
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Date</p>
                  <Popover open={dateOpen} onOpenChange={setDateOpen}>
                    <PopoverTrigger
                      render={
                        <Button type="button" variant="outline" className={cn("h-10 w-full justify-start bg-background font-normal", !f.date && "text-muted-foreground")} />
                      }
                    >
                      <CalendarIcon />
                      {f.date ? formatDate(f.date) : "Pick a date"}
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={toDate(f.date)}
                        defaultMonth={toDate(f.date)}
                        onSelect={(d) => {
                          if (!d) return
                          set("date", toIso(d))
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
                  <p className="text-sm font-medium">Category</p>
                  <Select items={categories.map((c) => ({ value: c, label: c }))} value={f.category} onValueChange={(v) => v && set("category", v as PostCategory)}>
                    <SelectTrigger className="h-10 w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <TextField
                  label="URL slug"
                  value={f.slug}
                  onChange={() => {}}
                  inputProps={{ readOnly: true, tabIndex: -1, className: "h-10 cursor-default bg-muted text-muted-foreground focus-visible:ring-0" }}
                  hint={
                    <span className="break-all">
                      /news/{f.slug || "…"} · Generated from the title
                      {id && initial.published && f.slug !== initial.slug && <span className="block text-destructive">Changing the title of a published post changes its URL — old links will stop working.</span>}
                    </span>
                  }
                />
              </div>
            </Panel>
            <Panel title="Cover image">
              <ImageField
                label="Shown at the top of the post and when shared"
                value={f.coverId}
                image={f.cover}
                aspect="aspect-[16/9]"
                onChange={(mid, m) => setF((p) => ({ ...p, coverId: mid, cover: m ? { publicId: m.publicId, version: m.version, alt: m.alt, width: m.width, height: m.height } : undefined }))}
              />
            </Panel>
          </div>
        </div>
      )}
    </>
  )
}
