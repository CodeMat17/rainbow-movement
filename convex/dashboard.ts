import { v } from "convex/values"
import { query } from "./_generated/server"
import { atLeast, requireStaff } from "./lib/authz"

export const overview = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireStaff(ctx)
    const [settings, posts, candidates, events, leaders, media, slots, members, recent] = await Promise.all([
      ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", "site"))
        .unique(),
      ctx.db.query("posts").collect(),
      ctx.db.query("candidates").collect(),
      ctx.db.query("events").collect(),
      ctx.db.query("leaders").collect(),
      ctx.db.query("media").collect(),
      ctx.db.query("photoSlots").collect(),
      ctx.db.query("members").collect(),
      atLeast(me.role, "admin") ? ctx.db.query("audit").order("desc").take(8) : Promise.resolve([]),
    ])
    return {
      seeded: settings !== null,
      posts: { total: posts.length, drafts: posts.filter((p) => p.status === "draft").length },
      candidates: {
        total: candidates.length,
        published: candidates.filter((c) => c.published).length,
        adopted: candidates.filter((c) => c.status === "adopted").length,
      },
      events: { total: events.length, upcoming: events.filter((e) => e.status === "upcoming").length },
      leaders: leaders.length,
      media: media.length,
      slotsFilled: slots.length,
      members: {
        total: members.length,
        thisWeek: members.filter((m) => m._creationTime > Date.now() - 7 * 24 * 60 * 60 * 1000).length,
      },
      recent: recent.map((a) => ({ _id: a._id, at: a._creationTime, who: a.actorEmail, summary: a.summary })),
    }
  },
})

export const activity = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    await requireStaff(ctx, "admin")
    const n = Math.min(Math.max(limit ?? 100, 1), 500)
    const rows = await ctx.db.query("audit").order("desc").take(n)
    return rows.map((a) => ({
      _id: a._id,
      at: a._creationTime,
      who: a.actorEmail,
      action: a.action,
      entity: a.entity,
      summary: a.summary,
    }))
  },
})
