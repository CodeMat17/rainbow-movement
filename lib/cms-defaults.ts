/**
 * The site's original hard-coded content. Used to seed the CMS the first time,
 * and as a fallback if the database can't be reached. Relative imports only:
 * Convex bundles this file too.
 */
import { candidates, events, partners, partyBadges, posts, problems, requirements, statement, steps } from "./content"
import { elections, leaders, site, zones } from "./site"
import type { PostFull, SiteContent, SiteSettings } from "./cms-types"

export const defaultSettings: SiteSettings = {
  tagline: site.tagline,
  description: site.description,
  aim: statement.aim,
  mission: statement.mission,
  vision: statement.vision,
  problems: problems.map((p) => ({ title: p.title, body: p.body })),
  steps: steps.map((s) => ({ title: s.title, body: s.body })),
  requirements: requirements.map((r) => ({ title: r.title, body: r.body })),
  partners: [...partners],
  partyBadges: [...partyBadges],
  standFor: [
    "Candidates chosen on capacity, character and a plan for Enugu",
    "Scrutiny of every aspirant, whatever their party",
    "Ndi Enugu deciding for themselves, with the facts in hand",
    "Mr. Peter Obi for President in 2027",
  ],
  standAgainst: [
    "Candidates imposed on Ndi Enugu from above",
    "Aspirants riding on a presidential candidate's popularity",
    "Impulse voting without knowing who is on the ballot",
    "A repeat of the mistakes of 2023",
  ],
  elections: elections.map((e) => ({ ...e })),
  zoneCoordinators: zones.map((z) => ({ area: z.name, name: "" })),
  lgaCoordinators: zones.flatMap((z) => z.lgas.map((l) => ({ area: l, name: "" }))),
}

export const defaultLeaders = leaders.map((l, i) => ({
  id: `default-${i}`,
  name: l.name,
  role: l.role,
  phone: l.phone,
  whatsapp: l.whatsapp,
}))

export const defaultPosts: PostFull[] = posts.map((p) => ({
  slug: p.slug,
  title: p.title,
  excerpt: p.excerpt,
  date: p.date,
  category: p.category,
  body: p.body,
}))

export const defaultContent: SiteContent = {
  settings: defaultSettings,
  leaders: defaultLeaders,
  candidates: candidates.map((c) => ({ ...c })),
  posts: defaultPosts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date, category: p.category })),
  events: events.map((e) => ({ ...e })),
  photos: {},
}
