import { ConvexError, v } from "convex/values"
import { hashPassword } from "better-auth/crypto"
import { action, internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server"
import { components, internal } from "./_generated/api"
import type { Doc, Id } from "./_generated/dataModel"
import type { ActionCtx, MutationCtx } from "./_generated/server"
import { authComponent, createAuth } from "./auth"
import { audit, requireStaff } from "./lib/authz"
import { temporaryPassword } from "./lib/crypto"
import { email as cleanEmail, fail, MAX_SUPER_ADMINS, role, text, type Role } from "./lib/validators"

/** How long a temporary password works before it must have been changed. */
const TEMP_PASSWORD_TTL = 72 * 60 * 60 * 1000

/** Only super admins manage the team (add, change roles, disable, remove, reset passwords). */
const TEAM_MANAGER: Role = "superadmin"

const publicStaff = (s: Doc<"staff">) => ({
  _id: s._id,
  _creationTime: s._creationTime,
  email: s.email,
  name: s.name,
  role: s.role,
  status: s.status,
  mustChangePassword: s.tempPasswordExpiresAt !== undefined,
  tempPasswordExpiresAt: s.tempPasswordExpiresAt,
  lastSeenAt: s.lastSeenAt,
})

/* ------------------------------ Current user ------------------------------ */

/** The signed-in staff member, or null. Never throws, so the UI can branch on it. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx)
    if (!user) return null
    const staff = await ctx.db
      .query("staff")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique()
    if (!staff || staff.status !== "active") return { access: false as const, email: user.email }
    return {
      access: true as const,
      ...publicStaff(staff),
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
    }
  },
})

export const touch = mutation({
  args: {},
  handler: async (ctx) => {
    const staff = await requireStaff(ctx, "editor", { allowTempPassword: true })
    if (!staff.lastSeenAt || Date.now() - staff.lastSeenAt > 5 * 60 * 1000) {
      await ctx.db.patch(staff._id, { lastSeenAt: Date.now() })
    }
  },
})

/* ------------------------------ Team management --------------------------- */

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx, TEAM_MANAGER)
    const rows = await ctx.db.query("staff").collect()
    return rows.map(publicStaff).sort((a, b) => a.name.localeCompare(b.name))
  },
})

/** Used by actions to authorise the caller (identity is forwarded to runQuery). */
export const actor = internalQuery({
  args: { min: role },
  handler: async (ctx, { min }) => requireStaff(ctx, min),
})

type Credentials = { email: string; password: string; expiresAt: number }

/**
 * Adds a team member: creates their login with a temporary password that is shown
 * once to the super admin. The member must replace it at first sign-in, and it stops
 * working after 72 hours if they don't.
 */
export const add = action({
  args: { email: v.string(), name: v.string(), role },
  handler: async (ctx, args): Promise<Credentials> => {
    const me = await ctx.runQuery(internal.staff.actor, { min: TEAM_MANAGER })
    const staffId = await ctx.runMutation(internal.staff.reserve, { actorId: me._id, email: args.email, name: args.name, role: args.role })
    return await provision(ctx, staffId, { release: true })
  },
})

/** For a forgotten password or lost authenticator: wipes the login and issues a new temporary password. */
export const resetPassword = action({
  args: { staffId: v.id("staff") },
  handler: async (ctx, { staffId }): Promise<Credentials> => {
    const me = await ctx.runQuery(internal.staff.actor, { min: TEAM_MANAGER })
    if (me._id === staffId) throw new ConvexError("Use “My account” to change your own password.")
    await ctx.runMutation(internal.staff.prepareReset, { actorId: me._id, staffId })
    return await provision(ctx, staffId, { release: false })
  },
})

/**
 * Creates the Better Auth login for a staff row in "pending" state and activates it.
 * Better Auth's sign-up endpoint is disabled; this is the only place accounts are made.
 */
async function provision(ctx: ActionCtx, staffId: Id<"staff">, opts: { release: boolean }): Promise<Credentials> {
  const s = await ctx.runQuery(internal.staff.pendingRow, { staffId })
  const password = temporaryPassword()
  let userId: string | null = null
  try {
    const auth = await createAuth(ctx).$context
    // A login left over from an earlier attempt that failed half-way.
    const stale = await auth.internalAdapter.findUserByEmail(s.email)
    if (stale) await ctx.runMutation(internal.staff.purgeOrphanUser, { userId: stale.user.id })
    const user = await auth.internalAdapter.createUser({ email: s.email, name: s.name, emailVerified: true }, { method: "admin" })
    if (!user) throw new Error("createUser returned nothing")
    userId = user.id
    await auth.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: await hashPassword(password),
    })
    const expiresAt = Date.now() + TEMP_PASSWORD_TTL
    await ctx.runMutation(internal.staff.activate, { staffId, userId: user.id, expiresAt })
    return { email: s.email, password, expiresAt }
  } catch (e) {
    if (userId) await ctx.runMutation(internal.staff.purgeOrphanUser, { userId }).catch(() => {})
    if (opts.release) await ctx.runMutation(internal.staff.release, { staffId }).catch(() => {})
    if (e instanceof ConvexError) throw e
    console.error("provision failed", e)
    throw new ConvexError("We couldn't create the login. Please try again.")
  }
}

export const reserve = internalMutation({
  args: { actorId: v.optional(v.id("staff")), email: v.string(), name: v.string(), role },
  handler: async (ctx, args) => {
    const email = cleanEmail(args.email)
    const name = text(args.name, "Name", { max: 80 })
    const existing = await ctx.db
      .query("staff")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    if (existing && existing.status !== "pending") fail("Someone with that email is already on the team.")
    if (args.role === "superadmin" && (await superAdminSeats(ctx, existing?._id)) >= MAX_SUPER_ADMINS)
      fail(`There can be at most ${MAX_SUPER_ADMINS} super admins.`)
    const doc = { email, name, role: args.role, status: "pending" as const, addedBy: args.actorId }
    const id = existing ? existing._id : await ctx.db.insert("staff", doc)
    if (existing) await ctx.db.patch(id, doc)
    const actor = args.actorId ? await ctx.db.get(args.actorId) : null
    await audit(ctx, actor, "create", "staff", `Added ${email} as ${args.role}`, id)
    return id
  },
})

export const pendingRow = internalQuery({
  args: { staffId: v.id("staff") },
  handler: async (ctx, { staffId }) => {
    const s = await ctx.db.get(staffId)
    if (!s || s.status !== "pending") fail("Team member not found.")
    return { email: s.email, name: s.name }
  },
})

export const activate = internalMutation({
  args: { staffId: v.id("staff"), userId: v.string(), expiresAt: v.number() },
  handler: async (ctx, { staffId, userId, expiresAt }) => {
    const s = await ctx.db.get(staffId)
    if (!s || s.status !== "pending") fail("Team member not found.")
    await ctx.db.patch(staffId, { status: "active", userId, tempPasswordExpiresAt: expiresAt })
  },
})

export const release = internalMutation({
  args: { staffId: v.id("staff") },
  handler: async (ctx, { staffId }) => {
    const s = await ctx.db.get(staffId)
    if (s && s.status === "pending") await ctx.db.delete(staffId)
  },
})

export const prepareReset = internalMutation({
  args: { actorId: v.id("staff"), staffId: v.id("staff") },
  handler: async (ctx, args) => {
    const s = await ctx.db.get(args.staffId)
    if (!s) fail("Team member not found.")
    if (s.status === "disabled") fail("Re-enable this member before resetting their password.")
    if (s.userId) await deleteAuthUser(ctx, s.userId)
    await ctx.db.patch(s._id, { status: "pending", userId: undefined, tempPasswordExpiresAt: undefined })
    await audit(ctx, await ctx.db.get(args.actorId), "reset", "staff", `Reset password and 2FA for ${s.email}`, s._id)
  },
})

export const purgeOrphanUser = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const linked = await ctx.db
      .query("staff")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique()
    if (linked) throw new ConvexError("Someone with that email is already on the team.")
    await deleteAuthUser(ctx, userId)
  },
})

/** Super admin seats in use, counting members still being set up (optionally ignoring one row). */
async function superAdminSeats(ctx: MutationCtx, except?: Id<"staff">) {
  const all = await ctx.db.query("staff").collect()
  return all.filter((s) => s.role === "superadmin" && s._id !== except).length
}

/** Fails if taking `target` out of active super admin duty would leave none. */
async function keepOneSuperAdmin(ctx: MutationCtx, target: Doc<"staff">) {
  if (target.role !== "superadmin" || target.status !== "active") return
  const all = await ctx.db.query("staff").collect()
  const active = all.filter((s) => s.role === "superadmin" && s.status === "active").length
  if (active <= 1) fail("There must always be at least one active super admin.")
}

async function revokeAllSessions(ctx: MutationCtx, userId: string) {
  await ctx.runMutation(components.betterAuth.adapter.deleteMany, {
    input: { model: "session", where: [{ field: "userId", value: userId }] },
    paginationOpts: { cursor: null, numItems: 1000 },
  })
}

/** Deletes the Better Auth user and everything attached to it (sessions, password, 2FA). */
async function deleteAuthUser(ctx: MutationCtx, userId: string) {
  await revokeAllSessions(ctx, userId)
  for (const model of ["account", "twoFactor"] as const) {
    await ctx.runMutation(components.betterAuth.adapter.deleteMany, {
      input: { model, where: [{ field: "userId", value: userId }] },
      paginationOpts: { cursor: null, numItems: 100 },
    })
  }
  await ctx.runMutation(components.betterAuth.adapter.deleteOne, {
    input: { model: "user", where: [{ field: "_id", value: userId }] },
  })
}

export const updateRole = mutation({
  args: { staffId: v.id("staff"), role },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx, TEAM_MANAGER)
    const target = await ctx.db.get(args.staffId)
    if (!target) fail("Team member not found.")
    if (target._id === me._id) fail("You can't change your own role.")
    if (target.role === args.role) return
    if (args.role === "superadmin" && (await superAdminSeats(ctx)) >= MAX_SUPER_ADMINS)
      fail(`There can be at most ${MAX_SUPER_ADMINS} super admins.`)
    await keepOneSuperAdmin(ctx, target)
    await ctx.db.patch(target._id, { role: args.role })
    await audit(ctx, me, "update", "staff", `Changed ${target.email} to ${args.role}`, target._id)
  },
})

export const setDisabled = mutation({
  args: { staffId: v.id("staff"), disabled: v.boolean() },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx, TEAM_MANAGER)
    const target = await ctx.db.get(args.staffId)
    if (!target || target.status === "pending") fail("Team member not found.")
    if (target._id === me._id) fail("You can't disable your own account.")
    if (args.disabled) await keepOneSuperAdmin(ctx, target)
    await ctx.db.patch(target._id, { status: args.disabled ? "disabled" : "active" })
    if (args.disabled && target.userId) await revokeAllSessions(ctx, target.userId)
    await audit(ctx, me, args.disabled ? "disable" : "enable", "staff", `${args.disabled ? "Disabled" : "Re-enabled"} ${target.email}`, target._id)
  },
})

export const remove = mutation({
  args: { staffId: v.id("staff") },
  handler: async (ctx, { staffId }) => {
    const me = await requireStaff(ctx, TEAM_MANAGER)
    const target = await ctx.db.get(staffId)
    if (!target) fail("Team member not found.")
    if (target._id === me._id) fail("You can't remove yourself.")
    await keepOneSuperAdmin(ctx, target)
    if (target.userId) await deleteAuthUser(ctx, target.userId)
    await ctx.db.delete(target._id)
    await audit(ctx, me, "delete", "staff", `Removed ${target.email}`, target._id)
  },
})

/* ------------------------------ Auth hooks -------------------------------- */

/** A login may only be created for a staff row that provision() has reserved. */
export const isPendingEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const s = await ctx.db
      .query("staff")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    return !!s && s.status === "pending"
  },
})

/**
 * Gate for every new session: the login must belong to an active staff member, and an
 * unchanged temporary password stops working once it expires.
 */
export const authorizeSession = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const s = await ctx.db
      .query("staff")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique()
    if (!s || s.status !== "active") return false
    return s.tempPasswordExpiresAt === undefined || s.tempPasswordExpiresAt > Date.now()
  },
})

/** Called after a successful password change: the temporary password is gone. */
export const passwordChanged = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const s = await ctx.db
      .query("staff")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique()
    if (!s || s.tempPasswordExpiresAt === undefined) return
    await ctx.db.patch(s._id, { tempPasswordExpiresAt: undefined })
    await audit(ctx, s, "update", "staff", `${s.email} replaced their temporary password`, s._id)
  },
})

/* ------------------------------ Bootstrap --------------------------------- */

/** Promotes someone already on the team. Returns false if they aren't on it yet. */
export const promoteToSuperAdmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = cleanEmail(args.email)
    const s = await ctx.db
      .query("staff")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique()
    if (!s || s.status === "pending") return false
    if (s.role === "superadmin") return true
    if ((await superAdminSeats(ctx)) >= MAX_SUPER_ADMINS) fail(`There can be at most ${MAX_SUPER_ADMINS} super admins.`)
    await ctx.db.patch(s._id, { role: "superadmin" })
    await audit(ctx, null, "update", "staff", `Made ${email} a super admin (from the command line)`, s._id)
    return true
  },
})

/**
 * Adds a super admin (at most 3). Internal, so only someone with deploy access can run it:
 *   npx convex run staff:addSuperAdmin '{"email":"you@example.com","name":"Your Name"}'
 * Promotes an existing team member in place, otherwise prints a temporary password.
 */
export const addSuperAdmin = internalAction({
  args: { email: v.string(), name: v.string() },
  handler: async (ctx, args): Promise<{ promoted: true } | Credentials> => {
    if (await ctx.runMutation(internal.staff.promoteToSuperAdmin, { email: args.email })) return { promoted: true }
    const staffId = await ctx.runMutation(internal.staff.reserve, { email: args.email, name: args.name, role: "superadmin" })
    return await provision(ctx, staffId, { release: true })
  },
})

export type StaffId = Id<"staff">
