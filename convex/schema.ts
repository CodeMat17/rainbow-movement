import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"
import {
  candidateStatus,
  eventStatus,
  listItem,
  office,
  postCategory,
  postSection,
  role,
  scores,
  election,
  coordinator,
} from "./lib/validators"

/**
 * Better Auth keeps its own tables (user, session, account, twoFactor, jwks,
 * rateLimit) inside the `betterAuth` component. Everything here is app data.
 */
export default defineSchema({
  /** Who may use the CMS. A Better Auth user without an active row here has no access. */
  staff: defineTable({
    email: v.string(),
    name: v.string(),
    role,
    /** "pending" only while a super admin's add/reset is creating the login. */
    status: v.union(v.literal("pending"), v.literal("active"), v.literal("disabled")),
    userId: v.optional(v.string()),
    /** Set while the member is still on the temporary password a super admin gave them. */
    tempPasswordExpiresAt: v.optional(v.number()),
    addedBy: v.optional(v.id("staff")),
    lastSeenAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_userId", ["userId"]),

  /** Per-account brute-force lockout (independent of IP, so it can't be dodged by rotating addresses). */
  loginAttempts: defineTable({
    email: v.string(),
    failures: v.number(),
    windowStart: v.number(),
    lockedUntil: v.optional(v.number()),
  }).index("by_email", ["email"]),

  /** Singleton document holding the site-wide copy. */
  settings: defineTable({
    key: v.literal("site"),
    tagline: v.string(),
    description: v.string(),
    aim: v.string(),
    mission: v.string(),
    vision: v.string(),
    problems: v.array(listItem),
    steps: v.array(listItem),
    requirements: v.array(listItem),
    partners: v.array(v.string()),
    partyBadges: v.array(v.string()),
    standFor: v.array(v.string()),
    standAgainst: v.array(v.string()),
    elections: v.array(election),
    patron: v.optional(v.string()),
    zoneCoordinators: v.array(coordinator),
    lgaCoordinators: v.array(coordinator),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  leaders: defineTable({
    name: v.string(),
    role: v.string(),
    phone: v.optional(v.string()),
    whatsapp: v.optional(v.string()),
    photoId: v.optional(v.id("media")),
    order: v.number(),
    visible: v.boolean(),
  }).index("by_order", ["order"]),

  candidates: defineTable({
    name: v.string(),
    office,
    constituency: v.string(),
    party: v.string(),
    status: candidateStatus,
    scores: v.optional(scores),
    summary: v.optional(v.string()),
    photoId: v.optional(v.id("media")),
    published: v.boolean(),
    updatedAt: v.number(),
  }).index("by_office", ["office"]),

  posts: defineTable({
    slug: v.string(),
    title: v.string(),
    excerpt: v.string(),
    category: postCategory,
    date: v.string(),
    /** Legacy plain-text body. New and re-saved posts use `content` instead. */
    body: v.optional(v.array(postSection)),
    /** Sanitised rich text: Tiptap JSON, stringified. See convex/lib/richtext.ts. */
    content: v.optional(v.string()),
    coverId: v.optional(v.id("media")),
    status: v.union(v.literal("draft"), v.literal("published")),
    updatedAt: v.number(),
    updatedBy: v.optional(v.id("staff")),
  })
    .index("by_slug", ["slug"])
    .index("by_status_date", ["status", "date"]),

  events: defineTable({
    title: v.string(),
    description: v.string(),
    date: v.optional(v.string()),
    location: v.optional(v.string()),
    status: eventStatus,
    order: v.number(),
  }).index("by_order", ["order"]),

  /** Images that live on Cloudinary. Only server-verified uploads are recorded. */
  media: defineTable({
    publicId: v.string(),
    version: v.optional(v.number()),
    format: v.string(),
    width: v.number(),
    height: v.number(),
    bytes: v.number(),
    alt: v.string(),
    uploadedBy: v.optional(v.id("staff")),
  }).index("by_publicId", ["publicId"]),

  /** Which image fills each named photo slot on the public site. */
  photoSlots: defineTable({
    key: v.string(),
    mediaId: v.id("media"),
  }).index("by_key", ["key"]),

  /** People who registered through the public /join form. One row per phone number. */
  members: defineTable({
    fullName: v.string(),
    /** International format, digits only, e.g. 2348030000000. */
    phone: v.string(),
    email: v.optional(v.string()),
    party: v.string(),
    occupation: v.optional(v.string()),
    lga: v.string(),
    ward: v.string(),
    pollingUnit: v.optional(v.string()),
    help: v.array(v.string()),
    note: v.optional(v.string()),
    /** Set when the same phone number registers again and the details are refreshed. */
    updatedAt: v.optional(v.number()),
    /** Name, ward, email and occupation joined together, for the dashboard's search box. */
    searchText: v.optional(v.string()),
  })
    .index("by_phone", ["phone"])
    .index("by_lga", ["lga"])
    .searchIndex("search", { searchField: "searchText", filterFields: ["lga"] }),

  audit: defineTable({
    actorId: v.optional(v.id("staff")),
    actorEmail: v.string(),
    action: v.string(),
    entity: v.string(),
    entityId: v.optional(v.string()),
    summary: v.string(),
  }),
})
