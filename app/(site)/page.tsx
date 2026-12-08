import type { Metadata } from "next"
import { HomeHero } from "@/components/sections/home-hero"
import { ElectionCountdown } from "@/components/sections/election-countdown"
import {
  FinalCta,
  HowItWorks,
  LeadershipPreview,
  LgaMarquee,
  Manifesto,
  OpenToAll,
  Pillars,
  Requirements,
  WhyNow,
} from "@/components/sections/home-sections"
import { FaqSection } from "@/components/sections/faq"

export const metadata: Metadata = {
  alternates: { canonical: "/" },
}

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <ElectionCountdown />
      <Manifesto />
      <LgaMarquee />
      <WhyNow />
      <Pillars />
      <HowItWorks />
      <OpenToAll />
      <Requirements />
      <LeadershipPreview />
      <FaqSection />
      <FinalCta />
    </>
  )
}
