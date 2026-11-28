import { Photo } from "@/components/site/photo"
import { Eyebrow } from "@/components/site/section-heading"
import type { PhotoKey } from "@/lib/media"
import { cn } from "@/lib/utils"

/** Interior page hero: full-bleed photograph with a cinematic grade, text set low. */
export function PageHero({
  eyebrow,
  title,
  description,
  photo,
  children,
  className,
}: {
  eyebrow: string
  title: React.ReactNode
  description?: React.ReactNode
  photo: PhotoKey
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("relative isolate flex min-h-[72svh] flex-col overflow-hidden bg-[#08130e] text-white sm:min-h-[78svh]", className)}>
      <Photo id={photo} priority className="absolute inset-0 -z-10" showLabel={false} />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(6_14_10/0.6)_0%,rgb(6_14_10/0.25)_40%,rgb(6_14_10/0.92)_100%)]" />
      <div className="container-x flex flex-1 flex-col justify-end pt-36 pb-14 sm:pb-20">
        <div className="animate-rise-y max-w-4xl space-y-7">
          <Eyebrow className="text-gold">{eyebrow}</Eyebrow>
          <h1 className="type-display text-[clamp(2.6rem,1.4rem+4.6vw,5.5rem)]">{title}</h1>
          {description && <p className="type-lede max-w-2xl text-white/70">{description}</p>}
          {children}
        </div>
      </div>
    </section>
  )
}
