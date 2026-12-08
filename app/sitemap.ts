import type { MetadataRoute } from "next"
import { getSiteContent } from "@/lib/cms"
import { absoluteUrl } from "@/lib/seo"

export const revalidate = 300

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { posts } = await getSiteContent()
  const latest = posts.map((p) => p.date).sort().at(-1)

  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/candidates", priority: 0.9, changeFrequency: "weekly" },
    { path: "/join", priority: 0.9, changeFrequency: "monthly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/news", priority: 0.8, changeFrequency: "weekly" },
    { path: "/structure", priority: 0.7, changeFrequency: "monthly" },
  ]

  return [
    ...pages.map((p) => ({
      url: absoluteUrl(p.path),
      lastModified: latest,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...posts.map((p) => ({
      url: absoluteUrl(`/news/${p.slug}`),
      lastModified: p.date,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ]
}
