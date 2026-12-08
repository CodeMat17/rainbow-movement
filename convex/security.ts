import { v } from "convex/values"
import { internalMutation, internalQuery } from "./_generated/server"

const WINDOW = 15 * 60 * 1000
const THRESHOLD = 5
const BASE_LOCK = 15 * 60 * 1000
const MAX_LOCK = 24 * 60 * 60 * 1000

/** Milliseconds until this email may try to sign in again (0 = not locked). */
export const lockedFor = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const row = await ctx.db
      .query("loginAttempts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    return row?.lockedUntil && row.lockedUntil > Date.now() ? row.lockedUntil - Date.now() : 0
  },
})

/** Five failures inside 15 minutes locks the account; each further lock doubles (max 24h). */
export const recordFailure = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const now = Date.now()
    const row = await ctx.db
      .query("loginAttempts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    if (!row) {
      await ctx.db.insert("loginAttempts", { email, failures: 1, windowStart: now })
      return
    }
    const stale = now - row.windowStart > WINDOW && !(row.lockedUntil && row.lockedUntil > now - WINDOW)
    const failures = stale ? 1 : row.failures + 1
    const lockedUntil =
      failures >= THRESHOLD && failures % THRESHOLD === 0
        ? now + Math.min(BASE_LOCK * 2 ** (failures / THRESHOLD - 1), MAX_LOCK)
        : row.lockedUntil
    await ctx.db.patch(row._id, { failures, windowStart: stale ? now : row.windowStart, lockedUntil })
  },
})

export const clearFailures = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const row = await ctx.db
      .query("loginAttempts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    if (row) await ctx.db.delete(row._id)
  },
})
