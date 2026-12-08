import { ConvexError } from "convex/values"
import type { Doc } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import { authComponent } from "../auth"
import type { Role } from "./validators"

const rank: Record<Role, number> = { editor: 1, admin: 2, superadmin: 3 }

export const atLeast = (role: Role, min: Role) => rank[role] >= rank[min]

/**
 * The single gate for every CMS read and write.
 * 1. The Convex JWT must map to a live Better Auth session (checked against the session table,
 *    so signing out or revoking a session cuts access immediately).
 * 2. That user must have an active staff record with at least the required role.
 */
export async function requireStaff(
  ctx: QueryCtx | MutationCtx,
  min: Role = "editor",
  opts: { allowTempPassword?: boolean } = {}
): Promise<Doc<"staff">> {
  const user = await authComponent.safeGetAuthUser(ctx)
  if (!user) throw new ConvexError("You need to sign in.")
  const staff = await ctx.db
    .query("staff")
    .withIndex("by_userId", (q) => q.eq("userId", user._id))
    .unique()
  if (!staff || staff.status !== "active") throw new ConvexError("Your account doesn't have access to the dashboard.")
  // Someone still on a temporary password can do nothing until they replace it.
  if (staff.tempPasswordExpiresAt !== undefined && !opts.allowTempPassword)
    throw new ConvexError("Change your temporary password first (My account).")
  if (!atLeast(staff.role, min)) throw new ConvexError("You don't have permission to do that.")
  return staff
}

export async function audit(
  ctx: MutationCtx,
  actor: Doc<"staff"> | null,
  action: string,
  entity: string,
  summary: string,
  entityId?: string
) {
  await ctx.db.insert("audit", {
    actorId: actor?._id,
    actorEmail: actor?.email ?? "system",
    action,
    entity,
    entityId,
    summary: summary.slice(0, 300),
  })
}
