import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { ConvexHttpClient } from "convex/browser"
import { api } from "@/convex/_generated/api"
import { defaultContent, defaultPosts } from "@/lib/cms-defaults"
import type { PostFull, SiteContent } from "@/lib/cms-types"

/** Every public page is tagged with this; the dashboard expires it after each save. */
export const CMS_TAG = "cms"

function client() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL
  return url ? new ConvexHttpClient(url) : null
}

/**
 * All public content in one cached read. Pages stay statically prerendered;
 * edits in the dashboard invalidate the tag, and a 5-minute revalidate is the safety net.
 * If Convex is unreachable (e.g. during a build without env vars) the built-in copy is used.
 */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache"
  cacheTag(CMS_TAG)
  cacheLife({ stale: 60, revalidate: 300, expire: 60 * 60 * 24 * 30 })
  try {
    const c = client()
    if (!c) return defaultContent
    return (await c.query(api.public.site, {})) ?? defaultContent
  } catch (err) {
    console.error("[cms] falling back to built-in content:", err)
    return defaultContent
  }
}

export async function getPost(slug: string): Promise<PostFull | null> {
  "use cache"
  cacheTag(CMS_TAG, `post:${slug}`)
  cacheLife({ stale: 60, revalidate: 300, expire: 60 * 60 * 24 * 30 })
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
}
