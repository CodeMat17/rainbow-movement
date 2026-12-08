"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useConvexAuth } from "convex/react"
import { KeyRoundIcon, Loader2Icon } from "lucide-react"
import { AuthCard } from "@/components/admin/auth-card"
import { TextField } from "@/components/admin/ui"
import { safeNext } from "@/components/admin/lib"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { authClient } from "@/lib/auth-client"

export function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeNext(params.get("next"))
  const { isAuthenticated } = useConvexAuth()

  const [step, setStep] = useState<"password" | "totp" | "backup">("password")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [trust, setTrust] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated) router.replace(next)
  }, [isAuthenticated, next, router])

  async function signIn(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { data, error } = await authClient.signIn.email({ email: email.trim(), password })
    setBusy(false)
    if (error) {
      setPassword("")
      setError(
        error.status === 429
          ? error.message || "Too many attempts. Please wait and try again."
          : error.status === 403 && /pwned|breach/i.test(error.message ?? "")
            ? error.message!
            : "Incorrect email or password."
      )
      return
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setStep("totp")
      return
    }
    router.replace(next)
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const clean = code.replace(/\s+/g, "")
    const res =
      step === "totp"
        ? await authClient.twoFactor.verifyTotp({ code: clean, trustDevice: trust })
        : await authClient.twoFactor.verifyBackupCode({ code: clean, trustDevice: trust })
    setBusy(false)
    if (res.error) {
      setCode("")
      setError(res.error.status === 429 ? "Too many attempts. Please wait a few minutes." : "That code isn't valid.")
      return
    }
    router.replace(next)
  }

  if (step !== "password") {
    return (
      <AuthCard
        title="Two-factor check"
        description={
          step === "totp"
            ? "Enter the 6-digit code from your authenticator app."
            : "Enter one of the backup codes you saved when you turned on two-factor."
        }
      >
        <form onSubmit={verify} className="space-y-5" noValidate>
          <TextField
            label={step === "totp" ? "Authentication code" : "Backup code"}
            value={code}
            onChange={setCode}
            inputProps={{
              autoComplete: "one-time-code",
              inputMode: step === "totp" ? "numeric" : "text",
              autoFocus: true,
              maxLength: step === "totp" ? 6 : 24,
              pattern: step === "totp" ? "[0-9]*" : undefined,
            }}
          />
          <label className="flex items-center gap-2.5 text-sm">
            <Checkbox checked={trust} onCheckedChange={(v) => setTrust(Boolean(v))} />
            Trust this device for 30 days
          </label>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" className="h-11 w-full" disabled={busy || code.length < 6}>
            {busy && <Loader2Icon className="animate-spin" />} Verify
          </Button>
          <button
            type="button"
            className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => {
              setStep(step === "totp" ? "backup" : "totp")
              setCode("")
              setError(null)
            }}
          >
            {step === "totp" ? "Use a backup code instead" : "Use my authenticator app"}
          </button>
        </form>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Sign in" description="Welcome back. Sign in to manage the website.">
      <form onSubmit={signIn} className="space-y-5" noValidate>
        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          inputProps={{ autoComplete: "username", autoFocus: true, maxLength: 254, spellCheck: false }}
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          inputProps={{ autoComplete: "current-password", maxLength: 128 }}
        />
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        <Button type="submit" className="h-11 w-full" disabled={busy || !email || !password}>
          {busy ? <Loader2Icon className="animate-spin" /> : <KeyRoundIcon />} Sign in
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Forgot your password or lost your authenticator? Ask a dashboard admin to reset your access.
        </p>
      </form>
    </AuthCard>
  )
}
