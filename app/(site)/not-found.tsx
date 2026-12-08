import Link from "next/link"
import { buttonClass } from "@/components/ui/button-variants"

export default function NotFound() {
  return (
    <section className="container-x flex flex-1 flex-col items-center justify-center gap-6 pt-40 pb-28 text-center">
      <p className="text-rainbow font-display text-[clamp(6rem,4rem+10vw,11rem)] leading-none font-medium tracking-[-0.05em]">404</p>
      <h1 className="type-headline">This page isn&apos;t on the ballot.</h1>
      <p className="max-w-md text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className={buttonClass({ className: "h-12 rounded-full px-6 font-bold" })}>
        Back home
      </Link>
    </section>
  )
}
