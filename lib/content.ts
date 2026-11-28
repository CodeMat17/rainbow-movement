export const statement = {
  aim: "To help Ndi Enugu navigate the different political parties in selecting their leaders. As Onye Enugu, you know deep down that not every APC candidate should be elected, and the same is true of PDP or NDC.",
  mission:
    "To avert the mistake of 2023, and to fish out candidates who think they have conquered Ndi Enugu because they are being imposed on us, or because they share a platform with Mr. Peter Obi.",
  vision: "To ensure that Ndi Enugu get the right leaders at every level in 2027, from whichever political party they come.",
}

export const problems = [
  {
    title: "Imposed candidates",
    body: "Elective positions are being imposed on Ndi Enugu, with candidates handed down rather than chosen. That should not be our fate.",
  },
  {
    title: "Riding on borrowed popularity",
    body: "Some aspirants without capacity hope to reach office on the popularity of a presidential candidate instead of on their own merit.",
  },
  {
    title: "The impulse vote of 2023",
    body: "In 2023, some people were elected because voters acted on impulse rather than on scrutiny. We cannot afford a repeat.",
  },
]

export const steps = [
  {
    step: "01",
    title: "Interface",
    body: "We meet Governorship, Senate, House of Reps and State Assembly candidates face to face, across parties.",
  },
  {
    step: "02",
    title: "Interrogate",
    body: "Each candidate is assessed on capacity, track record, integrity and a credible plan for Enugu.",
  },
  {
    step: "03",
    title: "Inform",
    body: "We publish what we find, so every Onye Enugu can see each candidate for who they truly are.",
  },
  {
    step: "04",
    title: "Adopt",
    body: "We adopt and mobilise behind the candidates who earn it, whichever party they belong to.",
  },
]

export const requirements = [
  {
    title: "Eligible voter",
    body: "You must be an eligible voter with your Permanent Voter's Card (PVC).",
  },
  {
    title: "From Enugu State",
    body: "You must be an indigene of Enugu State: Onye Enugu, at home or in the diaspora.",
  },
  {
    title: "Obi for President",
    body: "You must have adopted Mr. Peter Obi as your presidential candidate for 2027.",
  },
]

export const partners = [
  "Interest groups",
  "Civil society",
  "Community leaders",
  "Political leaders",
  "Town unions",
  "Youth & women groups",
  "Professionals",
  "Diaspora",
]

export const partyBadges = ["APC", "LP", "ADC", "NDC", "PDP"]

/* ---------------- Candidate assessment ---------------- */

export const criteria = [
  { key: "capacity", label: "Capacity & competence", hint: "Education, experience and the ability to do the job." },
  { key: "record", label: "Track record", hint: "What they have delivered in past roles, public or private." },
  { key: "integrity", label: "Integrity", hint: "Honesty, transparency and accountability." },
  { key: "grassroots", label: "Grassroots connection", hint: "Real ties to the people they want to represent." },
  { key: "independence", label: "Independence", hint: "Their own candidacy, not an imposition or a borrowed wave." },
  { key: "plan", label: "Plan for Enugu", hint: "A clear, costed and credible agenda for their office." },
] as const

export type CriterionKey = (typeof criteria)[number]["key"]

export type CandidateStatus = "profiled" | "interfaced" | "assessed" | "adopted"

export type Office = "governorship" | "senate" | "reps" | "assembly"

export const offices: { id: Office; label: string; short: string; seats: number; seatLabel: string }[] = [
  { id: "governorship", label: "Governorship", short: "Governor", seats: 1, seatLabel: "seat" },
  { id: "senate", label: "Senate", short: "Senate", seats: 3, seatLabel: "senatorial districts" },
  { id: "reps", label: "House of Reps", short: "Reps", seats: 8, seatLabel: "federal constituencies" },
  { id: "assembly", label: "State Assembly", short: "Assembly", seats: 24, seatLabel: "state constituencies" },
]

export const statusMeta: Record<CandidateStatus, { label: string; order: number }> = {
  profiled: { label: "Profiled", order: 0 },
  interfaced: { label: "Interfaced", order: 1 },
  assessed: { label: "Assessed", order: 2 },
  adopted: { label: "Adopted", order: 3 },
}

export type Candidate = {
  id: string
  name: string
  office: Office
  constituency: string
  party: string
  status: CandidateStatus
  /** 0–5 per criterion; only set once assessed */
  scores?: Partial<Record<CriterionKey, number>>
  summary?: string
}

/**
 * Add candidates here as the movement interfaces with them.
 * Leave scores undefined until the assessment is complete.
 */
export const candidates: Candidate[] = []

/* ---------------- News & events ---------------- */

export type Post = {
  slug: string
  title: string
  excerpt: string
  date: string
  category: "Announcement" | "Press" | "Town hall" | "Interface"
  body: { heading?: string; paragraphs: string[] }[]
}

export const posts: Post[] = [
  {
    slug: "unveiling-the-enugu-state-rainbow-movement",
    title: "Unveiling the Enugu State Rainbow Movement",
    excerpt:
      "A political group determined to lead the conversation for Ndi Enugu ahead of the 2027 general elections, across party lines.",
    date: "2026-11-28",
    category: "Announcement",
    body: [
      {
        heading: "Background",
        paragraphs: [
          "The Enugu State Rainbow Movement is a political group determined to lead the conversation for Ndi Enugu ahead of the 2027 general elections. The movement is strictly for Enugu State political enthusiasts and gladiators.",
          "It has become a necessity because elective positions are being imposed on Ndi Enugu, as is the case with the APC-led State Government. In other cases, people without capacity are trying to ride on the popularity of their presidential candidate to power, as with the NDC. Some people elected under the Labour Party in 2023 should not have been elected, but the people acted on impulse because of Mr. Peter Obi.",
          "This group will interface and interact with candidates to help Ndi Enugu see each of them for who they are.",
        ],
      },
      {
        heading: "Aim, mission and vision",
        paragraphs: [
          "Our aim is to help Ndi Enugu navigate the different political parties in selecting their leaders. Our mission is to avert the mistake of 2023 and to fish out candidates who think they have conquered Ndi Enugu because they are imposed on us or share a platform with Mr. Peter Obi. Our vision is to ensure that Ndi Enugu get the right leaders at every level in 2027, from different political parties.",
        ],
      },
      {
        heading: "Open to every party",
        paragraphs: [
          "We will work with every interest group, individual, civil society group, community leader and political leader. It does not matter whether you are a member of the APC, LP, ADC, NDC or PDP: as long as you have adopted Mr. Peter Obi as your presidential candidate, you are welcome to join.",
          "We will be interfacing with our Governorship, Senate, House of Representatives and State Assembly candidates to know those to adopt as our candidates.",
        ],
      },
    ],
  },
]

export type EventItem = {
  title: string
  description: string
  date?: string
  location?: string
  status: "upcoming" | "tba" | "past"
}

export const events: EventItem[] = [
  {
    title: "Governorship Candidates Interface",
    description: "A public session with governorship aspirants across parties on their plans for Enugu State.",
    status: "tba",
  },
  {
    title: "Senatorial Interface Series",
    description: "One session in each senatorial district: Enugu East, Enugu North and Enugu West.",
    status: "tba",
  },
  {
    title: "House of Reps & Assembly Town Halls",
    description: "Constituency-level town halls bringing aspirants face to face with their people.",
    status: "tba",
  },
]
