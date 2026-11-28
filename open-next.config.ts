import { defineCloudflareConfig } from "@opennextjs/cloudflare"
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache"

// Prerendered pages are served from Workers static assets — no R2/KV needed.
// Switch to the R2 incremental cache if you later add ISR / revalidation.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
})
