import { v } from "convex/values"
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server"
import { internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"
import { audit, requireStaff } from "./lib/authz"
import {
  ALLOWED_FORMATS,
  MAX_BYTES,
  cloudinaryConfig,
  destroyResource,
  fetchResource,
  isSafePublicId,
  signParams,
} from "./lib/cloudinary"
import { fail, text } from "./lib/validators"
import { photos as photoSlotDefs } from "../lib/media"

/* ------------------------------ Library ----------------------------------- */

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const rows = await ctx.db.query("media").order("desc").take(500)
    return rows
  },
})

export const slots = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx)
    const rows = await ctx.db.query("photoSlots").collect()
    return Promise.all(
      Object.entries(photoSlotDefs).map(async ([key, def]) => {
        const slot = rows.find((r) => r.key === key)
        const media = slot ? await ctx.db.get(slot.mediaId) : null
        return { key, label: def.label, defaultAlt: def.alt, media }
      })
    )
  },
})

export const assignSlot = mutation({
  args: { key: v.string(), mediaId: v.optional(v.id("media")) },
  handler: async (ctx, { key, mediaId }) => {
    const me = await requireStaff(ctx)
    if (!Object.hasOwn(photoSlotDefs, key)) fail("Unknown photo slot.")
    if (mediaId && !(await ctx.db.get(mediaId))) fail("Image not found.")
    const existing = await ctx.db
      .query("photoSlots")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (!mediaId) {
      if (existing) await ctx.db.delete(existing._id)
    } else if (existing) await ctx.db.patch(existing._id, { mediaId })
    else await ctx.db.insert("photoSlots", { key, mediaId })
    await audit(ctx, me, "update", "photo", `${mediaId ? "Set" : "Cleared"} the “${key}” photo`, key)
  },
})

export const updateAlt = mutation({
  args: { id: v.id("media"), alt: v.string() },
  handler: async (ctx, { id, alt }) => {
    const me = await requireStaff(ctx)
    if (!(await ctx.db.get(id))) fail("Image not found.")
    await ctx.db.patch(id, { alt: text(alt, "Alt text", { max: 200 }) })
    await audit(ctx, me, "update", "media", "Updated image description", id)
  },
})

/* ------------------------------ Uploads ----------------------------------- */

/**
 * Issues a short-lived signature for a direct browser → Cloudinary upload.
 * The signature pins the folder and the allowed formats, so it can't be reused
 * to upload anything else or anywhere else. The API secret never leaves Convex.
 */
export const signUpload = action({
  args: {},
  handler: async (ctx) => {
    await ctx.runQuery(internal.staff.actor, { min: "editor" })
    const { cloudName, apiKey, apiSecret, folder } = cloudinaryConfig()
    const params = {
      timestamp: Math.floor(Date.now() / 1000),
      folder,
      allowed_formats: ALLOWED_FORMATS.join(","),
      tags: "rainbow-cms",
    }
    const signature = await signParams(params, apiSecret)
    return { ...params, signature, apiKey, cloudName, maxBytes: MAX_BYTES }
  },
})

/**
 * Records an upload only after asking Cloudinary (with the secret) what was really stored.
 * Anything outside our folder, not an image, or too large is rejected (and deleted if ours).
 */
export const finalizeUpload = action({
  args: { publicId: v.string(), alt: v.string() },
  handler: async (ctx, { publicId, alt }): Promise<Id<"media">> => {
    const me = await ctx.runQuery(internal.staff.actor, { min: "editor" })
    if (!isSafePublicId(publicId)) fail("Invalid image id.")
    const { folder } = cloudinaryConfig()
    const r = await fetchResource(publicId)
    if (!r) fail("Upload not found on Cloudinary.")
    const inFolder = r.public_id.startsWith(`${folder}/`) || r.asset_folder === folder
    if (!inFolder) fail("That image isn't in this site's media folder.")
    const okFormat = (ALLOWED_FORMATS as readonly string[]).includes(r.format.toLowerCase())
    if (r.resource_type !== "image" || r.type !== "upload" || !okFormat || r.bytes > MAX_BYTES) {
      await destroyResource(r.public_id)
      fail("Only JPG, PNG, WebP, AVIF or HEIC images up to 15 MB are allowed.")
    }
    return ctx.runMutation(internal.media.insert, {
      actorId: me._id,
      publicId: r.public_id,
      version: r.version,
      format: r.format,
      width: r.width,
      height: r.height,
      bytes: r.bytes,
      alt: alt.trim() ? alt : r.public_id.split("/").pop()!.replace(/[-_]+/g, " "),
    })
  },
})

export const insert = internalMutation({
  args: {
    actorId: v.id("staff"),
    publicId: v.string(),
    version: v.number(),
    format: v.string(),
    width: v.number(),
    height: v.number(),
    bytes: v.number(),
    alt: v.string(),
  },
  handler: async (ctx, { actorId, ...m }) => {
    const existing = await ctx.db
      .query("media")
      .withIndex("by_publicId", (q) => q.eq("publicId", m.publicId))
      .unique()
    if (existing) return existing._id
    const id = await ctx.db.insert("media", { ...m, alt: text(m.alt, "Alt text", { max: 200 }), uploadedBy: actorId })
    await audit(ctx, await ctx.db.get(actorId), "upload", "media", `Uploaded ${m.publicId}`, id)
    return id
  },
})

/* ------------------------------ Delete ------------------------------------ */

export const usage = internalQuery({
  args: { id: v.id("media") },
  handler: async (ctx, { id }) => {
    const m = await ctx.db.get(id)
    return m ? { publicId: m.publicId } : null
  },
})

export const remove = action({
  args: { id: v.id("media") },
  handler: async (ctx, { id }) => {
    const me = await ctx.runQuery(internal.staff.actor, { min: "editor" })
    const m = await ctx.runQuery(internal.media.usage, { id })
    if (!m) return
    await destroyResource(m.publicId)
    await ctx.runMutation(internal.media.detach, { id, actorId: me._id })
  },
})

/** Removes the record and every reference to it, so no page points at a deleted image. */
export const detach = internalMutation({
  args: { id: v.id("media"), actorId: v.id("staff") },
  handler: async (ctx, { id, actorId }) => {
    const m = await ctx.db.get(id)
    if (!m) return
    for (const s of await ctx.db.query("photoSlots").collect()) if (s.mediaId === id) await ctx.db.delete(s._id)
    for (const l of await ctx.db.query("leaders").collect()) if (l.photoId === id) await ctx.db.patch(l._id, { photoId: undefined })
    for (const c of await ctx.db.query("candidates").collect()) if (c.photoId === id) await ctx.db.patch(c._id, { photoId: undefined })
    for (const p of await ctx.db.query("posts").collect()) if (p.coverId === id) await ctx.db.patch(p._id, { coverId: undefined })
    await ctx.db.delete(id)
    await audit(ctx, await ctx.db.get(actorId), "delete", "media", `Deleted ${m.publicId}`, id)
  },
})
