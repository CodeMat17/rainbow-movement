"use server"

import { updateTag } from "next/cache"
import { api } from "@/convex/_generated/api"
import { fetchAuthQuery } from "@/lib/auth-server"
import { CMS_TAG } from "@/lib/cms"

/**
 * Expires the public site's cached content so edits show up on the next visit.
 * Server Actions are POST-only with an Origin check (CSRF-safe); we additionally
 * require an active staff session, verified by Convex, before touching the cache.
 */
export async function refreshPublicSite() {
  const me = await fetchAuthQuery(api.staff.me, {}).catch(() => null)
  if (!me || !me.access) throw new Error("Unauthorized")
  updateTag(CMS_TAG)
}
