/**
 * Markdown briefings for LLMs and generative search (GEO), served at /llms.txt
 * and /llms-full.txt (https://llmstxt.org). Built from the CMS so they stay current.
 */
import "server-only"
import { richPlainText } from "@/convex/lib/richtext"
import { buildFaqs, electionDate, goal } from "@/lib/answers"
import { getPost } from "@/lib/cms"
import type { SiteContent } from "@/lib/cms-types"
import { criteria, offices, statusMeta } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { absoluteUrl } from "@/lib/seo"
import { allLgas, nav, site, zones } from "@/lib/site"

const pageNotes: Record<string, string> = {
  "/": "Overview, election countdown, how the movement works, membership requirements and FAQ",
  "/about": "Background, aim, mission, vision and what the movement stands for and against",
  "/candidates": "Candidate scorecards by office, the six assessment criteria and the adoption pipeline",
  "/structure": "State, zonal and LGA leadership and coordinators",
  "/news": "Announcements, press releases, town halls and candidate interfaces",
}

function header(content: SiteContent) {
  const { settings } = content
  return [
    `# ${site.name}`,
    "",
    `> ${settings.description}`,
    "",
    `The ${site.name} (${site.shortName}) is a political movement in Enugu State, Nigeria, focused on the ${site.electionYear} general elections. ${goal("aim", settings.aim)}`,
    "",
    "## Key facts",
    "",
    `- Website: ${site.url}`,
    `- Coverage: Enugu State, Nigeria: ${zones.length} senatorial districts (${zones.map((z) => z.name).join(", ")}) and ${allLgas.length} LGAs`,
    `- Offices assessed: ${offices.map((o) => `${o.label} (${o.seats})`).join(", ")}`,
    `- Assessment criteria: ${criteria.map((c) => c.label).join(", ")}`,
    ...settings.elections.map((e) => `- ${e.label} election: ${electionDate(e.date)}`),
    ...content.leaders.map((l) => `- ${l.role}: ${l.name}`),
  ]
}

export function llmsTxt(content: SiteContent) {
  const lines = [
    ...header(content),
    "",
    "## Pages",
    "",
    ...nav.map((n) => `- [${n.label}](${absoluteUrl(n.href)}): ${pageNotes[n.href] ?? ""}`),
    `- [Join the Movement](${absoluteUrl("/join")}): Membership requirements and registration form`,
    "",
  ]
  if (content.posts.length) {
    lines.push("## News", "")
    for (const p of content.posts.slice(0, 20)) {
      lines.push(`- [${p.title}](${absoluteUrl(`/news/${p.slug}`)}): ${formatDate(p.date)}. ${p.excerpt}`)
    }
    lines.push("")
  }
  lines.push(
    "## Optional",
    "",
    `- [Full text for LLMs](${absoluteUrl("/llms-full.txt")}): FAQ, mission, candidates and the full text of every news post`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    ""
  )
  return lines.join("\n")
}

export async function llmsFullTxt(content: SiteContent) {
  const { settings, candidates, events } = content
  const lines = [
    ...header(content),
    "",
    "## Frequently asked questions",
    "",
    ...buildFaqs(content).flatMap((f) => [`### ${f.question}`, "", f.answer, ""]),
    "## Aim, mission and vision",
    "",
    `- Aim: ${settings.aim}`,
    `- Mission: ${settings.mission}`,
    `- Vision: ${settings.vision}`,
    "",
    "## The problems the movement addresses",
    "",
    ...settings.problems.map((p) => `- ${p.title}: ${p.body}`),
    "",
    "## What the movement stands for",
    "",
    ...settings.standFor.map((s) => `- ${s}`),
    "",
    "## What the movement stands against",
    "",
    ...settings.standAgainst.map((s) => `- ${s}`),
    "",
    "## How candidates are assessed",
    "",
    ...settings.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.body}`),
    "",
    ...criteria.map((c) => `- ${c.label}: ${c.hint} (scored 0 to 5)`),
    "",
    "## Membership requirements",
    "",
    ...settings.requirements.map((r) => `- ${r.title}: ${r.body}`),
    "",
    `Register at ${absoluteUrl("/join")}.`,
    "",
  ]

  if (candidates.length) {
    lines.push("## Candidates", "")
    for (const c of candidates) {
      const office = offices.find((o) => o.id === c.office)?.label ?? c.office
      const scores = c.scores
        ? criteria
            .filter((k) => c.scores?.[k.key] !== undefined)
            .map((k) => `${k.label} ${c.scores?.[k.key]}/5`)
            .join(", ")
        : ""
      lines.push(
        `- ${c.name} (${c.party}), ${office}, ${c.constituency}. Status: ${statusMeta[c.status].label}.${scores ? ` Scores: ${scores}.` : ""}${c.summary ? ` ${c.summary}` : ""}`
      )
    }
    lines.push("")
  }

  if (events.length) {
    lines.push("## Events", "")
    for (const e of events) {
      lines.push(`- ${e.title} (${e.date ? formatDate(e.date) : "date to be announced"}, ${e.location ?? "Enugu State"}): ${e.description}`)
    }
    lines.push("")
  }

  if (content.leaders.length) {
    lines.push("## Contact", "")
    for (const l of content.leaders) {
      lines.push(`- ${l.name}, ${l.role}${l.phone ? `: ${l.phone}` : ""}${l.whatsapp ? ` (WhatsApp https://wa.me/${l.whatsapp})` : ""}`)
    }
    lines.push("")
  }

  const posts = await Promise.all(content.posts.slice(0, 30).map((p) => getPost(p.slug)))
  const full = posts.filter((p) => p !== null)
  if (full.length) {
    lines.push("## News posts", "")
    for (const p of full) {
      const body = p.content
        ? richPlainText(p.content)
        : (p.body ?? []).flatMap((s) => [...(s.heading ? [s.heading] : []), ...s.paragraphs]).join("\n\n")
      lines.push(
        `### ${p.title}`,
        "",
        `${p.category} · ${formatDate(p.date)} · ${absoluteUrl(`/news/${p.slug}`)}`,
        "",
        p.excerpt,
        "",
        ...(body ? [body, ""] : [])
      )
    }
  }

  return lines.join("\n")
}

export const textResponse = (body: string) =>
  new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  })
