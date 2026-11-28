import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"

export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <Link href="/" className={cn("group flex items-center gap-3", className)}>
      <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-white/95 ring-1 ring-black/5 sm:size-11">
        {/* Small and decorative: keep it off the critical path rather than preloading it */}
        <Image src="/logo.webp" alt="" width={88} height={88} className="size-full object-contain" loading="eager" fetchPriority="low" />
      </span>
      <span className="flex flex-col gap-1 leading-none">
        <span
          className={cn(
            "text-[0.6rem] font-bold tracking-[0.24em] uppercase",
            inverse ? "text-white/55" : "text-muted-foreground"
          )}
        >
          Enugu State
        </span>
        <span className={cn("text-[1.02rem] font-bold tracking-[-0.02em] whitespace-nowrap", inverse ? "text-white" : "text-foreground")}>
          Rainbow Movement
        </span>
      </span>
    </Link>
  )
}
