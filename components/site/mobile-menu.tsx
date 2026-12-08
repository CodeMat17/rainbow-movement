"use client"

import Link from "next/link"
import { ArrowUpRightIcon, MessageCircleIcon, PhoneIcon } from "lucide-react"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Logo } from "@/components/site/logo"
import { useContacts } from "@/components/site/site-data"
import { isActive, nav, telLink, waLink } from "@/lib/site"
import { cn } from "@/lib/utils"

export function MobileMenu({
  open,
  onOpenChange,
  pathname,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  pathname: string
}) {
  const leaders = useContacts()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto overscroll-contain border-none bg-emerald-deep p-0 text-emerald-deep-foreground sm:max-w-md">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Site navigation</SheetDescription>
        <div className="flex h-16 items-center px-6 pt-[env(safe-area-inset-top)] box-content">
          <Logo inverse />
        </div>
        <nav aria-label="Mobile" className="flex flex-col px-6 pt-8">
          {[...nav, { href: "/join", label: "Join" } as const].map((item, i) => {
            const active = isActive(pathname, item.href)
            return (
              <div
                key={item.href}
                style={{ "--d": `${0.06 + i * 0.05}s` } as React.CSSProperties}
                className="animate-rise-sm border-b border-white/10"
              >
                <SheetClose
                  nativeButton={false}
                  render={<Link href={item.href} />}
                  className="group flex items-baseline justify-between py-4"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="text-xs font-semibold text-white/60 tabular-nums">0{i + 1}</span>
                    <span className={cn("font-display text-[2rem] leading-none font-medium tracking-[-0.03em]", active ? "text-gold" : "text-white")}>
                      {item.label}
                    </span>
                  </span>
                  <ArrowUpRightIcon className="size-5 text-white/30 transition-colors group-hover:text-gold" />
                </SheetClose>
              </div>
            )
          })}
        </nav>
        <div className="mt-auto space-y-3 px-6 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <p className="type-kicker text-white/60">Speak to us</p>
          {leaders.map((l) => (
            <div key={l.name} className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{l.name}</p>
                <p className="text-xs text-white/50">{l.role}</p>
              </div>
              <div className="flex gap-1.5">
                {l.phone && <a href={telLink(l.phone)} aria-label={`Call ${l.name}`} className="grid size-10 place-items-center rounded-full border border-white/15 hover:bg-white/10">
                  <PhoneIcon className="size-4" />
                </a>}
                {l.whatsapp && <a href={waLink(l.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${l.name}`} className="grid size-10 place-items-center rounded-full border border-white/15 hover:bg-white/10">
                  <MessageCircleIcon className="size-4" />
                </a>}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
