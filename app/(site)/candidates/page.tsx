import type { Metadata } from "next"
import { absoluteUrl, pageMetadata, webPageJsonLd } from "@/lib/seo"
import { JsonLd } from "@/components/site/json-ld"
import { ArrowUpRightIcon } from "lucide-react"
import { buttonClass } from "@/components/ui/button-variants"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { PageHero } from "@/components/site/page-hero"
import { SectionHeading } from "@/components/site/section-heading"
import { CandidateBoard, Scorecard } from "@/components/sections/candidate-board"
import { criteria, offices, statusMeta, type CandidateStatus } from "@/lib/content"
import { waLink } from "@/lib/site"
import { getSiteContent } from "@/lib/cms"

export const metadata: Metadata = pageMetadata({
  title: "Candidate Scorecards",
  description:
    "How the Rainbow Movement interfaces with, assesses and adopts Governorship, Senate, House of Reps and State Assembly candidates in Enugu State, across every party.",
  path: "/candidates",
  keywords: ["Enugu 2027 candidates", "candidate scorecards Enugu", "Enugu aspirants 2027", "endorsed candidates Enugu"],
})

const pipeline = (Object.keys(statusMeta) as CandidateStatus[]).map((k) => ({ key: k, ...statusMeta[k] }))
const pipelineCopy: Record<CandidateStatus, string> = {
  profiled: "Background, record and platform gathered.",
  interfaced: "Met the movement and answered our questions.",
  assessed: "Scored openly against all six criteria.",
  adopted: "Endorsed and backed by the movement.",
}

export default async function CandidatesPage() {
  const { candidates, leaders } = await getSiteContent()
  const secretary = leaders.find((l) => /secretary/i.test(l.role) && l.whatsapp) ?? leaders.find((l) => l.whatsapp)
  const officeLabel = Object.fromEntries(offices.map((o) => [o.id, o.label]))
  const structured = webPageJsonLd({
    name: "Candidate Scorecards",
    description: String(metadata.description),
    path: "/candidates",
    type: "CollectionPage",
    extra: candidates.length
      ? [
          {
            "@type": "ItemList",
            "@id": absoluteUrl("/candidates#candidates"),
            name: "Enugu State 2027 candidates profiled by the Rainbow Movement",
            numberOfItems: candidates.length,
            itemListElement: candidates.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Person",
                name: c.name,
                description: [`${officeLabel[c.office]} candidate, ${c.constituency}`, `${statusMeta[c.status].label} by the Rainbow Movement`, c.summary]
                  .filter(Boolean)
                  .join(". "),
                affiliation: { "@type": "PoliticalParty", name: c.party },
              },
            })),
          },
        ]
      : [],
  })
  return (
    <>
      <JsonLd data={structured} />
      <PageHero
        photo="candidates"
        eyebrow="Candidate scorecards"
        title={
          <>
            Every aspirant. <span className="text-white/45">Seen for who they are.</span>
          </>
        }
        description="We interface with Governorship, Senate, House of Representatives and State Assembly candidates across every party, then publish what we find."
      >
        <dl className="grid max-w-2xl grid-cols-4 border-t border-white/12 pt-6">
          {offices.map((o, i) => (
            <div key={o.id} className={i > 0 ? "border-l border-white/12 pl-4 sm:pl-6" : ""}>
              <dd className="type-numeral text-[2rem] sm:text-5xl">{o.seats}</dd>
              <dt className="mt-1 text-xs font-medium text-white/50">{o.short}</dt>
            </div>
          ))}
        </dl>
      </PageHero>

      <section className="container-x section-y">
        <SectionHeading index="01" eyebrow="The board" title="Scorecards by office." className="mb-14 sm:mb-16" />
        <CandidateBoard candidates={candidates} />
      </section>

      <section className="border-t hairline">
        <div className="container-x section-y grid gap-16 lg:grid-cols-12 lg:gap-20">
          <div className="lg:col-span-7">
            <SectionHeading
              index="02"
              eyebrow="The scorecard"
              title="Six questions every candidate must answer."
              description="Each criterion is scored from 0 to 5 after a face-to-face interface. No party gets a free pass."
            />
            <Stagger className="mt-14 border-t hairline">
              {criteria.map((c, i) => (
                <StaggerItem key={c.key} className="grid gap-2 border-b hairline py-7 sm:grid-cols-[4rem_1fr_1.3fr] sm:items-baseline sm:gap-6">
                  <span className="text-sm font-semibold text-accent-foreground tabular-nums">0{i + 1}</span>
                  <h3 className="text-lg font-bold tracking-[-0.02em]">{c.label}</h3>
                  <p className="text-muted-foreground">{c.hint}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <Scorecard
                sample
                candidate={{
                  id: "sample",
                  name: "Candidate name",
                  office: "senate",
                  constituency: "Senatorial district",
                  party: "Party",
                  status: "assessed",
                  scores: { capacity: 4, record: 3, integrity: 5, grassroots: 4, independence: 5, plan: 3 },
                  summary: "This is how a published scorecard will look once a candidate has been assessed.",
                }}
              />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden bg-emerald-deep text-emerald-deep-foreground">
        <div className="container-x section-y">
          <SectionHeading index="03" eyebrow="The pipeline" title="From profiled to adopted." className="[&_span]:text-gold" />
          <Stagger className="mt-16 grid border-t border-white/12 sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
            {pipeline.map((p, i) => (
              <StaggerItem
                key={p.key}
                className={`flex flex-col gap-5 border-b border-white/12 py-10 sm:px-8 lg:border-b-0 ${i % 2 ? "sm:border-l" : "sm:pl-0"} ${i > 0 ? "lg:border-l lg:pl-8" : ""}`}
              >
                <div className="flex gap-1.5">
                  {pipeline.map((_, j) => (
                    <span key={j} className={j <= i ? "h-1 flex-1 rounded-full bg-gold" : "h-1 flex-1 rounded-full bg-white/12"} />
                  ))}
                </div>
                <h3 className="type-title">{p.label}</h3>
                <p className="text-white/65">{pipelineCopy[p.key]}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="container-x section-y">
        <Reveal className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="space-y-6 lg:col-span-8">
            <p className="type-kicker text-primary">For candidates</p>
            <h2 className="type-headline">Seeking office in 2027? Request an interface.</h2>
            <p className="type-lede max-w-2xl text-muted-foreground">
              If you are contesting in Enugu State and want to be interfaced by the movement, reach the Secretary
              directly.
            </p>
          </div>
          {secretary?.whatsapp && <div className="lg:col-span-4 lg:justify-self-end">
            <a
              href={waLink(secretary.whatsapp, "Hello, I am a 2027 candidate and would like to request an interface with the Rainbow Movement.")}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ className: "h-14 rounded-full px-8 text-base font-bold" })}
            >
              Request an interface
              <ArrowUpRightIcon data-icon="inline-end" />
            </a>
          </div>}
        </Reveal>
      </section>
    </>
  )
}
