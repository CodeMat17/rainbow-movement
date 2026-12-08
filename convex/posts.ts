import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import type { Id } from "./_generated/dataModel"
import { slugify } from "./lib/slug"
import { RichTextError, richPlainText, sanitizeRichDoc, sectionsToRichDoc } from "./lib/richtext"
import { fail, isoDate, postCategory, slug as cleanSlug, text } from "./lib/validators"
import { toImg } from "./public"

/** The slug is never sent by the client — it is always derived from the title. */
const fields = {
  title: v.string(),
  excerpt: v.string(),
  category: postCategory,
  date: v.string(),
  /** Tiptap JSON (stringified). Rebuilt from an allow-list on the server before it is stored. */
  content: v.string(),
  coverId: v.optional(v.id("media")),
  status: v.union(v.literal("draft"), v.literal("published")),
}

/** Sanitises the rich-text body and returns it as the JSON string to store. */
function cleanContent(raw: string, status: "draft" | "published") {
  let doc
  try {
    doc = sanitizeRichDoc(raw)
  } catch (e) {
    fail(e instanceof RichTextError ? e.message : "The post body could not be read.")
  }
  if (status === "published" && !richPlainText(doc).trim()) fail("Write the post body before publishing.")
  return JSON.stringify(doc)
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const rows = await ctx.db.query("posts").collect()
    rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.updatedAt - a.updatedAt))
    return rows.map((p) => ({ _id: p._id, slug: p.slug, title: p.title, excerpt: p.excerpt, category: p.category, date: p.date, status: p.status, updatedAt: p.updatedAt }))
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx)
    const id = ctx.db.normalizeId("posts", args.id)
    const p = id ? await ctx.db.get(id) : null
    if (!p) return null
    const { body, content, ...rest } = p
    return {
      ...rest,
      // Old posts are converted on the fly and stored in the new format on their next save.
      content: content ? sanitizeRichDoc(content) : sectionsToRichDoc(body),
      cover: p.coverId ? toImg(await ctx.db.get(p.coverId)) : undefined,
    }
  },
})

const titleKey = (t: string) => t.trim().replace(/\s+/g, " ").toLowerCase()

/** Titles and slugs must both be unique. Returns a reason when they are not. */
async function conflict(ctx: Parameters<typeof requireStaff>[0], title: string, except?: Id<"posts">) {
  const slug = slugify(title)
  if (!slug) return "Title must contain at least one letter or number."
  const sameSlug = await ctx.db
    .query("posts")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first()
  if (sameSlug && sameSlug._id !== except) {
    return titleKey(sameSlug.title) === titleKey(title)
      ? "Another post already has this title."
      : `This title produces the same URL as “${sameSlug.title}”. Please choose a different title.`
  }
  const key = titleKey(title)
  for await (const p of ctx.db.query("posts")) {
    if (p._id !== except && titleKey(p.title) === key) return "Another post already has this title."
  }
  return null
}

async function uniqueSlugFor(ctx: Parameters<typeof requireStaff>[0], title: string, except?: Id<"posts">) {
  const reason = await conflict(ctx, title, except)
  if (reason) fail(reason)
  return cleanSlug(slugify(title))
}

/** Live check for the editor: is this title (and the slug it produces) free? */
export const checkTitle = query({
  args: { title: v.string(), id: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx)
    if (!args.title.trim()) return { slug: "", error: null }
    const except = args.id ? (ctx.db.normalizeId("posts", args.id) ?? undefined) : undefined
    return { slug: slugify(args.title), error: await conflict(ctx, args.title, except) }
  },
})

export const create = mutation({
  args: fields,
  handler: async (ctx, a) => {
    const me = await requireStaff(ctx)
    const slug = await uniqueSlugFor(ctx, a.title)
    if (a.coverId && !(await ctx.db.get(a.coverId))) fail("Cover image not found.")
    const id = await ctx.db.insert("posts", {
      slug,
      title: text(a.title, "Title", { max: 160 }),
      excerpt: text(a.excerpt, "Excerpt", { max: 400, multiline: true }),
      category: a.category,
      date: isoDate(a.date) ?? fail("Date is required."),
      content: cleanContent(a.content, a.status),
      coverId: a.coverId,
      status: a.status,
      updatedAt: Date.now(),
      updatedBy: me._id,
    })
    await audit(ctx, me, "create", "post", `Created “${a.title}” (${a.status})`, id)
    return id
  },
})

export const update = mutation({
  args: { id: v.id("posts"), ...fields },
  handler: async (ctx, { id, ...a }) => {
    const me = await requireStaff(ctx)
    const prev = await ctx.db.get(id)
    if (!prev) fail("Post not found.")
    const slug = await uniqueSlugFor(ctx, a.title, id)
    if (a.coverId && !(await ctx.db.get(a.coverId))) fail("Cover image not found.")
    await ctx.db.patch(id, {
      slug,
      title: text(a.title, "Title", { max: 160 }),
      excerpt: text(a.excerpt, "Excerpt", { max: 400, multiline: true }),
      category: a.category,
      date: isoDate(a.date) ?? fail("Date is required."),
      content: cleanContent(a.content, a.status),
      body: undefined, // drop the legacy format once a post is saved as rich text
      coverId: a.coverId,
      status: a.status,
      updatedAt: Date.now(),
      updatedBy: me._id,
    })
    const verb = prev.status !== a.status ? (a.status === "published" ? "Published" : "Unpublished") : "Updated"
    await audit(ctx, me, "update", "post", `${verb} “${a.title}”`, id)
    return { slug, previousSlug: prev.slug }
  },
})

export const remove = mutation({
  args: { id: v.id("posts") },
  handler: async (ctx, { id }) => {
    const me = await requireStaff(ctx)
    const p = await ctx.db.get(id)
    if (!p) return
    await ctx.db.delete(id)
    await audit(ctx, me, "delete", "post", `Deleted “${p.title}”`, id)
  },
})
