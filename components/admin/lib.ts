"use client"

import { ConvexError } from "convex/values"
import { useCallback, useEffect, useRef } from "react"
import { toast } from "sonner"
import { refreshPublicSite } from "@/app/admin/actions"

/** A user-facing message for any error thrown by Convex or Better Auth. */
export function errorMessage(e: unknown): string {
  if (e instanceof ConvexError) return typeof e.data === "string" ? e.data : "That didn't work."
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") {
    // Convex wraps server errors; never surface stack traces or internals.
    if (/Server Error|Uncaught|Request ID/i.test(e.message)) return "Something went wrong. Please try again."
    return e.message
  }
  return "Something went wrong. Please try again."
}

let pending: ReturnType<typeof setTimeout> | null = null
/** Expire the public site's cache shortly after edits (batched, so rapid saves cost one refresh). */
export function schedulePublicRefresh() {
  if (pending) clearTimeout(pending)
  pending = setTimeout(() => {
    pending = null
    refreshPublicSite().catch(() => toast.error("Saved, but the live site couldn't be refreshed. It will update within 5 minutes."))
  }, 800)
}

/**
 * Runs a write, shows a toast, refreshes the public site. Returns the result or undefined on error.
 * `publish: false` skips the site refresh (for writes that don't affect public pages).
 */
export function useRun() {
  return useCallback(
    async <T,>(fn: () => Promise<T>, opts: { success?: string; publish?: boolean } = {}): Promise<T | undefined> => {
      try {
        const out = await fn()
        if (opts.success) toast.success(opts.success)
        if (opts.publish !== false) schedulePublicRefresh()
        return out
      } catch (e) {
        toast.error(errorMessage(e))
        return undefined
      }
    },
    []
  )
}

/** Warn before leaving the page with unsaved edits. */
export function useUnsavedGuard(dirty: boolean) {
  const ref = useRef(dirty)
  useEffect(() => {
    ref.current = dirty
  }, [dirty])
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (ref.current) e.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [])
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
export function timeAgo(ms: number) {
  const diff = (ms - Date.now()) / 1000
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ]
  for (const [u, s] of units) if (Math.abs(diff) >= s) return rtf.format(Math.round(diff / s), u)
  return "just now"
}

export { slugify } from "@/convex/lib/slug"

/** Only allow same-site dashboard paths as post-login destinations (no open redirects). */
export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.includes("\\")) return "/admin"
  try {
    const u = new URL(next, "https://x.invalid")
    return u.origin === "https://x.invalid" && u.pathname.startsWith("/admin") ? u.pathname + u.search : "/admin"
  } catch {
    return "/admin"
  }
}

/** "YYYY-MM-DD" <-> local Date, without timezone shifts. */
export const isoToDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d) : undefined
}
export const dateToIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
