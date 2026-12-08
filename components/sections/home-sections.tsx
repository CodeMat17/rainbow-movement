import Link from "next/link"
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon, MessageCircleIcon, PhoneIcon } from "lucide-react"
import { buttonClass } from "@/components/ui/button-variants"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { Photo } from "@/components/site/photo"
import { Eyebrow, SectionHeading } from "@/components/site/section-heading"
import { getSiteContent } from "@/lib/cms"
import type { PublicLeader } from "@/lib/cms-types"
import type { PhotoKey } from "@/lib/media"
import { allLgas, site, telLink, waLink } from "@/lib/site"
import { cn } from "@/lib/utils"

/* ---------------------------------------------------------------- */

export async function Manifesto() {
  const { settings: statement } = await getSiteContent()
  return (
    <section className="container-x section-y">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-3">
          <Reveal>
            <Eyebrow index="01">The movement</Eyebrow>
          </Reveal>
        </div>
        <div className="lg:col-span-9">
          <Reveal>
            <p className="font-display text-[clamp(1.6rem,1.1rem+2.3vw,3.2rem)] leading-[1.18] font-normal tracking-[-0.025em] text-balance">
              The Enugu State Rainbow Movement exists so that{" "}
              <em className="text-primary">Ndi Enugu, not party machinery,</em>{" "}
              <span className="text-muted-foreground">decide who leads us in {site.electionYear}. We meet every
              candidate, ask the hard questions, and publish what we find.</span>
            </p>
          </Reveal>
          <Reveal delay={0.1} className="mt-14 grid gap-10 border-t hairline pt-10 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="type-kicker text-muted-foreground">Our aim</p>
              <p className="text-muted-foreground">{statement.aim}</p>
            </div>
            <div className="flex flex-col items-start justify-between gap-6">
              <p className="text-muted-foreground">
                The movement is strictly for Enugu State political enthusiasts and gladiators, across every party.
              </p>
              <Link href="/about" className="group inline-flex items-center gap-2 font-semibold text-foreground">
                <span className="border-b border-foreground/25 pb-0.5 transition-colors group-hover:border-foreground">
                  The full story
                </span>
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export function LgaMarquee() {
  const items = [...allLgas, ...allLgas]
  return (
    <section aria-label="Enugu State local government areas" className="relative overflow-hidden border-y hairline py-8 sm:py-10">
      {/* Edge fades as overlays: a CSS mask on an animated layer is costly to composite */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[12%] bg-gradient-to-r from-background to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[12%] bg-gradient-to-l from-background to-transparent" aria-hidden />
      <div className="animate-marquee flex w-max items-center">
        {items.map((lga, i) => (
          <span key={`${lga}-${i}`} className="flex items-center">
            <span className="font-display px-6 text-[clamp(1.6rem,1rem+2vw,2.9rem)] font-light tracking-[-0.025em] whitespace-nowrap text-foreground/80 italic sm:px-10">
              {lga}
            </span>
            <span className="size-1.5 rotate-45 bg-gold" aria-hidden />
          </span>
        ))}
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export async function WhyNow() {
  const { problems } = (await getSiteContent()).settings
  return (
    <section className="container-x section-y">
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-20">
        <div className="lg:col-span-5">
          <div className="space-y-12 lg:sticky lg:top-32">
            <SectionHeading
              index="02"
              eyebrow="Why now"
              title="Enugu deserves leaders it chose, not leaders chosen for it."
            />
            <Reveal delay={0.1}>
              <Photo id="townHall" sizes="(min-width:1024px) 40vw, 100vw" className="aspect-[4/5] rounded-2xl sm:aspect-[5/4] lg:aspect-[4/5]" />
            </Reveal>
          </div>
        </div>
        <div className="lg:col-span-7 lg:pt-28">
          <Stagger>
            {problems.map((p, i) => (
              <StaggerItem key={p.title} className="grid gap-4 border-t hairline py-10 first:border-t-0 first:pt-0 sm:grid-cols-[5rem_1fr] sm:py-14">
                <span className="text-sm font-semibold text-accent-foreground tabular-nums">0{i + 1}</span>
                <div className="space-y-4">
                  <h3 className="type-title">{p.title}</h3>
                  <p className="type-lede text-muted-foreground">{p.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export async function Pillars({ index = "03" }: { index?: string }) {
  const { settings: statement } = await getSiteContent()
  return (
    <section className="relative overflow-hidden bg-emerald-deep text-emerald-deep-foreground">
      <div className="pointer-events-none absolute -top-60 right-[-20%] size-[52rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--gold)_10%,transparent),transparent)]" aria-hidden />
      <div className="container-x section-y relative">
        <Reveal>
          <Eyebrow index={index} className="text-gold">
            Our vision
          </Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <blockquote className="font-display mt-10 max-w-5xl text-[clamp(1.85rem,1.2rem+3vw,4.4rem)] leading-[1.1] font-light tracking-[-0.03em] text-balance">
            <span className="text-gold">&ldquo;</span>
            {statement.vision}
            <span className="text-gold">&rdquo;</span>
          </blockquote>
        </Reveal>

        <Stagger className="mt-20 grid gap-12 border-t border-white/12 pt-12 md:grid-cols-2 md:gap-20 sm:mt-28">
          {[
            { label: "Aim", body: statement.aim },
            { label: "Mission", body: statement.mission },
          ].map((x) => (
            <StaggerItem key={x.label} className="space-y-4">
              <p className="type-kicker text-white/60">{x.label}</p>
              <p className="type-lede text-white/80">{x.body}</p>
            </StaggerItem>
          ))}
        </Stagger>

        <Stagger className="mt-20 grid grid-cols-2 gap-3 sm:mt-28 sm:gap-5 md:grid-cols-12">
          <StaggerItem className="space-y-3 md:col-span-5">
            <Photo id="field1" sizes="(min-width:768px) 40vw, 50vw" className="aspect-[4/5] rounded-xl" />
            <p className="text-xs font-medium text-white/50">Ward mobilisation</p>
          </StaggerItem>
          <StaggerItem className="space-y-3 md:col-span-4 md:mt-20">
            <Photo id="field2" sizes="(min-width:768px) 33vw, 50vw" className="aspect-[4/5] rounded-xl" />
            <p className="text-xs font-medium text-white/50">Candidate interfaces</p>
          </StaggerItem>
          <StaggerItem className="col-span-2 space-y-3 md:col-span-3 md:mt-40">
            <Photo id="field3" sizes="(min-width:768px) 25vw, 100vw" className="aspect-[16/10] rounded-xl md:aspect-[3/4]" />
            <p className="text-xs font-medium text-white/50">Across all 17 LGAs</p>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export async function HowItWorks({ index = "04" }: { index?: string }) {
  const { steps } = (await getSiteContent()).settings
  return (
    <section className="container-x section-y">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <SectionHeading index={index} eyebrow="How we work" title="From aspirant to adopted, in the open." />
        <Reveal>
          <Link href="/candidates" className="group inline-flex items-center gap-2 font-semibold whitespace-nowrap">
            <span className="border-b border-foreground/25 pb-0.5 group-hover:border-foreground">See the scorecard</span>
            <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>

      <Stagger className="mt-16 grid border-t hairline sm:mt-24 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <StaggerItem
            key={s.title}
            className={cn(
              "flex flex-col gap-5 border-b hairline py-9 sm:px-8 sm:py-12 lg:border-b-0",
              i % 2 === 1 && "sm:border-l",
              i > 0 && "lg:border-l lg:pl-8",
              i % 2 === 0 && "sm:pl-0"
            )}
          >
            <span className="type-numeral text-[3.5rem] font-light text-accent-foreground">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="type-title">{s.title}</h3>
            <p className="text-muted-foreground">{s.body}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export async function OpenToAll({ index = "05" }: { index?: string }) {
  const { partyBadges, partners } = (await getSiteContent()).settings
  return (
    <section className="relative isolate overflow-hidden text-white">
      <Photo id="crowd" className="absolute inset-0 -z-10" showLabel={false} tone="ink" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(6_14_10/0.92),rgb(6_14_10/0.55))]" />
      <div className="container-x section-y">
        <div className="grid gap-16 lg:grid-cols-12">
          <Reveal className="space-y-8 lg:col-span-7">
            <Eyebrow index={index} className="text-gold">
              One rainbow
            </Eyebrow>
            <h2 className="type-headline">It doesn&apos;t matter which party you belong to.</h2>
            <p className="type-lede max-w-xl text-white/70">
              Thousands of APC and PDP members are working to see Mr. Peter Obi elected. If you have adopted him as your
              presidential candidate, you are welcome here, whatever your platform.
            </p>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 font-display text-[clamp(1.5rem,1rem+1.6vw,2.4rem)] font-medium tracking-[-0.025em]">
              {partyBadges.map((p, i) => (
                <span key={p} className="flex items-center gap-5">
                  {p}
                  {i < partyBadges.length - 1 && <span className="size-1.5 rotate-45 bg-gold" aria-hidden />}
                </span>
              ))}
            </p>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="type-kicker mb-6 text-white/60">We work with</p>
            <ul className="border-t border-white/12">
              {partners.map((p) => (
                <li key={p} className="flex items-center justify-between border-b border-white/12 py-3.5 text-[0.95rem] font-medium text-white/85">
                  {p}
                  <CheckIcon className="size-4 text-gold" />
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export async function Requirements() {
  const { requirements } = (await getSiteContent()).settings
  return (
    <section className="container-x section-y">
      <SectionHeading
        index="06"
        eyebrow="Membership"
        title={`${requirements.length === 3 ? "Three requirements" : "Our requirements"}. One rainbow.`}
        description="The movement is strictly for Enugu State political enthusiasts and gladiators."
      />
      <Stagger className="mt-16 grid gap-px overflow-hidden rounded-2xl border hairline bg-foreground/10 sm:mt-20 md:grid-cols-3">
        {requirements.map((r, i) => (
          <StaggerItem key={r.title} className="group flex flex-col gap-10 bg-card p-7 transition-colors duration-500 hover:bg-accent/40 sm:p-10 lg:p-12">
            <span className="font-display grid size-12 place-items-center rounded-full border border-gold/40 bg-gold/10 text-lg text-accent-foreground">
              {i + 1}
            </span>
            <div className="space-y-3">
              <h3 className="type-title">{r.title}</h3>
              <p className="text-muted-foreground">{r.body}</p>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
      <Reveal className="mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">Meet {requirements.length === 3 ? "all three" : "them all"}? Registration takes under two minutes.</p>
        <Link
          href="/join"
          className={buttonClass({
            className: "h-13 w-full rounded-full px-7 text-base font-bold shadow-[0_12px_30px_-12px_var(--primary)] sm:w-auto",
          })}
        >
          Check eligibility and join
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </Reveal>
    </section>
  )
}

/* ---------------------------------------------------------------- */

const portrait: Record<string, PhotoKey> = { "State Coordinator": "coordinator", Secretary: "secretary" }

export function LeaderCard({ leader }: { leader: PublicLeader }) {
  return (
    <article className="group flex h-full flex-col">
      <div className="relative overflow-hidden rounded-2xl">
        <Photo
          id={portrait[leader.role] ?? "coordinator"}
          image={leader.photo}
          alt={leader.photo?.alt || leader.name}
          sizes="(min-width:768px) 40vw, 100vw"
          className="aspect-[4/5] transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="type-kicker absolute bottom-5 left-5 rounded-full bg-gold px-3 py-1.5 text-[0.62rem] text-gold-foreground">
          {leader.role}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-5 pt-6">
        <h3 className="type-title">{leader.name}</h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 border-t hairline pt-5 text-[0.9rem] font-semibold">
          {leader.phone && (
          <a href={telLink(leader.phone)} className="inline-flex items-center gap-2 text-foreground/80 hover:text-foreground">
            <PhoneIcon className="size-4" /> <span className="tabular-nums">{leader.phone}</span>
          </a>
          )}
          {leader.whatsapp && (
          <a
            href={waLink(leader.whatsapp, `Hello ${leader.name}, I'm reaching out about the Rainbow Movement.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <MessageCircleIcon className="size-4" /> WhatsApp
          </a>
          )}
        </div>
      </div>
    </article>
  )
}

export async function LeadershipPreview() {
  const { leaders } = await getSiteContent()
  return (
    <section className="border-t hairline">
      <div className="container-x section-y">
        <div className="grid gap-16 lg:grid-cols-12 lg:gap-20">
          <div className="space-y-8 lg:col-span-4">
            <SectionHeading index="07" eyebrow="Leadership" title="The people steering the rainbow." />
            <Reveal delay={0.1}>
              <Link href="/structure" className="group inline-flex items-center gap-2 font-semibold">
                <span className="border-b border-foreground/25 pb-0.5 group-hover:border-foreground">Zonal and LGA coordinators</span>
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Reveal>
          </div>
          <Stagger className="grid gap-12 sm:grid-cols-2 sm:gap-8 lg:col-span-8">
            {leaders.map((l, i) => (
              <StaggerItem key={l.id} className={cn(i === 1 && "sm:mt-24")}>
                <LeaderCard leader={l} />
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- */

export function FinalCta() {
  return (
    <section className="relative isolate overflow-hidden text-white">
      <Photo id="cta" className="absolute inset-0 -z-10" showLabel={false} tone="gold" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(6_14_10/0.7),rgb(6_14_10/0.88))]" />
      <div className="container-x py-28 text-center sm:py-40 lg:py-48">
        <Reveal className="mx-auto max-w-4xl space-y-8">
          <p className="type-kicker text-gold">The year we choose</p>
          <h2 className="type-display">
            2023 taught us.
            <span className="block text-white/45">
              {site.electionYear} is <em className="text-gold-gradient pr-[0.06em]">ours.</em>
            </span>
          </h2>
          <p className="type-lede mx-auto max-w-xl text-white/70">
            Join Ndi Enugu who refuse imposition and impulse. Add your voice, your ward and your vote.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row sm:gap-8">
            <Link
              href="/join"
              className={buttonClass({
                className: "btn-gold h-14 w-full rounded-full px-9 text-base font-bold sm:w-auto",
              })}
            >
              Join the movement
              <ArrowUpRightIcon data-icon="inline-end" />
            </Link>
            <Link href="/news" className="border-b border-white/30 pb-0.5 font-semibold text-white/80 hover:border-white hover:text-white">
              Latest updates
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
