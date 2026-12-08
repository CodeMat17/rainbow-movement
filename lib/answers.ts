/**
 * Answer-first content for answer engines (AEO) and generative engines (GEO).
 *
 * Every answer is built from the CMS content, so the visible FAQ, its FAQPage
 * JSON-LD and /llms.txt never drift from what the dashboard says. Answers open
 * with a direct, self-contained sentence so they can be quoted on their own.
 */
import { criteria, offices } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { absoluteUrl } from "@/lib/seo"
import { allLgas, site, zones } from "@/lib/site"
import type { SiteContent } from "@/lib/cms-types"

export type Faq = { question: string; answer: string }

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`

const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`)

/** "To help…" statements read as fragments on their own: "Its aim is to help…". */
export const goal = (label: string, text: string) =>
  sentence(/^to /i.test(text.trim()) ? `Its ${label} is t${text.trim().slice(1)}` : `Its ${label}: ${text.trim()}`)

/** Election dates are stored as ISO date-times; formatDate wants the calendar day. */
export const electionDate = (iso: string) => formatDate(iso.slice(0, 10))

export function buildFaqs({ settings, leaders }: Pick<SiteContent, "settings" | "leaders">): Faq[] {
  const faqs: Faq[] = [
    {
      question: `What is the ${site.name}?`,
      answer: `${sentence(settings.description)} ${goal("aim", settings.aim)}`,
    },
    {
      question: `What does the ${site.shortName} want to achieve in ${site.electionYear}?`,
      answer: `${goal("vision", settings.vision)} ${goal("mission", settings.mission)}`,
    },
  ]

  if (settings.elections.length) {
    faqs.push({
      question: `When are the ${site.electionYear} elections in Enugu State?`,
      answer: `${settings.elections
        .map((e) => `The ${e.label} elections are on ${electionDate(e.date)}`)
        .join(". ")}, according to INEC's timetable.`,
    })
  }

  faqs.push(
    {
      question: `How does the ${site.shortName} assess candidates?`,
      answer: `The movement works in ${settings.steps.length} stages. ${settings.steps
        .map((s) => `${s.title}: ${sentence(s.body)}`)
        .join(" ")} Each candidate is scored from 0 to 5 on ${criteria.length} criteria: ${criteria
        .map((c) => c.label)
        .join("; ")}. Scorecards are published at ${absoluteUrl("/candidates")}.`,
    },
    {
      question: "Which offices and candidates does the movement cover?",
      answer: `It covers ${list(
        offices.map((o) => `${o.label} (${o.seats} ${o.seatLabel})`)
      )} candidates in Enugu State, from every party${
        settings.partyBadges.length ? `, including ${list(settings.partyBadges)}` : ""
      }.`,
    },
    {
      question: `Is the ${site.shortName} a political party?`,
      answer: `No. It is a political movement, not a party. It interfaces with aspirants across parties and adopts those who earn it, whichever party they belong to.${
        settings.standFor.length ? ` It stands for: ${settings.standFor.map((s) => s.replace(/\.$/, "")).join("; ")}.` : ""
      }`,
    },
    {
      question: `Who can join the ${site.shortName}?`,
      answer: `Membership is open to Enugu State political enthusiasts who meet ${
        settings.requirements.length === 1 ? "one requirement" : `all ${settings.requirements.length} requirements`
}. ${settings.requirements.map((r) => `${r.title}: ${sentence(r.body)}`).join(" ")} Registration takes under two minutes at ${absoluteUrl("/join")}.`,
    },
    {
      question: "Which parts of Enugu State does the movement operate in?",
      answer: `All ${allLgas.length} local government areas across Enugu State's three senatorial districts: ${zones
        .map((z) => `${z.name} (${list(z.lgas)})`)
        .join("; ")}.`,
    }
  )

  if (leaders.length) {
    const contacts = leaders.filter((l) => l.phone || l.whatsapp)
    faqs.push({
      question: `Who leads the ${site.shortName} and how can I contact them?`,
      answer: `The movement is led by ${list(leaders.map((l) => `${l.name} (${l.role})`))}.${
        contacts.length
          ? ` You can reach ${list(contacts.map((l) => `the ${l.role} on ${l.phone ?? `+${l.whatsapp}`}`))}, including on WhatsApp.`
          : ""
      } The full leadership structure is at ${absoluteUrl("/structure")}.`,
    })
  }

  return faqs
}

export const faqJsonLd = (faqs: Faq[], path = "/") => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": absoluteUrl(`${path}#faq`),
  inLanguage: "en-NG",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer },
  })),
})
