import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { audit, requireStaff } from "./lib/authz"
import { fail, phone, text, whatsapp } from "./lib/validators"
import { toImg } from "./public"

const fields = {
  name: v.string(),
  role: v.string(),
  phone: v.optional(v.string()),
  whatsapp: v.optional(v.string()),
  photoId: v.optional(v.id("media")),
  visible: v.boolean(),
}

function clean(a: { name: string; role: string; phone?: string; whatsapp?: string; visible: boolean }) {
  return {
    name: text(a.name, "Name", { max: 80 }),
    role: text(a.role, "Role", { max: 60 }),
    phone: phone(a.phone),
    whatsapp: whatsapp(a.whatsapp),
    visible: a.visible,
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const rows = await ctx.db.query("leaders").withIndex("by_order").collect()
    return Promise.all(rows.map(async (l) => ({ ...l, photo: l.photoId ? toImg(await ctx.db.get(l.photoId)) : undefined })))
  },
})

export const create = mutation({
  args: fields,
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx)
    if (args.photoId && !(await ctx.db.get(args.photoId))) fail("Photo not found.")
    const last = await ctx.db.query("leaders").withIndex("by_order").order("desc").first()
    const id = await ctx.db.insert("leaders", { ...clean(args), photoId: args.photoId, order: (last?.order ?? -1) + 1 })
    await audit(ctx, me, "create", "leader", `Added ${args.name}`, id)
    return id
  },
})

export const update = mutation({
  args: { id: v.id("leaders"), ...fields },
  handler: async (ctx, { id, ...args }) => {
    const me = await requireStaff(ctx)
    const doc = await ctx.db.get(id)
    if (!doc) fail("Leader not found.")
    if (args.photoId && !(await ctx.db.get(args.photoId))) fail("Photo not found.")
    await ctx.db.patch(id, { ...clean(args), photoId: args.photoId })
    await audit(ctx, me, "update", "leader", `Updated ${args.name}`, id)
  },
})

export const remove = mutation({
  args: { id: v.id("leaders") },
  handler: async (ctx, { id }) => {
    const me = await requireStaff(ctx)
    const doc = await ctx.db.get(id)
    if (!doc) return
    await ctx.db.delete(id)
    await audit(ctx, me, "delete", "leader", `Removed ${doc.name}`, id)
  },
})

export const reorder = mutation({
  args: { ids: v.array(v.id("leaders")) },
  handler: async (ctx, { ids }) => {
    const me = await requireStaff(ctx)
    if (ids.length > 100) fail("Too many items.")
    for (const [i, id] of ids.entries()) if (await ctx.db.get(id)) await ctx.db.patch(id, { order: i })
    await audit(ctx, me, "reorder", "leader", "Reordered leaders")
  },
})
