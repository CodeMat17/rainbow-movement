import { v } from "convex/values"
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { sectionsToRichDoc } from "./lib/richtext"
import {
  coordinator,
  election,
  isoDateTime,
  list,
  listItem,
  optionalText,
  phone,
  text,
} from "./lib/validators"
import { defaultLeaders, defaultPosts, defaultSettings } from "../lib/cms-defaults"
import { events as defaultEvents } from "../lib/content"
import type { Doc } from "./_generated/dataModel"

async function getDoc(ctx: QueryCtx | MutationCtx) {
  return ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "site"))
    .unique()
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const doc = await getDoc(ctx)
    return { seeded: doc !== null, settings: doc ?? { ...defaultSettings, key: "site" as const, updatedAt: 0 } }
  },
})

const patchArgs = v.object({
  tagline: v.optional(v.string()),
  description: v.optional(v.string()),
  aim: v.optional(v.string()),
  mission: v.optional(v.string()),
  vision: v.optional(v.string()),
  problems: v.optional(v.array(listItem)),
  steps: v.optional(v.array(listItem)),
  requirements: v.optional(v.array(listItem)),
  partners: v.optional(v.array(v.string())),
  partyBadges: v.optional(v.array(v.string())),
  standFor: v.optional(v.array(v.string())),
  standAgainst: v.optional(v.array(v.string())),
  elections: v.optional(v.array(election)),
  patron: v.optional(v.string()),
  zoneCoordinators: v.optional(v.array(coordinator)),
  lgaCoordinators: v.optional(v.array(coordinator)),
})

const items = (arr: { title: string; body: string }[], field: string, max = 12) =>
  list(arr, field, max).map((x, i) => ({
    title: text(x.title, `${field} #${i + 1} title`, { max: 120 }),
    body: text(x.body, `${field} #${i + 1} text`, { max: 600, multiline: true }),
  }))

const strings = (arr: string[], field: string, max = 24, len = 160) =>
  list(arr, field, max)
    .map((s, i) => text(s, `${field} #${i + 1}`, { max: len }))
    .filter(Boolean)

const coordinators = (arr: { area: string; name: string; phone?: string }[], field: string) =>
  list(arr, field, 40).map((c) => ({
    area: text(c.area, `${field} area`, { max: 60 }),
    name: optionalText(c.name, `${field} name`, { max: 80 }) ?? "",
    phone: phone(c.phone),
  }))

export const update = mutation({
  args: { patch: patchArgs },
  handler: async (ctx, { patch: p }) => {
    const me = await requireStaff(ctx)
    const clean: Partial<Doc<"settings">> = {}
    if (p.tagline !== undefined) clean.tagline = text(p.tagline, "Tagline", { max: 160 })
    if (p.description !== undefined) clean.description = text(p.description, "Description", { max: 400, multiline: true })
    if (p.aim !== undefined) clean.aim = text(p.aim, "Aim", { max: 800, multiline: true })
    if (p.mission !== undefined) clean.mission = text(p.mission, "Mission", { max: 800, multiline: true })
    if (p.vision !== undefined) clean.vision = text(p.vision, "Vision", { max: 400, multiline: true })
    if (p.problems) clean.problems = items(p.problems, "Problem", 8)
    if (p.steps) clean.steps = items(p.steps, "Step", 8)
    if (p.requirements) clean.requirements = items(p.requirements, "Requirement", 8)
    if (p.partners) clean.partners = strings(p.partners, "Partner", 24, 60)
    if (p.partyBadges) clean.partyBadges = strings(p.partyBadges, "Party", 16, 16)
    if (p.standFor) clean.standFor = strings(p.standFor, "We stand for", 12)
    if (p.standAgainst) clean.standAgainst = strings(p.standAgainst, "We stand against", 12)
    if (p.elections)
      clean.elections = list(p.elections, "Elections", 4).map((e) => ({
        id: text(e.id, "Election id", { max: 24 }),
        label: text(e.label, "Election name", { max: 80 }),
        short: text(e.short, "Election short name", { max: 30 }),
        date: isoDateTime(e.date, "Election date"),
      }))
    if (p.patron !== undefined) clean.patron = optionalText(p.patron, "Patron", { max: 80 })
    if (p.zoneCoordinators) clean.zoneCoordinators = coordinators(p.zoneCoordinators, "Zone coordinator")
    if (p.lgaCoordinators) clean.lgaCoordinators = coordinators(p.lgaCoordinators, "LGA coordinator")

    const doc = await getDoc(ctx)
    if (doc) await ctx.db.patch(doc._id, { ...clean, updatedAt: Date.now() })
    else await ctx.db.insert("settings", { ...defaultSettings, ...clean, key: "site", updatedAt: Date.now() })
    await audit(ctx, me, "update", "settings", `Updated ${Object.keys(clean).join(", ") || "nothing"}`)
  },
})

/* ------------------------------ Seeding ----------------------------------- */

async function seed(ctx: MutationCtx) {
  if (await getDoc(ctx)) return false
  await ctx.db.insert("settings", { ...defaultSettings, key: "site", updatedAt: Date.now() })
  if (!(await ctx.db.query("leaders").first())) {
    for (const [i, l] of defaultLeaders.entries())
      await ctx.db.insert("leaders", { name: l.name, role: l.role, phone: l.phone, whatsapp: l.whatsapp, order: i, visible: true })
  }
  if (!(await ctx.db.query("posts").first())) {
    for (const p of defaultPosts)
      await ctx.db.insert("posts", { slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date, category: p.category, content: JSON.stringify(sectionsToRichDoc(p.body)), status: "published", updatedAt: Date.now() })
  }
  if (!(await ctx.db.query("events").first())) {
    for (const [i, e] of defaultEvents.entries()) await ctx.db.insert("events", { ...e, order: i })
  }
  return true
}

/** Copies the site's built-in content into the database so it becomes editable. */
export const importDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireStaff(ctx, "admin")
    const done = await seed(ctx)
    if (done) await audit(ctx, me, "import", "settings", "Imported the website's built-in content")
    return done
  },
})

/** CLI: npx convex run settings:seedInternal */
export const seedInternal = internalMutation({ args: {}, handler: (ctx) => seed(ctx) })
