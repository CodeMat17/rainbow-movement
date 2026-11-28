import { Reveal } from "@/components/motion/reveal"
import { cn } from "@/lib/utils"

export function Eyebrow({
  children,
  index,
  className,
}: {
  children: React.ReactNode
  index?: string
  className?: string
}) {
  return (
    <span className={cn("type-kicker inline-flex items-center gap-3 text-primary", className)}>
      {index && <span className="tabular-nums">{index}</span>}
      <span className="h-px w-8 bg-current opacity-40" aria-hidden />
      {children}
    </span>
  )
}

export function SectionHeading({
  eyebrow,
  index,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string
  index?: string
  title: React.ReactNode
  description?: React.ReactNode
  align?: "left" | "center"
  className?: string
}) {
  return (
    <Reveal
      className={cn(
        "flex max-w-3xl flex-col gap-6",
        align === "center" && "mx-auto items-center text-center",
        className
      )}
    >
      {eyebrow && <Eyebrow index={index}>{eyebrow}</Eyebrow>}
      <h2 className="type-headline">{title}</h2>
      {description && <p className="type-lede max-w-2xl text-pretty text-muted-foreground">{description}</p>}
    </Reveal>
  )
}
