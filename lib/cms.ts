import "server-only"
import { cache } from "react"
import { unstable_cache } from "next/cache"
import { ConvexHttpClient } from "convex/browser"
import { api } from "@/convex/_generated/api"
import { defaultContent, defaultPosts } from "@/lib/cms-defaults"
import type { PostFull, SiteContent } from "@/lib/cms-types"

/** Every public page's data is tagged with this; the dashboard expires it after each save. */
export const CMS_TAG = "cms"

/** Seconds before cached content is refreshed even without a dashboard save. */
export const CMS_REVALIDATE = 300

function client() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL
  return url ? new ConvexHttpClient(url) : null
}

/*
 * Cached with unstable_cache rather than "use cache": Cache Components hang when a
 * page is re-rendered inside a Cloudflare Worker (OpenNext doesn't fully support them
 * yet), which took the whole public site down after the first dashboard save.
 * React's cache() dedupes calls within one render.
 */

/**
 * All public content in one cached read. Pages stay statically prerendered;
 * edits in the dashboard invalidate the tag, and a 5-minute revalidate is the safety net.
 * If Convex is unreachable (e.g. during a build without env vars) the built-in copy is used.
 */
export const getSiteContent = cache(
  unstable_cache(
    async (): Promise<SiteContent> => {
      try {
        const c = client()
        if (!c) return defaultContent
        return (await c.query(api.public.site, {})) ?? defaultContent
      } catch (err) {
        console.error("[cms] falling back to built-in content:", err)
        return defaultContent
      }
    },
    ["cms-site"],
    { tags: [CMS_TAG], revalidate: CMS_REVALIDATE }
  )
)

export const getPost = cache(
  (slug: string): Promise<PostFull | null> =>
    unstable_cache(
      async (): Promise<PostFull | null> => {
        try {
          const c = client()
          if (c) {
            const { seeded, post } = await c.query(api.public.post, { slug })
            if (seeded) return post
          }
        } catch (err) {
          console.error("[cms] falling back to built-in post:", err)
        }
        return defaultPosts.find((p) => p.slug === slug) ?? null
      },
      ["cms-post", slug],
      { tags: [CMS_TAG, `post:${slug}`], revalidate: CMS_REVALIDATE }
    )()
)
