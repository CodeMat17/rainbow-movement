import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { eventStatus, fail, isoDate, optionalText, text } from "./lib/validators"

const fields = {
  title: v.string(),
  description: v.string(),
  date: v.optional(v.string()),
  location: v.optional(v.string()),
  status: eventStatus,
}

function clean(a: { title: string; description: string; date?: string; location?: string; status: "upcoming" | "tba" | "past" }) {
  return {
    title: text(a.title, "Title", { max: 140 }),
    description: text(a.description, "Description", { max: 800, multiline: true }),
    date: isoDate(a.date),
    location: optionalText(a.location, "Location", { max: 140 }),
    status: a.status,
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    return ctx.db.query("events").withIndex("by_order").collect()
  },
})

export const create = mutation({
  args: fields,
  handler: async (ctx, a) => {
    const me = await requireStaff(ctx)
    const last = await ctx.db.query("events").withIndex("by_order").order("desc").first()
    if (last && last.order > 500) fail("Event limit reached.")
    const id = await ctx.db.insert("events", { ...clean(a), order: (last?.order ?? -1) + 1 })
    await audit(ctx, me, "create", "event", `Added “${a.title}”`, id)
    return id
  },
})

export const update = mutation({
  args: { id: v.id("events"), ...fields },
  handler: async (ctx, { id, ...a }) => {
    const me = await requireStaff(ctx)
    if (!(await ctx.db.get(id))) fail("Event not found.")
    await ctx.db.patch(id, clean(a))
    await audit(ctx, me, "update", "event", `Updated “${a.title}”`, id)
  },
})

export const remove = mutation({
  args: { id: v.id("events") },
  handler: async (ctx, { id }) => {
    const me = await requireStaff(ctx)
    const e = await ctx.db.get(id)
    if (!e) return
    await ctx.db.delete(id)
    await audit(ctx, me, "delete", "event", `Deleted “${e.title}”`, id)
  },
})

export const reorder = mutation({
  args: { ids: v.array(v.id("events")) },
  handler: async (ctx, { ids }) => {
    const me = await requireStaff(ctx)
    if (ids.length > 500) fail("Too many items.")
    for (const [i, id] of ids.entries()) if (await ctx.db.get(id)) await ctx.db.patch(id, { order: i })
    await audit(ctx, me, "reorder", "event", "Reordered events")
  },
})
