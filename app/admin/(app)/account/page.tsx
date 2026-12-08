"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2Icon, CopyIcon, KeyRoundIcon, DownloadIcon, Loader2Icon, MonitorSmartphoneIcon, PartyPopperIcon, ShieldCheckIcon, ShieldOffIcon } from "lucide-react"
import QRCode from "qrcode"
import { toast } from "sonner"
import { useStaff } from "@/components/admin/auth-gate"
import { roleLabel } from "@/components/admin/roles"
import { timeAgo } from "@/components/admin/lib"
import { PageHeader, Panel, TextField } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { authClient } from "@/lib/auth-client"

const authError = (e: { message?: string; status?: number } | null | undefined, fallback: string) =>
  e?.status === 429 ? "Too many attempts. Please wait a few minutes." : e?.message || fallback

export default function AccountPage() {
  const me = useStaff()
  return (
    <>
      <PageHeader title="My account" description={`${me.email} · ${roleLabel[me.role]}`} />
      {me.mustChangePassword ? (
        <>
          <div className="mb-6 flex gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-5">
            <KeyRoundIcon className="mt-0.5 size-5 shrink-0 text-accent-foreground" />
            <div>
              <p className="font-semibold">Welcome! Set your own password to continue</p>
              <p className="text-sm text-muted-foreground">
                You signed in with a temporary password from a super admin. Replace it now: the rest of the dashboard unlocks once you do
                {me.tempPasswordExpiresAt ? `, and the temporary password stops working ${new Date(me.tempPasswordExpiresAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}.
              </p>
            </div>
          </div>
          <div className="max-w-xl">
            <ChangePassword temporary />
          </div>
        </>
      ) : (
        <>
          <Suspense>
            <Welcome />
          </Suspense>
          <div className="grid gap-6 lg:grid-cols-2">
            <TwoFactor enabled={me.twoFactorEnabled} />
            <ChangePassword />
            <Sessions />
          </div>
        </>
      )}
    </>
  )
}

function Welcome() {
  const welcome = useSearchParams().get("welcome")
  if (!welcome) return null
  return (
    <div className="mb-6 flex gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <PartyPopperIcon className="mt-0.5 size-5 shrink-0 text-primary" />
      <div>
        <p className="font-semibold">Welcome to the dashboard!</p>
        <p className="text-sm text-muted-foreground">Before anything else, turn on two-factor authentication below. It keeps the website safe even if your password leaks.</p>
      </div>
    </div>
  )
}

function TwoFactor({ enabled }: { enabled: boolean }) {
  const [step, setStep] = useState<"idle" | "password" | "scan" | "disable">("idle")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [qr, setQr] = useState("")
  const [secret, setSecret] = useState("")
  const [backup, setBackup] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const close = () => {
    setStep("idle")
    setPassword("")
    setCode("")
    setQr("")
    setSecret("")
  }

  async function start() {
    setBusy(true)
    const { data, error } = await authClient.twoFactor.enable({ password })
    setBusy(false)
    if (error || !data || !("totpURI" in data)) return toast.error(authError(error, "Incorrect password."))
    setSecret(new URL(data.totpURI).searchParams.get("secret") ?? "")
    setQr(await QRCode.toDataURL(data.totpURI, { margin: 1, width: 220, errorCorrectionLevel: "M" }))
    setBackup(data.backupCodes)
    setPassword("")
    setStep("scan")
  }

  async function confirm() {
    setBusy(true)
    const { error } = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s+/g, "") })
    setBusy(false)
    if (error) return toast.error(authError(error, "That code isn't valid. Check your phone's clock and try again."))
    toast.success("Two-factor authentication is on")
    close()
  }

  async function disable() {
    setBusy(true)
    const { error } = await authClient.twoFactor.disable({ password })
    setBusy(false)
    if (error) return toast.error(authError(error, "Incorrect password."))
    toast.success("Two-factor authentication turned off")
    close()
  }

  const downloadBackup = () => {
    const blob = new Blob([`Rainbow Movement CMS backup codes\nEach code works once.\n\n${backup.join("\n")}\n`], { type: "text/plain" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "rainbow-cms-backup-codes.txt"
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <Panel
      title="Two-factor authentication"
      description="A code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…) is required at every sign-in."
      className="lg:col-span-2"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {enabled ? <ShieldCheckIcon className="size-6 text-primary" /> : <ShieldOffIcon className="size-6 text-muted-foreground" />}
          <div>
            <p className="font-semibold">{enabled ? "On" : "Off"}</p>
            <p className="text-sm text-muted-foreground">{enabled ? "Your account is protected by a second factor." : "Your account is protected by your password only."}</p>
          </div>
        </div>
        {enabled ? (
          <Button variant="outline" onClick={() => setStep("disable")}>Turn off</Button>
        ) : (
          <Button onClick={() => setStep("password")}>Turn on</Button>
        )}
      </div>

      <Dialog open={step !== "idle"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-md">
          {step === "password" || step === "disable" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (step === "password") start()
                else disable()
              }}
              className="grid gap-4"
            >
              <DialogHeader>
                <DialogTitle>{step === "password" ? "Turn on two-factor" : "Turn off two-factor"}</DialogTitle>
                <DialogDescription>Confirm your password to continue.</DialogDescription>
              </DialogHeader>
              <TextField label="Password" type="password" value={password} onChange={setPassword} inputProps={{ autoComplete: "current-password", autoFocus: true }} />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
                <Button type="submit" variant={step === "disable" ? "destructive" : "default"} disabled={busy || !password}>
                  {busy && <Loader2Icon className="animate-spin" />} Continue
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="grid gap-4">
              <DialogHeader>
                <DialogTitle>Scan with your authenticator app</DialogTitle>
                <DialogDescription>Then enter the 6-digit code it shows.</DialogDescription>
              </DialogHeader>
              {qr && (
                // eslint-disable-next-line @next/next/no-img-element -- locally generated data URL
                <img src={qr} alt="QR code for your authenticator app" width={220} height={220} className="mx-auto rounded-lg bg-white p-2" />
              )}
              <p className="text-center text-xs text-muted-foreground">
                Can&apos;t scan? Enter this key: <code className="font-mono break-all text-foreground select-all">{secret}</code>
              </p>
              <div className="rounded-xl border bg-muted/40 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold">Backup codes</p>
                  <div className="flex gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label="Copy backup codes" onClick={() => navigator.clipboard.writeText(backup.join("\n")).then(() => toast.success("Copied"))}>
                      <CopyIcon />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Download backup codes" onClick={downloadBackup}>
                      <DownloadIcon />
                    </Button>
                  </div>
                </div>
                <p className="mb-2 text-xs text-muted-foreground">Save these somewhere safe. Each works once if you lose your phone.</p>
                <div className="grid grid-cols-2 gap-1 font-mono text-xs">{backup.map((b) => <span key={b}>{b}</span>)}</div>
              </div>
              <TextField label="6-digit code" value={code} onChange={setCode} inputProps={{ inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6 }} />
              <DialogFooter>
                <Button variant="ghost" onClick={close}>Cancel</Button>
                <Button onClick={confirm} disabled={busy || code.replace(/\s/g, "").length !== 6}>
                  {busy && <Loader2Icon className="animate-spin" />} Verify & turn on
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  )
}

function ChangePassword({ temporary = false }: { temporary?: boolean }) {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const valid = next.length >= 12 && next === confirm && current.length > 0 && next !== current

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true })
    setBusy(false)
    if (error) return toast.error(authError(error, "Couldn't change your password."))
    toast.success(temporary ? "Password set. Next, turn on two-factor authentication." : "Password changed. Other devices were signed out.")
    if (temporary) router.replace("/admin/account?welcome=1")
    setCurrent("")
    setNext("")
    setConfirm("")
  }

  return (
    <Panel title={temporary ? "Choose your password" : "Password"} description="At least 12 characters. Changing it signs out your other devices.">
      <form onSubmit={submit} className="space-y-4">
        <TextField label={temporary ? "Temporary password" : "Current password"} type="password" value={current} onChange={setCurrent} inputProps={{ autoComplete: "current-password" }} />
        <TextField label="New password" type="password" value={next} onChange={setNext} inputProps={{ autoComplete: "new-password", maxLength: 128 }} hint={next && next.length < 12 ? "Use at least 12 characters." : next && next === current ? "Choose a different password from the current one." : undefined} />
        <TextField label="Confirm new password" type="password" value={confirm} onChange={setConfirm} inputProps={{ autoComplete: "new-password", maxLength: 128 }} hint={confirm && confirm !== next ? "Passwords don't match." : undefined} />
        <Button type="submit" disabled={busy || !valid}>
          {busy && <Loader2Icon className="animate-spin" />} Change password
        </Button>
      </form>
    </Panel>
  )
}

type SessionRow = { id: string; token: string; userAgent?: string | null; ipAddress?: string | null; createdAt: Date | string; updatedAt: Date | string }

function describeAgent(ua?: string | null) {
  if (!ua) return "Unknown device"
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser"
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : ""
  return os ? `${browser} on ${os}` : browser
}

function Sessions() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [list, me] = await Promise.all([authClient.listSessions(), authClient.getSession()])
    setSessions((list.data as SessionRow[] | null) ?? [])
    setCurrent(me.data?.session.token ?? null)
  }, [])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of an external resource
    load()
  }, [load])

  return (
    <Panel
      title="Where you're signed in"
      description="Sign out any device you don't recognise."
      actions={
        sessions && sessions.length > 1 && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              const { error } = await authClient.revokeOtherSessions()
              setBusy(false)
              if (error) toast.error(authError(error, "Couldn't sign out other devices."))
              else toast.success("Signed out everywhere else")
              load()
            }}
          >
            Sign out others
          </Button>
        )
      }
    >
      {!sessions ? (
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-3">
              <MonitorSmartphoneIcon className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {describeAgent(s.userAgent)} {s.token === current && <Badge className="ml-1 rounded-full"><CheckCircle2Icon /> This device</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {s.ipAddress ? `${s.ipAddress} · ` : ""}Active {timeAgo(new Date(s.updatedAt).getTime())}
                </p>
              </div>
              {s.token !== current && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    const { error } = await authClient.revokeSession({ token: s.token })
                    if (error) toast.error(authError(error, "Couldn't sign that device out."))
                    load()
                  }}
                >
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
