import Image from "next/image"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { buttonClass } from "@/components/ui/button-variants"
import { Photo } from "@/components/site/photo"
import { offices } from "@/lib/content"
import { site, zones } from "@/lib/site"

const seats = offices.reduce((n, o) => n + o.seats, 0)
const stats = [
  { value: "17", label: "Local governments" },
  { value: String(zones.length), label: "Senatorial zones" },
  { value: String(seats), label: "Seats under scrutiny" },
  { value: String(site.electionYear), label: "The year we choose" },
]

/** The movement emblem: a thin rainbow rim echoing the logo arc, then the white disc. */
function Emblem({ className, sizes, priority }: { className: string; sizes: string; priority?: boolean }) {
  return (
    <div
      style={{ "--d": "0.4s" } as React.CSSProperties}
      className={`animate-rise relative aspect-square shrink-0 rounded-full shadow-[0_40px_100px_-30px_rgb(0_0_0/0.7)] ${className}`}
    >
      <span className="bg-rainbow absolute inset-0 rounded-full opacity-80" aria-hidden />
      <span className="absolute inset-[3px] block rounded-full bg-white p-[6%]">
        <span className="relative block size-full">
          <Image
            src="/logo.webp"
            alt="Enugu State Rainbow Movement logo"
            fill
            sizes={sizes}
            priority={priority}
            className="object-contain"
          />
        </span>
      </span>
    </div>
  )
}

export function HomeHero() {
  return (
    <section className="relative isolate flex h-[100svh] min-h-[32rem] flex-col overflow-hidden bg-[#08130e] text-white">
      {/* Background photograph */}
      <div className="hero-parallax absolute inset-0 -z-10 scale-[1.06]">
        <Photo id="hero" priority className="size-full" showLabel={false} />
      </div>
      {/* Cinematic grade */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(6_14_10/0.55)_0%,rgb(6_14_10/0.15)_35%,rgb(6_14_10/0.7)_70%,#08130e_100%)]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_15%_80%,rgb(6_14_10/0.75),transparent_70%)]" />

      {/* Sizes track the viewport height as well as its width, so the whole hero fits on one screen */}
      <div className="hero-fade container-x flex min-h-0 flex-1 flex-col justify-end pt-20 pb-5 sm:pt-24 sm:pb-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <p style={{ "--d": "0.1s" } as React.CSSProperties} className="animate-rise type-kicker mb-4 flex items-center gap-3 text-gold sm:mb-6">
              <span className="h-px w-10 bg-gold/60" />
              Enugu State · {site.electionYear}
            </p>
            <h1 className="type-display text-[clamp(2.4rem,min(12vw,6.5svh),9rem)] lg:text-[clamp(3rem,min(6vw,10.5svh),8.5rem)]">
              <span style={{ "--d": "0.2s" } as React.CSSProperties} className="animate-rise-y block">
                Lead the conversation.
              </span>
              <span style={{ "--d": "0.32s" } as React.CSSProperties} className="animate-rise-y block text-white/50">
                Ndi Enugu <em className="text-gold-gradient pr-[0.08em]">choose.</em>
              </span>
            </h1>
            <p
              style={{ "--d": "0.45s" } as React.CSSProperties}
              className="animate-rise-y mt-5 max-w-xl text-[0.95rem] leading-[1.6] text-white/72 sm:type-lede sm:mt-[min(2.5rem,4svh)]"
            >
              No more imposed candidates. No more riding on borrowed popularity. We interface with every aspirant, in
              every party, so Ndi Enugu see each of them for who they truly are.
            </p>
            <div
              style={{ "--d": "0.58s" } as React.CSSProperties}
              className="animate-rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-[min(2rem,3.5svh)] sm:gap-x-8"
            >
              <Link
                href="/join"
                className={buttonClass({
                  className: "btn-gold group h-12 rounded-full px-6 text-base font-bold sm:h-14 sm:px-8",
                })}
              >
                Join the movement
                <ArrowRightIcon data-icon="inline-end" className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/about"
                className="group inline-flex h-12 items-center text-[0.95rem] font-semibold text-white/80 transition-colors hover:text-white sm:h-14"
              >
                <span className="border-b border-white/30 pb-0.5 transition-colors group-hover:border-white">Read our mission</span>
              </Link>
            </div>
          </div>

          {/* The emblem only appears once there is room for it beside the text (lg and up) */}
          <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
            <Emblem className="w-[min(100%,52svh)]" sizes="(min-width:1024px) 30rem, 0px" priority />
          </div>
        </div>

        {/* Stats */}
        <dl
          style={{ "--d": "0.85s" } as React.CSSProperties}
          className="animate-rise mt-6 grid grid-cols-4 border-t border-white/12 sm:mt-[min(2.5rem,4.5svh)]"
        >
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={["flex flex-col gap-1 pt-4 sm:pt-[min(1.75rem,3svh)]", i > 0 ? "border-l border-white/12 pl-3 sm:pl-8" : ""].join(" ")}
            >
              <dt className="order-2 text-[0.7rem] leading-tight font-medium text-white/50 sm:text-[0.8rem]">{s.label}</dt>
              <dd className="type-numeral order-1 text-[1.75rem] sm:text-[clamp(2rem,5.5svh,3.4rem)]">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
