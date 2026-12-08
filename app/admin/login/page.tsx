import type { Metadata } from "next"
import { Suspense } from "react"
import { LoginForm } from "@/components/admin/login-form"
import { FullScreenLoader } from "@/components/admin/auth-gate"

export const metadata: Metadata = { title: "Sign in" }

export default function LoginPage() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <LoginForm />
    </Suspense>
  )
}
