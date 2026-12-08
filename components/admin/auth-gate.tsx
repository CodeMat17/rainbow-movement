"use client"

import { createContext, use, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { ShieldAlertIcon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { FunctionReturnType } from "convex/server"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

type Me = Extract<NonNullable<FunctionReturnType<typeof api.staff.me>>, { access: true }>

const StaffContext = createContext<Me | null>(null)

export function useStaff() {
  const me = use(StaffContext)
  if (!me) throw new Error("useStaff must be used inside <AuthGate>")
  return me
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const me = useQuery(api.staff.me, isAuthenticated ? {} : "skip")
  const touch = useMutation(api.staff.touch)
  const router = useRouter()
  const pathname = usePathname()

  const signedOut = !isLoading && (!isAuthenticated || me === null)
  useEffect(() => {
    if (signedOut) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`)
  }, [signedOut, router, pathname])

  const active = me && me.access
  useEffect(() => {
    if (active) touch().catch(() => {})
  }, [active, touch])

  // Someone on a temporary password has to replace it before using the dashboard.
  const mustChange = !!me && me.access && me.mustChangePassword && pathname !== "/admin/account"
  useEffect(() => {
    if (mustChange) router.replace("/admin/account")
  }, [mustChange, router])
  if (mustChange) return <FullScreenLoader />

  if (isLoading || signedOut || me === undefined || me === null) return <FullScreenLoader />

  if (!me.access) {
    return (
      <div className="grid min-h-svh place-items-center bg-muted/40 p-6">
        <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 text-center shadow-sm">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlertIcon className="size-6" />
          </span>
          <div className="space-y-2">
            <h1 className="text-2xl">No dashboard access</h1>
            <p className="text-sm text-muted-foreground">
              {me.email} is signed in but isn&apos;t an active team member. Ask a super admin to add or re-enable you.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-10 w-full"
            onClick={async () => {
              await authClient.signOut()
              router.replace("/admin/login")
            }}
          >
            Sign out
          </Button>
        </div>
      </div>
    )
  }

  return <StaffContext value={me}>{children}</StaffContext>
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-svh place-items-center" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <span className="bg-rainbow size-10 animate-spin rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-4px),#000_calc(100%-3px))]" />
        <span className="text-sm text-muted-foreground">Loading dashboard…</span>
      </div>
    </div>
  )
}
