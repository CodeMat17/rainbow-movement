import type { Metadata } from "next"
import { keywords as siteKeywords, site, zones } from "@/lib/site"
import type { SiteContent } from "@/lib/cms-types"

/** Static 1200×630 JPG share card (~58 KB) in public/, used by every page. */
export const ogImage = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: `${site.name}: ${site.tagline}`,
}

/**
 * Per-page metadata with a canonical URL and matching Open Graph / Twitter tags.
 * Next.js replaces (not merges) a parent's `openGraph` object, so every page
 * restates the shared fields here, including the share image.
 */
export function pageMetadata({
  title,
  description,
  path,
  keywords = [],
  type = "website",
  publishedTime,
  section,
}: {
  title: string
  description: string
  path: string
  keywords?: string[]
  type?: "website" | "article"
  publishedTime?: string
  section?: string
}): Metadata {
  const fullTitle = `${title} | ${site.shortName}`
  return {
    title,
    description,
    keywords: [...keywords, ...siteKeywords],
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: site.name,
      locale: site.locale,
      title: fullTitle,
      description,
      images: [ogImage],
      ...(type === "article" && { publishedTime, section, authors: [site.name] }),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [ogImage.url] },
  }
}

export const absoluteUrl = (path = "/") => new URL(path, site.url).toString()

/** Serialise JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") }
}

export const organizationId = absoluteUrl("/#organization")
export const websiteId = absoluteUrl("/#website")

/**
 * WebPage + BreadcrumbList for a top-level page. Ties the page into the site's
 * entity graph (publisher, website, topic) so search and answer engines can
 * attribute what they quote to the movement.
 */
export function webPageJsonLd({
  name,
  description,
  path,
  type = "WebPage",
  extra = [],
}: {
  name: string
  description: string
  path: string
  type?: "WebPage" | "AboutPage" | "CollectionPage" | "ContactPage"
  extra?: object[]
}) {
  const url = absoluteUrl(path)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": type,
        "@id": `${url}#webpage`,
        url,
        name,
        description,
        inLanguage: "en-NG",
        isPartOf: { "@id": websiteId },
        about: { "@id": organizationId },
        publisher: { "@id": organizationId },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl(ogImage.url) },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
      ...extra,
    ],
  }
}

export const organizationJsonLd = ({ leaders, settings }: Pick<SiteContent, "leaders" | "settings">) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": organizationId,
      name: site.name,
      alternateName: site.shortName,
      url: site.url,
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon-512.png"), width: 512, height: 512 },
      image: absoluteUrl(ogImage.url),
      description: settings.description,
      slogan: settings.tagline,
      areaServed: [
        { "@type": "State", name: "Enugu State", containedInPlace: { "@type": "Country", name: "Nigeria" } },
        ...zones.map((z) => ({ "@type": "AdministrativeArea", name: `${z.name} Senatorial District` })),
      ],
      knowsAbout: ["2027 Nigerian general elections", "Enugu State politics", "Candidate assessment", "Voter education"],
      contactPoint: leaders
        .filter((l) => l.whatsapp)
        .map((l) => ({
          "@type": "ContactPoint",
          contactType: l.role,
          name: l.name,
          telephone: `+${l.whatsapp}`,
          areaServed: "NG",
          availableLanguage: ["English", "Igbo"],
        })),
      member: leaders.map((l) => ({ "@type": "OrganizationRole", roleName: l.role, member: { "@type": "Person", name: l.name } })),
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: site.url,
      name: site.name,
      alternateName: site.shortName,
      description: site.description,
      inLanguage: "en-NG",
      publisher: { "@id": organizationId },
    },
  ],
})
