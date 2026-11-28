import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { CheckIcon, XIcon } from "lucide-react"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { PageHero } from "@/components/site/page-hero"
import { Photo } from "@/components/site/photo"
import { Eyebrow, SectionHeading } from "@/components/site/section-heading"
import { FinalCta, HowItWorks, OpenToAll, Pillars } from "@/components/sections/home-sections"

export const metadata: Metadata = pageMetadata({
  title: "About the Movement",
  description:
    "Background, aim, mission and vision of the Enugu State Rainbow Movement: helping Ndi Enugu choose competent, credible leaders across party lines in the 2027 elections.",
  path: "/about",
  keywords: ["about Rainbow Movement", "Rainbow Movement mission", "Rainbow Movement vision", "imposed candidates Enugu"],
})

const stand = {
  for: [
    "Candidates chosen on capacity, character and a plan for Enugu",
    "Scrutiny of every aspirant, whatever their party",
    "Ndi Enugu deciding for themselves, with the facts in hand",
    "Mr. Peter Obi for President in 2027",
  ],
  against: [
    "Candidates imposed on Ndi Enugu from above",
    "Aspirants riding on a presidential candidate's popularity",
    "Impulse voting without knowing who is on the ballot",
    "A repeat of the mistakes of 2023",
  ],
}

export default function AboutPage() {
  return (
    <>
      <PageHero
        photo="about"
        eyebrow="About the movement"
        title={
          <>
            A conversation Ndi Enugu <em className="text-gold-gradient pr-[0.06em]">must lead.</em>
          </>
        }
        description="A political group determined to lead the conversation for Ndi Enugu ahead of the 2027 general elections."
      />

      <section className="container-x section-y">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-20">
          <div className="lg:col-span-4">
            <div className="space-y-10 lg:sticky lg:top-32">
              <SectionHeading index="01" eyebrow="Background" title="Why the movement became a necessity." />
            </div>
          </div>
          <Reveal className="space-y-8 lg:col-span-7 lg:col-start-6">
            <p className="text-[clamp(1.35rem,1.1rem+1vw,1.85rem)] leading-[1.45] font-semibold tracking-[-0.02em]">
              Elective positions are being imposed on Ndi Enugu, as is the case with the APC-led State Government. That
              should not be our fate.
            </p>
            <p className="type-lede text-muted-foreground">
              In other cases, people without capacity are trying to ride on the popularity of their presidential
              candidate to power, as with the NDC. Some people elected under the Labour Party in 2023 should not have
              been elected; the people acted on impulse because of Mr. Peter Obi.
            </p>
            <p className="type-lede text-muted-foreground">
              This movement will interface and interact with the candidates, to help Ndi Enugu see each of them for
              who they are.
            </p>
            <Photo id="townHall" sizes="(min-width:1024px) 55vw, 100vw" className="mt-6 aspect-[16/10] rounded-2xl" />
          </Reveal>
        </div>
      </section>

      <Pillars index="02" />

      <section className="container-x section-y">
        <SectionHeading index="03" eyebrow="Where we stand" title="Clear lines. No grey areas." />
        <Stagger className="mt-16 grid gap-16 sm:mt-20 md:grid-cols-2 md:gap-20">
          {(
            [
              ["We stand for", stand.for, true],
              ["We stand against", stand.against, false],
            ] as const
          ).map(([title, items, good]) => (
            <StaggerItem key={title}>
              <Eyebrow className={good ? "text-primary" : "text-red-700 dark:text-red-400"}>{title}</Eyebrow>
              <ul className="mt-8 border-t hairline">
                {items.map((it) => (
                  <li key={it} className="flex gap-5 border-b hairline py-6">
                    {good ? (
                      <CheckIcon className="mt-1 size-5 shrink-0 text-primary" />
                    ) : (
                      <XIcon className="mt-1 size-5 shrink-0 text-destructive" />
                    )}
                    <span className="text-lg leading-snug font-semibold tracking-[-0.015em]">{it}</span>
                  </li>
                ))}
              </ul>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <div className="border-t hairline">
        <HowItWorks />
      </div>
      <OpenToAll />
      <FinalCta />
    </>
  )
}
