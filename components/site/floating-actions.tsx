"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowRightIcon, PhoneIcon, WhatsAppIcon, XIcon } from "@/components/site/icons"
import { useContacts } from "@/components/site/site-data"
import { telLink, waLink } from "@/lib/site"
import { cn } from "@/lib/utils"

/** "Pharm. Kelechukwu Okanya" → "KO" (titles ending in a dot are skipped). */
function initials(name: string) {
  const parts = name.split(/s+/).filter((w) => w && !w.endsWith("."))
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

const greeting = "Hello, I'm reaching out about the Enugu State Rainbow Movement."

/**
 * Mobile: a glass dock with "Join" + WhatsApp, revealed after the hero.
 * Desktop: a floating WhatsApp button. Both open the same contact panel and
 * step aside while the footer is on screen.
 */
export function FloatingActions() {
  const leaders = useContacts()
  const pathname = usePathname()
  const [pastHero, setPastHero] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 520)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    const footer = document.querySelector("footer")
    if (!footer) return
    const io = new IntersectionObserver(([e]) => setFooterVisible(e.isIntersecting), { rootMargin: "0px 0px -80px 0px" })
    io.observe(footer)
    return () => io.disconnect()
  }, [pathname])

  // Close the panel on route change, Escape or outside click.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onDown)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onDown)
    }
  }, [open])

  const visible = (pastHero || open) && !footerVisible
  const onJoin = pathname.startsWith("/join")

  return (
    <div ref={panelRef} className="pointer-events-none fixed inset-x-0 bottom-0 z-40 sm:inset-x-auto sm:right-6 sm:bottom-6">
      {open && (
          <div
            className="animate-rise-sm pointer-events-auto absolute right-3 bottom-[calc(100%+0.25rem)] left-3 origin-bottom-right overflow-hidden rounded-3xl border border-white/10 bg-emerald-deep text-emerald-deep-foreground shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] sm:right-0 sm:bottom-[calc(100%+0.75rem)] sm:left-auto sm:w-[22rem]"
            role="dialog"
            aria-label="Speak to the movement"
          >
            <div className="bg-rainbow h-[2px]" aria-hidden />
            <div className="flex items-start justify-between gap-4 p-5 pb-3">
              <div>
                <p className="type-kicker text-gold">Speak to us</p>
                <p className="mt-2 font-display text-xl tracking-[-0.02em]">We usually reply the same day.</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="grid size-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <XIcon className="size-4" />
              </button>
            </div>
            <ul className="px-5 pb-5">
              {leaders.map((l) => (
                <li key={l.id} className="flex items-center gap-3 border-t border-white/10 py-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 font-display text-sm text-gold">
                    {initials(l.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{l.name}</span>
                    <span className="block text-xs text-white/50">{l.role}</span>
                  </span>
                  {l.phone && <a
                    href={telLink(l.phone)}
                    aria-label={`Call ${l.name}`}
                    className="grid size-10 place-items-center rounded-full border border-white/15 transition-colors hover:bg-white/10"
                  >
                    <PhoneIcon className="size-4" />
                  </a>}
                  {l.whatsapp && <a
                    href={waLink(l.whatsapp, greeting)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${l.name}`}
                    className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white transition-transform hover:scale-105"
                  >
                    <WhatsAppIcon className="size-[1.05rem]" />
                  </a>}
                </li>
              ))}
            </ul>
          </div>
        )}

          <div
            inert={!visible}
            aria-hidden={!visible}
            className={cn(
              "pb-safe px-3 transition-[opacity,translate] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-0",
              visible ? "pointer-events-auto opacity-100" : "pointer-events-none translate-y-6 opacity-0"
            )}
          >
            {/* Mobile dock */}
            <div className="glass flex items-center gap-2 rounded-full border border-foreground/10 p-1.5 shadow-[0_20px_50px_-15px_rgb(0_0_0/0.45)] sm:hidden">
              {onJoin ? (
                <p className="flex-1 truncate pl-4 text-sm font-semibold">Questions? Speak to us</p>
              ) : (
                <Link
                  href="/join"
                  className="btn-gold flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[0.95rem] font-bold"
                >
                  Join the movement
                  <ArrowRightIcon className="size-4" />
                </Link>
              )}
              <ContactButton open={open} onClick={() => setOpen((v) => !v)} className="size-12" />
            </div>

            {/* Desktop floating button */}
            <div className="hidden sm:block">
              <ContactButton open={open} onClick={() => setOpen((v) => !v)} className="size-14" pulse />
            </div>
          </div>
    </div>
  )
}

function ContactButton({
  open,
  onClick,
  className,
  pulse,
}: {
  open: boolean
  onClick: () => void
  className?: string
  pulse?: boolean
}) {
  return (
    <button
      onClick={onClick}
      aria-expanded={open}
      aria-label={open ? "Close contact options" : "Chat with the movement on WhatsApp"}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgb(37_211_102/0.6)] transition-transform hover:scale-105 active:scale-95",
        className
      )}
    >
      {pulse && !open && <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#25D366]" aria-hidden />}
      <span key={open ? "x" : "chat"} className="animate-spin-in relative">
        {open ? <XIcon className="size-5" /> : <WhatsAppIcon className="size-7" />}
      </span>
    </button>
  )
}
