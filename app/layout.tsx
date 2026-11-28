import type { Metadata, Viewport } from "next"
import { Fraunces, Geist } from "next/font/google"
import { ThemeProvider } from "@/components/site/theme-provider"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { FloatingActions } from "@/components/site/floating-actions"
import { RevealScript } from "@/components/motion/reveal"
import { jsonLd, ogImage, organizationJsonLd } from "@/lib/seo"
import { keywords, site } from "@/lib/site"
import "./globals.css"

const sans = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
})

const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  // No extra variable axes: opsz alone doubles the preloaded font bytes.
  display: "swap",
})

const defaultTitle = `${site.name} | Choose right in ${site.electionYear}`

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: defaultTitle,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "politics",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    locale: site.locale,
    title: defaultTitle,
    description: site.description,
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: site.description,
    images: [ogImage.url],
  },
  appleWebApp: { capable: true, title: site.shortName, statusBarStyle: "black-translucent" },
  other: { "geo.region": "NG-EN", "geo.placename": "Enugu" },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf5" },
    { media: "(prefers-color-scheme: dark)", color: "#07160f" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${sans.variable} ${display.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <RevealScript />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationJsonLd)} />
        <a
          href="#main"
          className="sr-only z-[60] rounded-full bg-gold px-5 py-3 font-bold text-gold-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
        >
          Skip to content
        </a>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} themes={["light", "dark"]}>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
            {children}
          </main>
          <SiteFooter />
          <FloatingActions />
        </ThemeProvider>
      </body>
    </html>
  )
}
