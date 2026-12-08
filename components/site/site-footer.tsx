import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"
import { Logo } from "@/components/site/logo"
import { getSiteContent } from "@/lib/cms"
import { nav, site, telLink, waLink, zones } from "@/lib/site"

export async function SiteFooter() {
  const { leaders, settings } = await getSiteContent()
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/8 bg-[#07110c] text-white">
      <div className="container-x relative pt-24 pb-10 sm:pt-32">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-5">
            <Logo inverse />
            <p className="max-w-sm text-[0.95rem] text-white/55">{settings.description}</p>
            <Link
              href="/join"
              className="group inline-flex items-center gap-2 btn-gold rounded-full px-6 py-3 text-[0.9rem] font-bold"
            >
              Become a member
              <ArrowUpRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <FooterCol title="Explore">
              {[...nav, { href: "/join", label: "Join" }].map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="text-white/70 transition-colors hover:text-white">
                    {n.label}
                  </Link>
                </li>
              ))}
            </FooterCol>
            <FooterCol title="Zones">
              {zones.map((z) => (
                <li key={z.id}>
                  <Link href={`/structure#${z.id}`} className="text-white/70 transition-colors hover:text-white">
                    {z.name}
                  </Link>
                </li>
              ))}
            </FooterCol>
            <FooterCol title="Contact" className="col-span-2 sm:col-span-1">
              {leaders.filter((l) => l.phone || l.whatsapp).map((l) => (
                <li key={l.id} className="space-y-1">
                  <p className="font-semibold text-white">{l.role}</p>
                  {l.phone && <a href={telLink(l.phone)} className="block text-white/70 tabular-nums hover:text-white">
                    {l.phone}
                  </a>}
                  {l.whatsapp && <a href={waLink(l.whatsapp)} target="_blank" rel="noopener noreferrer" className="block text-gold hover:underline">
                    WhatsApp
                  </a>}
                </li>
              ))}
            </FooterCol>
          </div>
        </div>

        {/* Decorative watermark, drawn as generated content so it isn't read out or contrast-checked as text */}
        <div
          aria-hidden
          data-text="Choose right."
          className="font-display mt-20 text-[16vw] leading-[0.9] font-normal italic tracking-[-0.045em] whitespace-nowrap text-white/[0.06] select-none before:content-[attr(data-text)] sm:mt-32 lg:text-[12.5rem]"
        />

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-white/60 sm:flex-row sm:justify-between">
          <p>© {site.electionYear - 1} {site.name}</p>
          <p>Strictly for Ndi Enugu · {site.electionYear}</p>
        </div>
      </div>
      <div className="bg-rainbow h-[2px] w-full" aria-hidden />
    </footer>
  )
}

function FooterCol({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="type-kicker mb-6 text-white/60">{title}</h3>
      <ul className="space-y-3.5 text-[0.95rem]">{children}</ul>
    </div>
  )
}
