import { v } from "convex/values"
import { query, type QueryCtx } from "./_generated/server"
import type { Doc, Id } from "./_generated/dataModel"
import type { Img, PostFull, SiteContent } from "../lib/cms-types"
import { sanitizeRichDoc } from "./lib/richtext"

/*
 * Read-only, unauthenticated queries for the public website.
 * They only ever return published content and never expose internal fields
 * (staff ids, draft posts, unpublished candidates, audit data).
 */

export function toImg(m: Doc<"media"> | null | undefined): Img | undefined {
  if (!m) return undefined
  return { publicId: m.publicId, alt: m.alt, width: m.width, height: m.height, version: m.version }
}

async function img(ctx: QueryCtx, id: Id<"media"> | undefined) {
  return id ? toImg(await ctx.db.get(id)) : undefined
}

/** Returns null until the CMS has been seeded, so the site falls back to its built-in copy. */
export const site = query({
  args: {},
  handler: async (ctx): Promise<SiteContent | null> => {
    const s = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "site"))
      .unique()
    if (!s) return null

    const [leaders, candidates, posts, events, slots] = await Promise.all([
      ctx.db.query("leaders").withIndex("by_order").collect(),
      ctx.db.query("candidates").collect(),
      ctx.db
        .query("posts")
        .withIndex("by_status_date", (q) => q.eq("status", "published"))
        .order("desc")
        .take(200),
      ctx.db.query("events").withIndex("by_order").collect(),
      ctx.db.query("photoSlots").collect(),
    ])

    const photos: SiteContent["photos"] = {}
    for (const slot of slots) photos[slot.key] = await img(ctx, slot.mediaId)

    return {
      settings: {
        tagline: s.tagline,
        description: s.description,
        aim: s.aim,
        mission: s.mission,
        vision: s.vision,
        problems: s.problems,
        steps: s.steps,
        requirements: s.requirements,
        partners: s.partners,
        partyBadges: s.partyBadges,
        standFor: s.standFor,
        standAgainst: s.standAgainst,
        elections: s.elections,
        patron: s.patron,
        zoneCoordinators: s.zoneCoordinators,
        lgaCoordinators: s.lgaCoordinators,
      },
      leaders: await Promise.all(
        leaders
          .filter((l) => l.visible)
          .map(async (l) => ({
            id: l._id,
            name: l.name,
            role: l.role,
            phone: l.phone,
            whatsapp: l.whatsapp,
            photo: await img(ctx, l.photoId),
          }))
      ),
      candidates: await Promise.all(
        candidates
          .filter((c) => c.published)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(async (c) => ({
            id: c._id,
            name: c.name,
            office: c.office,
            constituency: c.constituency,
            party: c.party,
            status: c.status,
            scores: c.status === "assessed" || c.status === "adopted" ? stripUndefined(c.scores) : undefined,
            summary: c.summary,
            photo: await img(ctx, c.photoId),
          }))
      ),
      posts: await Promise.all(
        posts.map(async (p) => ({
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          date: p.date,
          category: p.category,
          cover: await img(ctx, p.coverId),
        }))
      ),
      events: events.map((e) => ({
        title: e.title,
        description: e.description,
        date: e.date,
        location: e.location,
        status: e.status,
      })),
      photos,
    }
  },
})

export const post = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }): Promise<{ seeded: boolean; post: PostFull | null }> => {
    const seeded = (await ctx.db.query("settings").first()) !== null
    if (slug.length > 96) return { seeded, post: null }
    const p = await ctx.db
      .query("posts")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique()
    if (!p || p.status !== "published") return { seeded, post: null }
    const post: PostFull = {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      date: p.date,
      category: p.category,
      // Re-sanitised on the way out too, so nothing outside the allow-list ever reaches the page.
      ...(p.content ? { content: sanitizeRichDoc(p.content) } : { body: p.body ?? [] }),
      cover: await img(ctx, p.coverId),
    }
    return { seeded, post }
  },
})

function stripUndefined<T extends object>(o: T | undefined) {
  if (!o) return undefined
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)) as Partial<T>
}
