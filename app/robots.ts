import type { MetadataRoute } from "next"
import { site } from "@/lib/site"

const disallow = ["/admin", "/api/"]

/**
 * AI search and assistant crawlers, named explicitly so they stay welcome even if
 * the wildcard rule is tightened later. Being crawlable by these is what lets
 * ChatGPT, Claude, Perplexity, Gemini and Copilot cite the movement (GEO).
 */
const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
  "Meta-ExternalAgent",
  "MistralAI-User",
  "DuckAssistBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: aiCrawlers, allow: ["/", "/llms.txt", "/llms-full.txt"], disallow },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  }
}
