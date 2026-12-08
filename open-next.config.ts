import { defineCloudflareConfig } from "@opennextjs/cloudflare"
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache"
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache"
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache"
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue"

/**
 * Pages are prerendered and cached, but CMS edits must be able to refresh them:
 * - R2 stores rendered pages and "use cache" entries (fronted by the Workers Cache API),
 * - D1 records tag invalidations, so the dashboard's updateTag("cms") takes effect everywhere,
 * - the memory queue handles background (stale-while-revalidate) regeneration.
 * Bindings are declared in wrangler.jsonc.
 */
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  tagCache: d1NextTagCache,
  queue: memoryQueue,
})
