import { paginationOptsValidator } from "convex/server"
import { v } from "convex/values"
import { internalMutation, mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { email as cleanEmail, fail, optionalText, text } from "./lib/validators"
import { allLgas, helpOptions, parties } from "../lib/site"

/** Site-wide flood guard: more than this many registrations in a minute is treated as abuse. */
const MAX_PER_MINUTE = 30

/** Accepts 0803…, 234803… or +234803…; returns 234XXXXXXXXXX. */
function nigerianPhone(value: string) {
  const s = value.replace(/[\s()-]/g, "")
  const m = /^(?:\+?234|0)([789][01]\d{8})$/.exec(s)
  if (!m) fail("Enter a valid Nigerian phone number.")
  return `234${m[1]}`
}

function oneOf<T extends string>(value: string, allowed: readonly T[], message: string): T {
  if (!(allowed as readonly string[]).includes(value)) fail(message)
  return value as T
}

/**
 * Public: called by the /join form (through a server action). No sign-in needed.
 * Registering again with the same phone number refreshes that member's details instead of duplicating them.
 */
export const register = mutation({
  args: {
    fullName: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    party: v.string(),
    occupation: v.optional(v.string()),
    lga: v.string(),
    ward: v.string(),
    pollingUnit: v.optional(v.string()),
    help: v.array(v.string()),
    note: v.optional(v.string()),
    consent: v.boolean(),
  },
  handler: async (ctx, a) => {
    if (!a.consent) fail("Please confirm before submitting.")
    const email = optionalText(a.email, "Email", { max: 254 })
    const row = {
      fullName: text(a.fullName, "Full name", { min: 3, max: 80 }),
      phone: nigerianPhone(a.phone),
      email: email ? cleanEmail(email) : undefined,
      party: oneOf(a.party, parties, "Select your party."),
      occupation: optionalText(a.occupation, "Occupation", { max: 80 }),
      lga: oneOf(a.lga, allLgas, "Select your LGA."),
      ward: text(a.ward, "Ward", { min: 2, max: 80 }),
      pollingUnit: optionalText(a.pollingUnit, "Polling unit", { max: 120 }),
      help: [...new Set(a.help)].map((h) => oneOf(h, helpOptions, "Choose from the listed ways to help.")),
      note: optionalText(a.note, "Note", { max: 1000, multiline: true }),
    }
    const searchText = searchTextFor(row)

    const recent = await ctx.db
      .query("members")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", Date.now() - 60_000))
      .take(MAX_PER_MINUTE + 1)
    if (recent.length > MAX_PER_MINUTE) fail("We're receiving a lot of registrations right now. Please try again in a minute.")

    const existing = await ctx.db
      .query("members")
      .withIndex("by_phone", (q) => q.eq("phone", row.phone))
      .unique()
    if (existing) {
      await ctx.db.patch(existing._id, { ...row, searchText, updatedAt: Date.now() })
      await audit(ctx, null, "update", "member", `${row.fullName} updated their registration`, existing._id)
      return null
    }
    const id = await ctx.db.insert("members", { ...row, searchText })
    await audit(ctx, null, "create", "member", `${row.fullName} joined (${row.lga})`, id)
    return null
  },
})

function searchTextFor(m: { fullName: string; ward: string; email?: string; occupation?: string }) {
  return [m.fullName, m.ward, m.email, m.occupation].filter(Boolean).join(" ")
}

/** Typed digits → stored-phone prefix: 0803… / 234803… / +234803… / 803… all become 234803… */
function phonePrefix(digits: string) {
  if (digits.startsWith("234")) return digits
  if (digits.startsWith("0")) return `234${digits.slice(1)}`
  return `234${digits}`
}

/**
 * One page of registrations. Any signed-in team member can view.
 * - No search: newest first (optionally within one LGA).
 * - Digits (3+): phone numbers starting with them.
 * - Text: name, ward, email or occupation, best matches first.
 */
export const list = query({
  args: { paginationOpts: paginationOptsValidator, q: v.optional(v.string()), lga: v.optional(v.string()) },
  handler: async (ctx, { paginationOpts, q, lga }) => {
    await requireStaff(ctx)
    const opts = { ...paginationOpts, numItems: Math.min(Math.max(paginationOpts.numItems, 1), 100) }
    const term = (q ?? "").trim().slice(0, 100)
    const digits = term.replace(/[\s()+-]/g, "")

    if (/^\d{3,}$/.test(digits)) {
      const p = phonePrefix(digits)
      let query = ctx.db.query("members").withIndex("by_phone", (r) => r.gte("phone", p).lt("phone", `${p}~`))
      if (lga) query = query.filter((f) => f.eq(f.field("lga"), lga))
      return query.paginate(opts)
    }
    if (term) {
      return ctx.db
        .query("members")
        .withSearchIndex("search", (s) => (lga ? s.search("searchText", term).eq("lga", lga) : s.search("searchText", term)))
        .paginate(opts)
    }
    if (lga) return ctx.db.query("members").withIndex("by_lga", (r) => r.eq("lga", lga)).order("desc").paginate(opts)
    return ctx.db.query("members").order("desc").paginate(opts)
  },
})

/** Totals for the page header. */
export const count = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    return (await ctx.db.query("members").collect()).length
  },
})

/** Every registration (or one LGA's), for the CSV export. */
export const exportAll = query({
  args: { lga: v.optional(v.string()) },
  handler: async (ctx, { lga }) => {
    await requireStaff(ctx)
    const rows = lga
      ? await ctx.db.query("members").withIndex("by_lga", (r) => r.eq("lga", lga)).order("desc").collect()
      : await ctx.db.query("members").order("desc").collect()
    return rows.map((m) => ({ ...m, searchText: undefined }))
  },
})

/** One-off: fills in searchText for registrations saved before search existed. Run with `npx convex run members:backfillSearch`. */
export const backfillSearch = internalMutation({
  args: {},
  handler: async (ctx) => {
    let n = 0
    for (const m of await ctx.db.query("members").collect()) {
      const searchText = searchTextFor(m)
      if (m.searchText !== searchText) {
        await ctx.db.patch(m._id, { searchText })
        n++
      }
    }
    return n
  },
})

export const remove = mutation({
  args: { id: v.id("members") },
  handler: async (ctx, { id }) => {
    const me = await requireStaff(ctx, "superadmin")
    const doc = await ctx.db.get(id)
    if (!doc) return
    await ctx.db.delete(id)
    await audit(ctx, me, "delete", "member", `Removed member ${doc.fullName}`, id)
  },
})
