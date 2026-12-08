import type { Role } from "@/convex/lib/validators"

export type { Role }

const rank: Record<Role, number> = { editor: 1, admin: 2, superadmin: 3 }

/** Mirrors convex/lib/authz.ts. UI only: the server enforces every permission itself. */
export const atLeast = (role: Role, min: Role) => rank[role] >= rank[min]

export const roleLabel: Record<Role, string> = { superadmin: "Super admin", admin: "Admin", editor: "Editor" }

export const roleInfo: Record<Role, string> = {
  editor: "Can edit all website content and photos.",
  admin: "Everything editors can do, plus import content and see the activity log.",
  superadmin: "Everything admins can do, plus add, change and remove team members. At most 3.",
}
