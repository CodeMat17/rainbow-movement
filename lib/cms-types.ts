/**
 * Shapes shared by the Convex backend, the public site and the dashboard.
 * Keep this file free of imports so Convex can bundle it.
 */

export type Img = { publicId: string; alt: string; width: number; height: number; version?: number }

export type ListItem = { title: string; body: string }
export type Coordinator = { area: string; name: string; phone?: string }
export type Election = { id: string; label: string; short: string; date: string }

export type SiteSettings = {
  tagline: string
  description: string
  aim: string
  mission: string
  vision: string
  problems: ListItem[]
  steps: ListItem[]
  requirements: ListItem[]
  partners: string[]
  partyBadges: string[]
  standFor: string[]
  standAgainst: string[]
  elections: Election[]
  patron?: string
  zoneCoordinators: Coordinator[]
  lgaCoordinators: Coordinator[]
}

export type PublicLeader = {
  id: string
  name: string
  role: string
  phone?: string
  whatsapp?: string
  photo?: Img
}

export type Office = "governorship" | "senate" | "reps" | "assembly"
export type CandidateStatus = "profiled" | "interfaced" | "assessed" | "adopted"
export type CriterionKey = "capacity" | "record" | "integrity" | "grassroots" | "independence" | "plan"

export type PublicCandidate = {
  id: string
  name: string
  office: Office
  constituency: string
  party: string
  status: CandidateStatus
  scores?: Partial<Record<CriterionKey, number>>
  summary?: string
  photo?: Img
}

export type PostCategory = "Announcement" | "Press" | "Town hall" | "Interface"
export type PostSection = { heading?: string; paragraphs: string[] }

export type PostSummary = {
  slug: string
  title: string
  excerpt: string
  date: string
  category: PostCategory
  cover?: Img
}
/** Sanitised Tiptap/ProseMirror JSON (see convex/lib/richtext.ts for the allow-list). */
export type RichMark = { type: "bold" | "italic" | "underline" | "strike" } | { type: "link"; attrs: { href: string } }
export type RichNode = {
  type: string
  attrs?: { level?: 2 | 3; start?: number }
  content?: RichNode[]
  text?: string
  marks?: RichMark[]
}
export type RichDoc = { type: "doc"; content: RichNode[] }

/** New posts use `content`; `body` is the legacy plain-text format, still rendered for old posts. */
export type PostFull = PostSummary & { body?: PostSection[]; content?: RichDoc }

export type PublicEvent = {
  title: string
  description: string
  date?: string
  location?: string
  status: "upcoming" | "tba" | "past"
}

export type SiteContent = {
  settings: SiteSettings
  leaders: PublicLeader[]
  candidates: PublicCandidate[]
  posts: PostSummary[]
  events: PublicEvent[]
  photos: Partial<Record<string, Img>>
}
