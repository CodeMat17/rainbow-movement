import type { Metadata } from "next"
import { absoluteUrl, organizationId, pageMetadata, webPageJsonLd } from "@/lib/seo"
import { JsonLd } from "@/components/site/json-ld"
import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { PageHero } from "@/components/site/page-hero"
import { Photo } from "@/components/site/photo"
import { SectionHeading } from "@/components/site/section-heading"
import { getSiteContent } from "@/lib/cms"
import { formatDate } from "@/lib/format"

export const metadata: Metadata = pageMetadata({
  title: "News & Events",
  description:
    "Announcements, candidate interfaces and town halls from the Enugu State Rainbow Movement across Enugu East, Enugu North and Enugu West.",
  path: "/news",
  keywords: ["Enugu political news", "Rainbow Movement news", "Enugu town hall", "candidate interface Enugu"],
})

export default async function NewsPage() {
  const { posts, events } = await getSiteContent()
  const [featured, ...rest] = posts

  const structured = webPageJsonLd({
    name: "News & Events",
    description: String(metadata.description),
    path: "/news",
    type: "CollectionPage",
    extra: [
      ...(posts.length
        ? [
            {
              "@type": "ItemList",
              "@id": absoluteUrl("/news#posts"),
              itemListElement: posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/news/${p.slug}`), name: p.title })),
            },
          ]
        : []),
      // Only dated events qualify as schema.org Events.
      ...events
        .filter((e) => e.date)
        .map((e) => ({
          "@type": "Event",
          name: e.title,
          description: e.description,
          startDate: e.date,
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: { "@type": "Place", name: e.location ?? "Enugu State", address: { "@type": "PostalAddress", addressRegion: "Enugu", addressCountry: "NG" } },
          organizer: { "@id": organizationId },
          isAccessibleForFree: true,
        })),
    ],
  })

  return (
    <>
      <JsonLd data={structured} />
      <PageHero
        photo="news"
        eyebrow="News & events"
        title={
          <>
            The conversation, <span className="text-white/45">as it happens.</span>
          </>
        }
        description="Announcements, candidate interfaces and town halls across Enugu State."
      />

      <section className="container-x section-y">
        <SectionHeading index="01" eyebrow="Latest" title="From the movement." className="mb-14 sm:mb-20" />
        {!featured && (
          <Reveal>
            <div className="rounded-2xl border border-dashed hairline px-6 py-16 text-center sm:py-24">
              <p className="type-title">No published news yet.</p>
              <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                Announcements from the movement will appear here. Check back soon.
              </p>
            </div>
          </Reveal>
        )}

        {featured && (
          <Reveal>
            <Link href={`/news/${featured.slug}`} className="group grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-16">
              <div className="overflow-hidden rounded-2xl lg:col-span-7">
                <Photo
                  id="field2"
                  image={featured.cover}
                  sizes="(min-width:1024px) 55vw, 100vw"
                  className="aspect-[16/10] transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.03]"
                />
              </div>
              <div className="space-y-6 lg:col-span-5">
                <p className="type-kicker flex items-center gap-3 text-muted-foreground">
                  <span className="text-accent-foreground">{featured.category}</span>
                  <span className="h-px w-6 bg-current opacity-40" />
                  {formatDate(featured.date)}
                </p>
                <h2 className="text-[clamp(1.8rem,1.3rem+1.8vw,3rem)] leading-[1.08] tracking-[-0.03em]">
                  {featured.title}
                </h2>
                <p className="type-lede text-muted-foreground">{featured.excerpt}</p>
                <span className="inline-flex items-center gap-2 font-semibold">
                  <span className="border-b border-foreground/25 pb-0.5 group-hover:border-foreground">Read the announcement</span>
                  <ArrowUpRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          </Reveal>
        )}

        {rest.length > 0 && (
          <Stagger className="mt-20 grid gap-10 border-t hairline pt-14 md:grid-cols-3">
            {rest.map((p) => (
              <StaggerItem key={p.slug}>
                <Link href={`/news/${p.slug}`} className="group block space-y-3">
                  <div className="mb-5 overflow-hidden rounded-2xl">
                    <Photo
                      id="field2"
                      image={p.cover}
                      showLabel={false}
                      sizes="(min-width:768px) 33vw, 100vw"
                      className="aspect-[16/10] transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="type-kicker text-muted-foreground">
                    {p.category} · {formatDate(p.date)}
                  </p>
                  <h3 className="type-title group-hover:underline">{p.title}</h3>
                  <p className="text-muted-foreground">{p.excerpt}</p>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      <section className="border-t hairline">
        <div className="container-x section-y">
          <SectionHeading
            index="02"
            eyebrow="Events"
            title="Interfaces and town halls."
            description="Dates and venues will be announced here and on our WhatsApp channels."
          />
          <Stagger className="mt-16 border-t hairline sm:mt-20">
            {events.map((e, i) => (
              <StaggerItem key={`${i}-${e.title}`} className="grid gap-4 border-b hairline py-10 md:grid-cols-12 md:items-baseline md:gap-10">
                <div className="md:col-span-3">
                  <p className="type-kicker text-accent-foreground">{e.date ? formatDate(e.date) : "Date TBA"}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{e.location ?? "Enugu State"}</p>
                </div>
                <h3 className="type-title md:col-span-4">{e.title}</h3>
                <p className="text-muted-foreground md:col-span-5">{e.description}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
    </>
  )
}
