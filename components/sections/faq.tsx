import { PlusIcon } from "lucide-react"
import { Reveal } from "@/components/motion/reveal"
import { SectionHeading } from "@/components/site/section-heading"
import { buildFaqs, faqJsonLd } from "@/lib/answers"
import { getSiteContent } from "@/lib/cms"
import { jsonLd } from "@/lib/seo"

/**
 * Visible FAQ plus matching FAQPage JSON-LD. Native <details> keeps every answer
 * in the server HTML, so crawlers and answer engines read it without running JS.
 */
export async function FaqSection({ index = "08", path = "/" }: { index?: string; path?: string }) {
  const faqs = buildFaqs(await getSiteContent())
  return (
    <section aria-labelledby="faq-heading" className="border-t hairline">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqJsonLd(faqs, path))} />
      <div className="container-x section-y grid gap-16 lg:grid-cols-12 lg:gap-20">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              index={index}
              eyebrow="Questions"
              title={<span id="faq-heading">Straight answers.</span>}
              description="What Ndi Enugu ask us most about the movement and the 2027 elections."
            />
          </div>
        </div>
        <Reveal className="border-t hairline lg:col-span-8">
          {faqs.map((f, i) => (
            <details key={f.question} open={i === 0} className="group border-b hairline">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-7 [&::-webkit-details-marker]:hidden">
                <h3 className="text-lg leading-snug font-semibold tracking-[-0.015em] sm:text-xl">{f.question}</h3>
                <PlusIcon
                  aria-hidden
                  className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-45"
                />
              </summary>
              <p className="max-w-2xl pb-8 text-pretty text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
