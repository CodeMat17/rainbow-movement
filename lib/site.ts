export const site = {
  name: "Enugu State Rainbow Movement",
  shortName: "Rainbow Movement",
  tagline: "Leading the conversation for Ndi Enugu ahead of 2027.",
  description:
    "The Enugu State Rainbow Movement helps Ndi Enugu look past party labels and impositions to choose competent, credible leaders at every level in the 2027 general elections.",
  url: "https://esrm.com.ng",
  electionYear: 2027,
  locale: "en_NG",
} as const

/** Search terms people use to find the movement; shared by every page. */
export const keywords = [
  "Enugu State Rainbow Movement",
  "Rainbow Movement Enugu",
  "Rainbow Movement",
  "Ndi Enugu",
  "Onye Enugu",
  "Enugu State",
  "Enugu politics",
  "Enugu 2027",
  "2027 general elections",
  "Nigeria 2027 elections",
  "Enugu governorship election 2027",
  "Enugu governorship candidates",
  "Enugu Senate candidates",
  "Enugu House of Representatives candidates",
  "Enugu State House of Assembly candidates",
  "candidate scorecard",
  "candidate assessment",
  "Peter Obi 2027",
  "Obi for President",
  "Enugu East",
  "Enugu North",
  "Enugu West",
  "Enugu LGAs",
  "APC",
  "PDP",
  "Labour Party",
  "ADC",
  "NDC",
  "APGA",
  "Enugu political movement",
  "voter education Enugu",
  "PVC Enugu",
]

/**
 * 2027 general election milestones (INEC revised timetable).
 * Times are when polls open, West Africa Time. Update here if INEC changes them.
 */
export const elections = [
  { id: "federal", label: "Presidential & National Assembly", short: "Presidential", date: "2027-01-16T08:30:00+01:00" },
  { id: "state", label: "Governorship & State Assembly", short: "Governorship", date: "2027-02-06T08:30:00+01:00" },
] as const

export type Leader = {
  name: string
  role: string
  phone?: string
  whatsapp?: string
  initials: string
}

export const leaders: Leader[] = [
  {
    name: "Pharm. Kelechukwu Okanya",
    role: "State Coordinator",
    phone: "08130087192",
    whatsapp: "2348130087192",
    initials: "KO",
  },
  {
    name: "Mr. Maduabuchi Eneh-Okorie",
    role: "Secretary",
    phone: "+234 803 662 1530",
    whatsapp: "2348036621530",
    initials: "ME",
  },
]

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/candidates", label: "Candidates" },
  { href: "/structure", label: "Leadership" },
  { href: "/news", label: "News & Events" },
] as const

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export type Zone = {
  id: "east" | "north" | "west"
  name: string
  lgas: string[]
}

/** Enugu State's three senatorial districts and their 17 LGAs. */
export const zones: Zone[] = [
  {
    id: "east",
    name: "Enugu East",
    lgas: ["Enugu East", "Enugu North", "Enugu South", "Isi-Uzo", "Nkanu East", "Nkanu West"],
  },
  {
    id: "north",
    name: "Enugu North",
    lgas: ["Igbo-Eze North", "Igbo-Eze South", "Igbo-Etiti", "Nsukka", "Udenu", "Uzo-Uwani"],
  },
  {
    id: "west",
    name: "Enugu West",
    lgas: ["Aninri", "Awgu", "Ezeagu", "Oji River", "Udi"],
  },
]

export const allLgas = zones.flatMap((z) => z.lgas).sort()

export const parties = ["APC", "PDP", "LP", "ADC", "NDC", "APGA", "Other party", "Not a party member"] as const

/** Ways a new member can volunteer on the /join form. */
export const helpOptions = ["Mobilisation", "Media & publicity", "Legal", "Logistics", "Research", "Polling-unit agent"] as const

export function waLink(number: string, text?: string) {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`
}

export function telLink(phone: string) {
  return `tel:${phone.replace(/\s+/g, "")}`
}
