import { jsonLd } from "@/lib/seo"

/** Structured data for search, answer and generative engines. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
}
