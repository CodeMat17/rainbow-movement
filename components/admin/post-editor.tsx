"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeftIcon, ArrowDownIcon, ArrowUpIcon, EyeIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { ImageField } from "@/components/admin/media"
import { slugify, useRun, useUnsavedGuard } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, Panel, TextField } from "@/components/admin/ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { Img, PostCategory } from "@/lib/cms-types"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

const categories: PostCategory[] = ["Announcement", "Press", "Town hall", "Interface"]

type Section = { heading: string; text: string }
type Form = {
  title: string
  slug: string
  excerpt: string
  category: PostCategory
  date: string
  sections: Section[]
  coverId?: Id<"media">
  cover?: Img
  published: boolean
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
        sections: post.body.map((s) => ({ heading: s.heading ?? "", text: s.paragraphs.join("\n\n") })),
        coverId: post.coverId,
        cover: post.cover,
        published: post.status === "published",
      }
    : { title: "", slug: "", excerpt: "", category: "Announcement", date: today(), sections: [{ heading: "", text: "" }], published: false }

  return <Editor key={post?._id ?? "new"} id={post?._id} initial={initial} />
}

function Editor({ id, initial }: { id?: Id<"posts">; initial: Form }) {
  const router = useRouter()
  const create = useMutation(api.posts.create)
  const update = useMutation(api.posts.update)
  const remove = useMutation(api.posts.remove)
  const run = useRun()
  const [f, setF] = useState<Form>(initial)
  const [slugTouched, setSlugTouched] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)

  const dirty = useMemo(() => JSON.stringify(f) !== JSON.stringify(initial), [f, initial])
  useUnsavedGuard(dirty)

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))
  const setSection = (i: number, patch: Partial<Section>) => set("sections", f.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)))

  const payload = () => ({
    title: f.title,
    slug: f.slug,
    excerpt: f.excerpt,
    category: f.category,
    date: f.date,
    coverId: f.coverId,
    status: f.published ? ("published" as const) : ("draft" as const),
    body: f.sections.map((s) => ({
      heading: s.heading.trim() || undefined,
      paragraphs: s.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    })),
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

  const words = f.sections.reduce((n, s) => n + (s.text.trim() ? s.text.trim().split(/\s+/).length : 0), 0)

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
          <Button type="button" size="sm" onClick={save} disabled={saving || (!dirty && !!id)} className="min-w-24">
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
          {f.sections.map((s, i) => (
            <section key={i} className="space-y-4">
              {s.heading && <h2 className="type-title">{s.heading}</h2>}
              {s.text.split(/\n\s*\n/).filter((p) => p.trim()).map((p, j) => (
                <p key={j} className="text-[1.05rem] leading-[1.8] whitespace-pre-line text-foreground/80">{p.trim()}</p>
              ))}
            </section>
          ))}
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
                  onChange={(v) => setF((p) => ({ ...p, title: v, slug: slugTouched ? p.slug : slugify(v) }))}
                />
                <TextField label="Excerpt" required multiline rows={3} value={f.excerpt} max={400} onChange={(v) => set("excerpt", v)} hint="Shown on the news page, in search results and when shared on WhatsApp." />
              </div>
            </Panel>

            <Panel title="Body" description={`${words} words · Separate paragraphs with a blank line.`}>
              <div className="space-y-4">
                {f.sections.map((s, i) => (
                  <div key={i} className="rounded-xl border bg-background p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Section {i + 1}</span>
                      <div className="flex gap-0.5">
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...f.sections]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set("sections", n) }}>
                          <ArrowUpIcon />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === f.sections.length - 1} onClick={() => { const n = [...f.sections]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set("sections", n) }}>
                          <ArrowDownIcon />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove section" className="text-destructive hover:text-destructive" disabled={f.sections.length === 1} onClick={() => set("sections", f.sections.filter((_, j) => j !== i))}>
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                    <Input placeholder="Heading (optional)" value={s.heading} maxLength={140} onChange={(e) => setSection(i, { heading: e.target.value })} className="mb-2 h-10 bg-background font-semibold" aria-label={`Section ${i + 1} heading`} />
                    <Textarea placeholder="Write here…" rows={8} value={s.text} onChange={(e) => setSection(i, { text: e.target.value })} className="min-h-0 resize-y bg-background leading-relaxed" aria-label={`Section ${i + 1} text`} />
                  </div>
                ))}
                {f.sections.length < 40 && (
                  <Button type="button" variant="outline" size="sm" onClick={() => set("sections", [...f.sections, { heading: "", text: "" }])}>
                    <PlusIcon /> Add section
                  </Button>
                )}
              </div>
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
                <TextField label="Date" type="date" value={f.date} onChange={(v) => set("date", v)} />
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
                  max={96}
                  onChange={(v) => {
                    setSlugTouched(true)
                    set("slug", v.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
                  }}
                  hint={<span className="break-all">/news/{f.slug || "…"}</span>}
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
