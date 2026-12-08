import Image from "next/image"
import { ImageIcon } from "lucide-react"
import { CldImg } from "@/components/site/cld-img"
import { cloudinaryEnabled } from "@/lib/cloudinary"
import { getSiteContent } from "@/lib/cms"
import type { Img } from "@/lib/cms-types"
import { photos, type PhotoKey } from "@/lib/media"
import { cn } from "@/lib/utils"

/**
 * Cinematic photo slot. Shows, in order of preference: an explicit `image`,
 * the Cloudinary image assigned to slot `id` in the dashboard, a local `src`
 * from lib/media.ts, or an on-brand duotone placeholder labelling what belongs there.
 */
export async function Photo({
  id,
  image,
  alt,
  className,
  sizes = "100vw",
  priority,
  showLabel = true,
  tone = "emerald",
}: {
  id: PhotoKey
  image?: Img
  alt?: string
  className?: string
  sizes?: string
  priority?: boolean
  showLabel?: boolean
  tone?: "emerald" | "gold" | "ink"
}) {
  const p = photos[id] as { src?: string; alt: string; label: string }
  const cld = cloudinaryEnabled ? (image ?? (await getSiteContent()).photos[id]) : undefined

  return (
    <div className={cn("relative overflow-hidden bg-emerald-deep", className)}>
      {cld ? (
        <CldImg image={cld} alt={alt ?? cld.alt} sizes={sizes} priority={priority} className="absolute inset-0" />
      ) : p.src ? (
        <Image src={p.src} alt={alt ?? p.alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div role="img" aria-label={p.alt} className="absolute inset-0">
          <div
            className={cn(
              "absolute inset-0",
              tone === "emerald" &&
                "bg-[radial-gradient(120%_80%_at_20%_10%,oklch(0.42_0.09_155),transparent_60%),radial-gradient(90%_70%_at_90%_100%,oklch(0.55_0.12_80/0.55),transparent_60%),linear-gradient(160deg,oklch(0.24_0.05_160),oklch(0.14_0.03_162))]",
              tone === "gold" &&
                "bg-[radial-gradient(110%_80%_at_80%_0%,oklch(0.72_0.13_80/0.85),transparent_55%),linear-gradient(160deg,oklch(0.3_0.06_150),oklch(0.16_0.03_160))]",
              tone === "ink" &&
                "bg-[radial-gradient(100%_70%_at_50%_0%,oklch(0.32_0.04_160),transparent_60%),linear-gradient(180deg,oklch(0.18_0.02_160),oklch(0.11_0.015_162))]"
            )}
          />
          {/* Rainbow arc motif echoing the logo, so empty slots still feel designed */}
          <svg
            viewBox="0 0 400 220"
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-x-0 bottom-0 h-[85%] w-full opacity-[0.14]"
            aria-hidden
          >
            {["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa"].map((c, i) => (
              <path
                key={c}
                d={`M ${20 + i * 18} 220 A ${180 - i * 18} ${180 - i * 18} 0 0 1 ${380 - i * 18} 220`}
                fill="none"
                stroke={c}
                strokeWidth="9"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_100%,transparent,oklch(0.12_0.02_160/0.55))]" />
          {/* Slot labels guide photo placement during development only */}
          {showLabel && process.env.NODE_ENV === "development" && (
            <span className="absolute top-4 right-4 inline-flex max-w-[80%] items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[0.65rem] font-semibold tracking-wide text-white/70 backdrop-blur">
              <ImageIcon className="size-3 shrink-0" />
              <span className="truncate">{p.label}</span>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
