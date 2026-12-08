"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import {
  ActivityIcon,
  CalendarDaysIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MapIcon,
  MenuIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  UserCogIcon,
  UserPlusIcon,
  UsersIcon,
  VoteIcon,
} from "lucide-react"
import { useStaff } from "@/components/admin/auth-gate"
import { atLeast, type Role } from "@/components/admin/roles"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; min?: Role }

const groups: { label?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboardIcon },
      { href: "/admin/members", label: "Members", icon: UserPlusIcon },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/content", label: "Pages & copy", icon: FileTextIcon },
      { href: "/admin/posts", label: "News", icon: NewspaperIcon },
      { href: "/admin/events", label: "Events", icon: CalendarDaysIcon },
      { href: "/admin/candidates", label: "Candidates", icon: VoteIcon },
      { href: "/admin/leaders", label: "Leadership", icon: UsersIcon },
      { href: "/admin/structure", label: "Zones & LGAs", icon: MapIcon },
      { href: "/admin/media", label: "Photos", icon: ImagesIcon },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/team", label: "Team", icon: ShieldCheckIcon, min: "superadmin" },
      { href: "/admin/activity", label: "Activity log", icon: ActivityIcon, min: "admin" },
      { href: "/admin/account", label: "My account", icon: UserCogIcon },
    ],
  },
]

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`)
}

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const me = useStaff()
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-6 px-3">
      {groups.map((g, i) => {
        const items = g.items.filter((it) => !it.min || atLeast(me.role, it.min))
        if (!items.length) return null
        return (
          <div key={i} className="space-y-1">
            {g.label && <p className="px-3 pb-1 text-[0.68rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">{g.label}</p>}
            {items.map((it) => {
              const active = isActive(pathname, it.href)
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-foreground/70 hover:bg-muted hover:text-foreground"
                  )}
                >
                  <it.icon className="size-4 shrink-0" />
                  {it.label}
                </Link>
              )
            })}
          </div>
        )
      })}
    </nav>
  )
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-3 px-6">
      <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5">
        <Image src="/logo.webp" alt="" width={72} height={72} className="size-full object-contain" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-bold tracking-tight">Rainbow Movement</span>
        <span className="text-[0.7rem] font-medium text-muted-foreground">Content dashboard</span>
      </span>
    </Link>
  )
}

function UserMenu() {
  const me = useStaff()
  const router = useRouter()
  const initials = me.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2.5 rounded-full p-1 pr-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label="Account menu"
      >
        <span className="grid size-8 place-items-center rounded-full bg-emerald-deep text-xs font-bold text-gold">{initials}</span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-sm font-semibold">{me.name}</span>
          <span className="text-[0.7rem] text-muted-foreground capitalize">{me.role}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{me.email}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/admin/account")}>
          <UserCogIcon /> My account
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            await authClient.signOut()
            router.replace("/admin/login")
          }}
        >
          <LogOutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const me = useStaff()
  return (
    <div className="flex min-h-svh bg-muted/30">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-8 border-r bg-background py-6 lg:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <Nav />
        </div>
        {!me.twoFactorEnabled && (
          <Link
            href="/admin/account"
            className="mx-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs leading-relaxed text-foreground/80 hover:bg-gold/15"
          >
            <span className="font-semibold text-foreground">Secure your account.</span> Turn on two-factor authentication.
          </Link>
        )}
        <div className="bg-rainbow mx-6 h-[2px] rounded-full opacity-70" aria-hidden />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 gap-6 py-6">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Dashboard sections</SheetDescription>
          <Brand />
          <Nav onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg hover:bg-muted lg:hidden"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <MenuIcon className="size-5" />
          </button>
          <div className="flex-1" />
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            View site <ExternalLinkIcon className="size-3.5" />
          </a>
          <ThemeToggle />
          <UserMenu />
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
