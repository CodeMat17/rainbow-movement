"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { buttonClass } from "@/components/ui/button-variants"
import { Logo } from "@/components/site/logo"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { isActive, nav } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Routes that open with a full-bleed dark hero the header floats over. */
const OVERLAY_ROUTES = ["/", "/about", "/candidates", "/structure", "/news", "/join"]

// The menu (and the dialog library behind it) is only downloaded once someone reaches for it.
const loadMenuModule = () => import("@/components/site/mobile-menu")
const MobileMenu = dynamic(() => loadMenuModule().then((m) => m.MobileMenu), { ssr: false })
const loadMenu = () => void loadMenuModule()

export function SiteHeader() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [menuWanted, setMenuWanted] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const overlay = OVERLAY_ROUTES.includes(pathname) && !scrolled

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="bg-rainbow h-[2px] w-full" aria-hidden />
      <div
        className={cn(
          "pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-500",
          overlay
            ? "border-b border-transparent text-white"
            : "border-b border-foreground/8 bg-background/80 backdrop-blur-xl backdrop-saturate-150"
        )}
      >
        <div className="container-x flex h-16 items-center justify-between gap-3 sm:h-20 sm:gap-6">
          <Logo inverse={overlay} />

          <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
            {nav.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative py-2 text-[0.9rem] font-semibold tracking-[-0.005em] transition-opacity",
                    active ? "opacity-100" : "opacity-65 hover:opacity-100"
                  )}
                >
                  {item.label}
                  {active && <span className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-gold" aria-hidden />}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <div className={cn(overlay && "[&_button]:text-white [&_button:hover]:bg-white/10")}>
              <ThemeToggle />
            </div>
            <Link
              href="/join"
              className={buttonClass({ className: "btn-gold hidden h-11 rounded-full px-6 text-[0.9rem] font-bold sm:inline-flex" })}
            >
              Join the movement
            </Link>

            <button
              type="button"
              className={buttonClass({
                variant: "ghost",
                className: cn(
                  "h-11 gap-2.5 rounded-full px-3 text-[0.9rem] font-semibold lg:hidden",
                  overlay && "text-white hover:bg-white/10 hover:text-white"
                ),
              })}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={open}
              onPointerEnter={loadMenu}
              onFocus={loadMenu}
              onClick={() => {
                setMenuWanted(true)
                setOpen(true)
              }}
            >
              <span className="hidden min-[400px]:inline">Menu</span>
              <span className="flex flex-col gap-[5px]" aria-hidden>
                <span className="h-[1.5px] w-5 rounded-full bg-current" />
                <span className="h-[1.5px] w-3.5 self-end rounded-full bg-current" />
              </span>
            </button>
            {menuWanted && <MobileMenu open={open} onOpenChange={setOpen} pathname={pathname} />}
          </div>
        </div>
      </div>
    </header>
  )
}
