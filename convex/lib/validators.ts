import { ConvexError, v } from "convex/values"

export const role = v.union(v.literal("superadmin"), v.literal("admin"), v.literal("editor"))
export type Role = "superadmin" | "admin" | "editor"

/** Super admins own the team: only they can add, change or remove members. */
export const MAX_SUPER_ADMINS = 3

export const office = v.union(v.literal("governorship"), v.literal("senate"), v.literal("reps"), v.literal("assembly"))
export const candidateStatus = v.union(
  v.literal("profiled"),
  v.literal("interfaced"),
  v.literal("assessed"),
  v.literal("adopted")
)
export const postCategory = v.union(
  v.literal("Announcement"),
  v.literal("Press"),
  v.literal("Town hall"),
  v.literal("Interface")
)
export const eventStatus = v.union(v.literal("upcoming"), v.literal("tba"), v.literal("past"))

export const listItem = v.object({ title: v.string(), body: v.string() })
export const postSection = v.object({ heading: v.optional(v.string()), paragraphs: v.array(v.string()) })
export const election = v.object({ id: v.string(), label: v.string(), short: v.string(), date: v.string() })
export const coordinator = v.object({ area: v.string(), name: v.string(), phone: v.optional(v.string()) })

const score = v.optional(v.number())
export const scores = v.object({
  capacity: score,
  record: score,
  integrity: score,
  grassroots: score,
  independence: score,
  plan: score,
})

/* ------------------------------------------------------------------ */
/* Input hygiene. Convex validators check types; these check content.  */
/* ------------------------------------------------------------------ */

// C0/C1 control characters except tab and newline, plus bidi overrides used in spoofing.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F‪-‮⁦-⁩]/g

export function fail(message: string): never {
  throw new ConvexError(message)
}

/** Trim, strip control characters, enforce length. */
export function text(value: string, field: string, { min = 1, max = 200, multiline = false } = {}) {
  let s = value.replace(CONTROL, "")
  s = multiline ? s.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : s.replace(/\s+/g, " ").trim()
  if (s.length < min) fail(min === 1 ? `${field} is required.` : `${field} must be at least ${min} characters.`)
  if (s.length > max) fail(`${field} must be at most ${max} characters.`)
  return s
}

export function optionalText(value: string | undefined, field: string, opts: { max?: number; multiline?: boolean } = {}) {
  if (value == null) return undefined
  const s = text(value, field, { ...opts, min: 0 })
  return s.length ? s : undefined
}

export function list<T>(items: T[], field: string, max: number) {
  if (items.length > max) fail(`${field} can have at most ${max} entries.`)
  return items
}

export function phone(value: string | undefined, field = "Phone") {
  const s = optionalText(value, field, { max: 24 })
  if (s && !/^\+?[\d\s()-]{7,22}$/.test(s)) fail(`${field} must be a valid phone number.`)
  return s
}

/** WhatsApp numbers are stored in international format, digits only (e.g. 2348012345678). */
export function whatsapp(value: string | undefined) {
  if (value == null) return undefined
  const s = value.replace(/[\s()+-]/g, "")
  if (!s) return undefined
  if (!/^\d{8,15}$/.test(s)) fail("WhatsApp number must be 8–15 digits in international format, e.g. 2348012345678.")
  return s
}

export function isoDate(value: string | undefined, field = "Date") {
  if (value == null || value === "") return undefined
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) fail(`${field} must be a valid date.`)
  return value
}

export function isoDateTime(value: string, field = "Date") {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/.test(value) || Number.isNaN(Date.parse(value)))
    fail(`${field} must be a valid date and time.`)
  return value
}

export function slug(value: string) {
  const s = value.trim().toLowerCase()
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) || s.length > 96)
    fail("Slug may only contain lowercase letters, numbers and single hyphens (max 96 characters).")
  return s
}

export function email(value: string) {
  const s = value.trim().toLowerCase()
  if (s.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail("Enter a valid email address.")
  return s
}

export function clampScore(n: number | undefined) {
  if (n == null) return undefined
  if (!Number.isInteger(n) || n < 0 || n > 5) fail("Scores must be whole numbers from 0 to 5.")
  return n
}
