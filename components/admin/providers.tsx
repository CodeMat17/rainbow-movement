"use client"

import { ConvexReactClient } from "convex/react"
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react"
import { Toaster } from "@/components/ui/sonner"
import { authClient } from "@/lib/auth-client"

const url = process.env.NEXT_PUBLIC_CONVEX_URL
const convex = url ? new ConvexReactClient(url) : null

export function AdminProviders({ children }: { children: React.ReactNode }) {
  if (!convex) {
    return (
      <div className="grid min-h-svh place-items-center p-8 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-2xl">Dashboard not configured</h1>
          <p className="text-muted-foreground">
            Set <code>NEXT_PUBLIC_CONVEX_URL</code> and <code>NEXT_PUBLIC_CONVEX_SITE_URL</code>, then restart the app.
          </p>
        </div>
      </div>
    )
  }
  return (
    <ConvexBetterAuthProvider client={convex} authClient={authClient}>
      {children}
      <Toaster position="bottom-right" richColors closeButton />
    </ConvexBetterAuthProvider>
  )
}
