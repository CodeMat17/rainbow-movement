import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { FloatingActions } from "@/components/site/floating-actions"
import { SiteDataProvider } from "@/components/site/site-data"
import { RevealScript } from "@/components/motion/reveal"
import { getSiteContent } from "@/lib/cms"
import { jsonLd, organizationJsonLd } from "@/lib/seo"

/** Re-render public pages at most every 5 minutes (dashboard saves refresh them sooner). Keep in sync with CMS_REVALIDATE. */
export const revalidate = 300

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const content = await getSiteContent()
  return (
    <SiteDataProvider
      value={{
        leaders: content.leaders,
        requirements: content.settings.requirements,
        elections: content.settings.elections,
      }}
    >
      <RevealScript />
      {/* Plain-text briefing for LLMs and generative search (llmstxt.org); React hoists this into <head>. */}
      <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-readable summary" />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationJsonLd(content))} />
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-gold px-5 py-3 font-bold text-gold-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <SiteFooter />
      <FloatingActions />
    </SiteDataProvider>
  )
}
