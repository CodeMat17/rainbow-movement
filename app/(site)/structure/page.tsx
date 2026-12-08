import type { Metadata } from "next"
import { pageMetadata, webPageJsonLd } from "@/lib/seo"
import { JsonLd } from "@/components/site/json-ld"
import { ArrowUpRightIcon } from "lucide-react"
import { buttonClass } from "@/components/ui/button-variants"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { PageHero } from "@/components/site/page-hero"
import { SectionHeading } from "@/components/site/section-heading"
import { LeaderCard } from "@/components/sections/home-sections"
import { waLink, zones } from "@/lib/site"
import { getSiteContent } from "@/lib/cms"

export const metadata: Metadata = pageMetadata({
  title: "Leadership & Structure",
  description:
    "State, zonal and local government leadership of the Enugu State Rainbow Movement across Enugu East, Enugu North, Enugu West and all 17 LGAs.",
  path: "/structure",
  keywords: ["Rainbow Movement leadership", "Rainbow Movement coordinators", "Enugu 17 LGAs", "Enugu senatorial zones"],
})

export default async function StructurePage() {
  const { leaders, settings } = await getSiteContent()
  const coordinator = leaders.find((l) => /coordinator/i.test(l.role) && l.whatsapp) ?? leaders.find((l) => l.whatsapp)
  const zoneLead = (name: string) => settings.zoneCoordinators.find((c) => c.area === name)?.name
  const lgaLead = (lga: string) => settings.lgaCoordinators.find((c) => c.area === lga)?.name
  return (
    <>
      <JsonLd data={webPageJsonLd({ name: "Leadership & Structure", description: String(metadata.description), path: "/structure" })} />
      <PageHero
        photo="structure"
        eyebrow="Leadership & structure"
        title={
          <>
            Organised across <em className="text-gold-gradient pr-[0.06em]">all 17 LGAs.</em>
          </>
        }
        description="A State Coordinator and Secretary, supported by our Patron and by Zonal and Local Government Coordinators across Enugu East, Enugu North and Enugu West."
      />

      <section className="container-x section-y">
        <SectionHeading index="01" eyebrow="State executive" title="Leading the movement." />
        <Stagger className="mt-16 grid gap-12 sm:mt-20 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
          {leaders.map((l) => (
            <StaggerItem key={l.id}>
              <LeaderCard leader={l} />
            </StaggerItem>
          ))}
          <StaggerItem>
            <article className="flex h-full flex-col">
              <div className="grid aspect-[4/5] place-items-center rounded-2xl border border-dashed border-foreground/20 bg-card">
                <div className="space-y-2 text-center">
                  <p className="type-kicker text-accent-foreground">Patron</p>
                  <p className="text-muted-foreground">{settings.patron ? "Our Patron" : "To be unveiled"}</p>
                </div>
              </div>
              <div className="pt-6">
                <h3 className={settings.patron ? "type-title" : "type-title text-muted-foreground"}>{settings.patron ?? "Our Patron"}</h3>
              </div>
            </article>
          </StaggerItem>
        </Stagger>
      </section>

      <section className="border-t hairline">
        <div className="container-x section-y">
          <SectionHeading
            index="02"
            eyebrow="Zones & LGAs"
            title="Three senatorial zones. Seventeen LGAs."
            description="Zonal and LGA coordinators are being appointed. Want to lead in your area? Let the State Coordinator know."
          />
          <div className="mt-16 space-y-20 sm:mt-24 sm:space-y-28">
            {zones.map((z, zi) => (
              <div key={z.id} id={z.id} className="grid scroll-mt-32 gap-10 lg:grid-cols-12 lg:gap-16">
                <Reveal className="space-y-4 lg:col-span-4">
                  <span className="text-sm font-semibold text-accent-foreground tabular-nums">0{zi + 1}</span>
                  <h3 className="text-[clamp(1.9rem,1.4rem+1.6vw,2.75rem)] leading-none tracking-[-0.03em]">{z.name}</h3>
                  <p className="text-muted-foreground">
                    {z.lgas.length} local governments · {zoneLead(z.name) ? `Zonal Coordinator: ${zoneLead(z.name)}` : "Zonal Coordinator to be announced"}
                  </p>
                </Reveal>
                <Stagger className="border-t hairline lg:col-span-8">
                  {z.lgas.map((lga, i) => (
                    <StaggerItem
                      key={lga}
                      className="group flex items-center justify-between gap-4 border-b hairline py-5 transition-colors"
                    >
                      <span className="flex items-baseline gap-5">
                        <span className="w-6 text-xs font-medium text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                        <span className="font-display text-lg tracking-[-0.015em] sm:text-2xl">{lga}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">Coordinator · {lgaLead(lga) || "TBA"}</span>
                    </StaggerItem>
                  ))}
                </Stagger>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-emerald-deep text-emerald-deep-foreground">
        <div className="container-x section-y">
          <Reveal className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="space-y-6 lg:col-span-8">
              <p className="type-kicker text-gold">Volunteer</p>
              <h2 className="type-headline">Lead the rainbow in your LGA.</h2>
              <p className="type-lede max-w-2xl text-white/70">
                Express interest in serving as a Zonal, LGA or Ward Coordinator. The State Coordinator will reach out.
              </p>
            </div>
            {coordinator?.whatsapp && <div className="lg:col-span-4 lg:justify-self-end">
              <a
                href={waLink(coordinator.whatsapp, "Hello, I would like to serve as a coordinator for the Rainbow Movement in my LGA.")}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ className: "btn-gold h-14 w-full rounded-full px-8 text-base font-bold sm:w-auto" })}
              >
                Volunteer to coordinate
                <ArrowUpRightIcon data-icon="inline-end" />
              </a>
            </div>}
          </Reveal>
        </div>
      </section>
    </>
  )
}
