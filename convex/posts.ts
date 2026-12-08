import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { fail, isoDate, list as limit, optionalText, postCategory, postSection, slug as cleanSlug, text } from "./lib/validators"
import { toImg } from "./public"

const fields = {
  slug: v.string(),
  title: v.string(),
  excerpt: v.string(),
  category: postCategory,
  date: v.string(),
  body: v.array(postSection),
  coverId: v.optional(v.id("media")),
  status: v.union(v.literal("draft"), v.literal("published")),
}

function cleanBody(body: { heading?: string; paragraphs: string[] }[]) {
  return limit(body, "Sections", 40).map((s, i) => ({
    heading: optionalText(s.heading, `Section ${i + 1} heading`, { max: 140 }),
    paragraphs: limit(s.paragraphs, `Section ${i + 1} paragraphs`, 40)
      .map((p) => text(p, `Section ${i + 1} paragraph`, { min: 0, max: 5000, multiline: true }))
      .filter(Boolean),
  })).filter((s) => s.heading || s.paragraphs.length)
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
    return { ...p, cover: p.coverId ? toImg(await ctx.db.get(p.coverId)) : undefined }
  },
})

async function assertUniqueSlug(ctx: Parameters<typeof requireStaff>[0], slug: string, except?: string) {
  const hit = await ctx.db
    .query("posts")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique()
  if (hit && hit._id !== except) fail("Another post already uses that slug.")
}

export const create = mutation({
  args: fields,
  handler: async (ctx, a) => {
    const me = await requireStaff(ctx)
    const slug = cleanSlug(a.slug)
    await assertUniqueSlug(ctx, slug)
    if (a.coverId && !(await ctx.db.get(a.coverId))) fail("Cover image not found.")
    const id = await ctx.db.insert("posts", {
      slug,
      title: text(a.title, "Title", { max: 160 }),
      excerpt: text(a.excerpt, "Excerpt", { max: 400, multiline: true }),
      category: a.category,
      date: isoDate(a.date) ?? fail("Date is required."),
      body: cleanBody(a.body),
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
    const slug = cleanSlug(a.slug)
    await assertUniqueSlug(ctx, slug, id)
    if (a.coverId && !(await ctx.db.get(a.coverId))) fail("Cover image not found.")
    await ctx.db.patch(id, {
      slug,
      title: text(a.title, "Title", { max: 160 }),
      excerpt: text(a.excerpt, "Excerpt", { max: 400, multiline: true }),
      category: a.category,
      date: isoDate(a.date) ?? fail("Date is required."),
      body: cleanBody(a.body),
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
