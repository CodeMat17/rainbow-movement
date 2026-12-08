import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { candidateStatus, clampScore, fail, office, optionalText, scores, text } from "./lib/validators"
import { toImg } from "./public"

const fields = {
  name: v.string(),
  office,
  constituency: v.string(),
  party: v.string(),
  status: candidateStatus,
  scores: v.optional(scores),
  summary: v.optional(v.string()),
  photoId: v.optional(v.id("media")),
  published: v.boolean(),
}

type Input = {
  name: string
  constituency: string
  party: string
  summary?: string
  scores?: Record<string, number | undefined>
}

function clean(a: Input) {
  const s = a.scores
  return {
    name: text(a.name, "Name", { max: 100 }),
    constituency: text(a.constituency, "Constituency", { max: 100 }),
    party: text(a.party, "Party", { max: 40 }),
    summary: optionalText(a.summary, "Summary", { max: 1200, multiline: true }),
    scores: s
      ? {
          capacity: clampScore(s.capacity),
          record: clampScore(s.record),
          integrity: clampScore(s.integrity),
          grassroots: clampScore(s.grassroots),
          independence: clampScore(s.independence),
          plan: clampScore(s.plan),
        }
      : undefined,
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const rows = await ctx.db.query("candidates").collect()
    rows.sort((a, b) => b.updatedAt - a.updatedAt)
    return Promise.all(rows.map(async (c) => ({ ...c, photo: c.photoId ? toImg(await ctx.db.get(c.photoId)) : undefined })))
  },
})

export const create = mutation({
  args: fields,
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx)
    if (args.photoId && !(await ctx.db.get(args.photoId))) fail("Photo not found.")
    if ((await ctx.db.query("candidates").collect()).length >= 1000) fail("Candidate limit reached.")
    const id = await ctx.db.insert("candidates", {
      ...clean(args),
      office: args.office,
      status: args.status,
      photoId: args.photoId,
      published: args.published,
      updatedAt: Date.now(),
    })
    await audit(ctx, me, "create", "candidate", `Added ${args.name}`, id)
    return id
  },
})

export const update = mutation({
  args: { id: v.id("candidates"), ...fields },
  handler: async (ctx, { id, ...args }) => {
    const me = await requireStaff(ctx)
    if (!(await ctx.db.get(id))) fail("Candidate not found.")
    if (args.photoId && !(await ctx.db.get(args.photoId))) fail("Photo not found.")
    await ctx.db.patch(id, {
      ...clean(args),
      office: args.office,
      status: args.status,
      photoId: args.photoId,
      published: args.published,
      updatedAt: Date.now(),
    })
    await audit(ctx, me, "update", "candidate", `Updated ${args.name}`, id)
  },
})

export const setPublished = mutation({
  args: { id: v.id("candidates"), published: v.boolean() },
  handler: async (ctx, { id, published }) => {
    const me = await requireStaff(ctx)
    const c = await ctx.db.get(id)
    if (!c) fail("Candidate not found.")
    await ctx.db.patch(id, { published, updatedAt: Date.now() })
    await audit(ctx, me, published ? "publish" : "unpublish", "candidate", `${published ? "Published" : "Unpublished"} ${c.name}`, id)
  },
})

export const remove = mutation({
  args: { id: v.id("candidates") },
  handler: async (ctx, { id }) => {
    const me = await requireStaff(ctx)
    const c = await ctx.db.get(id)
    if (!c) return
    await ctx.db.delete(id)
    await audit(ctx, me, "delete", "candidate", `Deleted ${c.name}`, id)
  },
})
