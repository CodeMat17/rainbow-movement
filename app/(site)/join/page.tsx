import type { Metadata } from "next"
import { pageMetadata, webPageJsonLd } from "@/lib/seo"
import { JsonLd } from "@/components/site/json-ld"
import { MessageCircleIcon, PhoneIcon } from "lucide-react"
import { Reveal } from "@/components/motion/reveal"
import { Photo } from "@/components/site/photo"
import { Eyebrow } from "@/components/site/section-heading"
import { JoinForm } from "@/components/sections/join-form"
import { Toaster } from "@/components/ui/sonner"
import { getSiteContent } from "@/lib/cms"
import { telLink, waLink } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "Join the Movement",
  description:
    "Register as a member of the Enugu State Rainbow Movement in three quick steps. Open to Ndi Enugu in every party who have adopted Mr. Peter Obi for President.",
  path: "/join",
  keywords: ["join Rainbow Movement", "Rainbow Movement membership", "register Enugu political group", "volunteer Enugu 2027"],
})

export default async function JoinPage() {
  const content = await getSiteContent()
  const requirements = content.settings.requirements
  const leaders = content.leaders.filter((l) => l.phone || l.whatsapp)
  return (
    <section className="relative isolate">
      <JsonLd data={webPageJsonLd({ name: "Join the Movement", description: String(metadata.description), path: "/join" })} />
      {/* cinematic band */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[38rem] overflow-hidden bg-[#08130e] sm:h-[42rem]">
        <Photo id="cta" className="absolute inset-0" showLabel={false} tone="gold" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_14_10/0.7),rgb(6_14_10/0.92))]" />
      </div>

      <div className="container-x grid gap-14 pt-36 pb-24 sm:pt-44 sm:pb-32 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <Reveal className="space-y-7 text-white">
            <Eyebrow className="text-gold">Membership</Eyebrow>
            <h1 className="type-display text-[clamp(2.8rem,1.6rem+4.6vw,5.5rem)]">
              Join the <em className="text-gold-gradient pr-[0.06em]">rainbow.</em>
            </h1>
            <p className="type-lede max-w-md text-white/70">
              Three quick steps. Your registration is kept privately for the movement&apos;s leadership, who will
              reach out to you.
            </p>
          </Reveal>

          <Reveal delay={0.15} className="mt-14 hidden lg:mt-40 lg:block">
            <p className="type-kicker text-muted-foreground">Who can join</p>
            <ul className="mt-6 border-t hairline">
              {requirements.map((r, i) => (
                <li key={r.title} className="flex gap-5 border-b hairline py-5">
                  <span className="text-sm font-semibold text-accent-foreground tabular-nums">0{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{r.title}</span>
                    <span className="block text-[0.95rem] text-muted-foreground">{r.body}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="type-kicker mt-14 text-muted-foreground">Prefer to talk?</p>
            <ul className="mt-6 border-t hairline">
              {leaders.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-4 border-b hairline py-5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{l.name}</span>
                    <span className="block text-sm text-muted-foreground">{l.role}</span>
                  </span>
                  <span className="flex gap-2">
                    {l.phone && <a href={telLink(l.phone)} aria-label={`Call ${l.name}`} className="grid size-10 place-items-center rounded-full border hairline hover:bg-muted">
                      <PhoneIcon className="size-4" />
                    </a>}
                    {l.whatsapp && <a href={waLink(l.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${l.name}`} className="grid size-10 place-items-center rounded-full border hairline text-primary hover:bg-muted">
                      <MessageCircleIcon className="size-4" />
                    </a>}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-7">
          <JoinForm />
          <Toaster position="top-center" richColors />
        </Reveal>
      </div>
    </section>
  )
}
