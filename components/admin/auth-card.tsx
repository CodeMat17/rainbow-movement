import Image from "next/image"

/** Split-screen frame for the sign-in and invitation pages. */
export function AuthCard({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-emerald-deep text-emerald-deep-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -top-40 -right-40 size-[40rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--gold)_18%,transparent),transparent)]" aria-hidden />
        <div className="relative flex items-center gap-3">
          <span className="relative size-11 overflow-hidden rounded-full bg-white">
            <Image src="/logo.webp" alt="" width={88} height={88} className="size-full object-contain" priority />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[0.65rem] font-bold tracking-[0.24em] text-white/55 uppercase">Enugu State</span>
            <span className="font-bold">Rainbow Movement</span>
          </span>
        </div>
        <div className="relative space-y-5">
          <p className="type-kicker text-gold">Content dashboard</p>
          <p className="font-display text-5xl leading-[1.05] tracking-[-0.03em]">
            Tell Ndi Enugu <em className="text-gold-gradient pr-[0.06em]">the truth</em>, beautifully.
          </p>
          <p className="max-w-md text-white/60">
            Publish news, scorecards, events and photos to the movement&apos;s website. Access is by invitation only.
          </p>
        </div>
        <div className="bg-rainbow relative h-[3px] w-24 rounded-full" aria-hidden />
      </div>
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl tracking-[-0.03em]">{title}</h1>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
