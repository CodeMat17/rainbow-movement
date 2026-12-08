"use client"

import { useState } from "react"
import { useAction, useMutation, useQuery } from "convex/react"
import { CheckIcon, CopyIcon, KeyRoundIcon, Loader2Icon, MoreHorizontalIcon, ShieldIcon, Trash2Icon, UserPlusIcon, UserXIcon } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { useStaff } from "@/components/admin/auth-gate"
import { atLeast, roleInfo, roleLabel, type Role } from "@/components/admin/roles"
import { timeAgo, useRun } from "@/components/admin/lib"
import { EmptyState, ListSkeleton, PageHeader, TextField } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

const ROLES: Role[] = ["editor", "admin", "superadmin"]
const MAX_SUPER_ADMINS = 3

type Credentials = { email: string; password: string; expiresAt: number }

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })

export default function TeamPage() {
  const me = useStaff()
  if (!atLeast(me.role, "superadmin")) {
    return <EmptyState icon={ShieldIcon} title="Super admins only" description="Only super admins can add, change or remove team members." />
  }
  return <Team />
}

function Team() {
  const me = useStaff()
  const team = useQuery(api.staff.list)
  const updateRole = useMutation(api.staff.updateRole)
  const setDisabled = useMutation(api.staff.setDisabled)
  const remove = useMutation(api.staff.remove)
  const resetPassword = useAction(api.staff.resetPassword)
  const run = useRun()
  const [now] = useState(() => Date.now())
  const [adding, setAdding] = useState(false)
  const [creds, setCreds] = useState<Credentials | null>(null)
  const [confirmReset, setConfirmReset] = useState<{ id: Id<"staff">; email: string } | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<{ id: Id<"staff">; name: string } | null>(null)
  const superSeatsFull = (team ?? []).filter((t) => t.role === "superadmin").length >= MAX_SUPER_ADMINS

  return (
    <>
      <PageHeader
        title="Team"
        description="There is no public sign-up. Add a member by email and give them the temporary password; they choose their own at first sign-in."
        actions={<Button className="h-9 px-3.5" onClick={() => setAdding(true)}><UserPlusIcon /> Add member</Button>}
      />
      {team === undefined ? (
        <ListSkeleton />
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {team.map((t) => {
            const self = t._id === me._id
            const tempExpired = t.mustChangePassword && (t.tempPasswordExpiresAt ?? 0) < now
            return (
              <li key={t._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold", t.status === "active" ? "bg-emerald-deep text-gold" : "bg-muted text-muted-foreground")}>
                  {t.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {t.name} {self && <span className="text-xs font-normal text-muted-foreground">(you)</span>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{t.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant={t.role === "editor" ? "secondary" : "default"} className={cn("rounded-full", t.role === "superadmin" && "bg-gold text-emerald-deep")}>{roleLabel[t.role]}</Badge>
                  {t.status === "pending" && <Badge variant="outline" className="rounded-full border-destructive/40 text-destructive">Setup incomplete</Badge>}
                  {t.status === "disabled" && <Badge variant="outline" className="rounded-full border-destructive/40 text-destructive">Disabled</Badge>}
                  {t.status === "active" && t.mustChangePassword && (
                    <Badge variant="outline" className={cn("rounded-full", tempExpired && "border-destructive/40 text-destructive")}>
                      {tempExpired ? "Temporary password expired" : "Temporary password"}
                    </Badge>
                  )}
                  {t.status === "active" && !t.mustChangePassword && <span>{t.lastSeenAt ? `Active ${timeAgo(t.lastSeenAt)}` : "Never signed in"}</span>}
                </div>
                {!self && (
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Manage ${t.name}`} />}>
                      <MoreHorizontalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                      {ROLES.filter((r) => r !== t.role).map((r) => (
                        <DropdownMenuItem
                          key={r}
                          disabled={r === "superadmin" && superSeatsFull}
                          onClick={() => run(() => updateRole({ staffId: t._id, role: r }), { success: `Now ${r === "editor" ? "an editor" : r === "admin" ? "an admin" : "a super admin"}`, publish: false })}
                        >
                          <ShieldIcon /> Make {roleLabel[r].toLowerCase()}
                        </DropdownMenuItem>
                      ))}
                      {t.status !== "disabled" && (
                        <DropdownMenuItem onClick={() => setConfirmReset({ id: t._id, email: t.email })}>
                          <KeyRoundIcon /> New temporary password
                        </DropdownMenuItem>
                      )}
                      {t.status !== "pending" && (
                        <DropdownMenuItem onClick={() => run(() => setDisabled({ staffId: t._id, disabled: t.status !== "disabled" }), { success: t.status === "disabled" ? "Re-enabled" : "Disabled and signed out", publish: false })}>
                          {t.status === "disabled" ? <CheckIcon /> : <UserXIcon />} {t.status === "disabled" ? "Re-enable" : "Disable & sign out"}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setConfirmRemove({ id: t._id, name: t.name })}>
                        <Trash2Icon /> Remove from team
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          {adding && (
            <AddForm
              superSeatsFull={superSeatsFull}
              onDone={(res) => {
                setAdding(false)
                if (res) setCreds(res)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmReset !== null} onOpenChange={(o) => !o && setConfirmReset(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New temporary password for {confirmReset?.email}?</DialogTitle>
            <DialogDescription>
              Their current password and two-factor are erased and they&apos;re signed out everywhere. You&apos;ll get a new temporary password to give them. Their role is kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmReset(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!confirmReset) return
                const target = confirmReset
                setConfirmReset(null)
                const res = await run(() => resetPassword({ staffId: target.id }), { publish: false })
                if (res) setCreds(res)
              }}
            >
              Reset password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmRemove !== null} onOpenChange={(o) => !o && setConfirmRemove(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove {confirmRemove?.name}?</DialogTitle>
            <DialogDescription>They lose access immediately and their login is deleted. Content they created stays.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmRemove(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!confirmRemove) return
                const target = confirmRemove
                setConfirmRemove(null)
                await run(() => remove({ staffId: target.id }), { success: "Removed from the team", publish: false })
              }}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={creds !== null} onOpenChange={(o) => !o && setCreds(null)}>
        <DialogContent className="sm:max-w-lg">{creds && <CredentialsShare {...creds} />}</DialogContent>
      </Dialog>
    </>
  )
}

function AddForm({ onDone, superSeatsFull }: { onDone: (r: Credentials | null) => void; superSeatsFull: boolean }) {
  const add = useAction(api.staff.add)
  const run = useRun()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("admin")
  const [busy, setBusy] = useState(false)
  return (
    <>
      <DialogHeader>
        <DialogTitle>Add a team member</DialogTitle>
        <DialogDescription>We&apos;ll create their login and show you a temporary password to give them.</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <TextField label="Name" value={name} max={80} onChange={setName} />
        <TextField label="Email" type="email" value={email} max={254} onChange={setEmail} inputProps={{ spellCheck: false, autoComplete: "off" }} />
        <RadioGroup value={role} onValueChange={(v) => setRole(v as Role)} className="gap-2">
          {ROLES.map((r) => {
            const full = r === "superadmin" && superSeatsFull
            return (
              <label key={r} className={cn("flex gap-3 rounded-xl border p-3 has-data-checked:border-primary/50 has-data-checked:bg-primary/5", full ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
                <RadioGroupItem value={r} disabled={full} className="mt-0.5" />
                <span>
                  <span className="block text-sm font-semibold">{roleLabel[r]}</span>
                  <span className="block text-xs text-muted-foreground">{full ? `All ${MAX_SUPER_ADMINS} super admin seats are taken.` : roleInfo[r]}</span>
                </span>
              </label>
            )
          })}
        </RadioGroup>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={() => onDone(null)} disabled={busy}>Cancel</Button>
        <Button
          disabled={busy || !name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
          onClick={async () => {
            setBusy(true)
            const res = await run(() => add({ name, email, role }), { publish: false })
            setBusy(false)
            if (res) onDone(res)
          }}
        >
          {busy && <Loader2Icon className="animate-spin" />} Add member
        </Button>
      </DialogFooter>
    </>
  )
}

function CredentialsShare({ email, password, expiresAt }: Credentials) {
  const [copied, setCopied] = useState(false)
  const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login"
  const message = `Your Rainbow Movement dashboard login:\n\nSign in at: ${loginUrl}\nEmail: ${email}\nTemporary password: ${password}\n\nYou'll be asked to choose your own password straight away. The temporary one stops working on ${fmt.format(expiresAt)}.`
  return (
    <>
      <DialogHeader>
        <DialogTitle>Give these details to {email}</DialogTitle>
        <DialogDescription>
          This password is shown only once. Send it privately (not in a group chat). It must be changed at first sign-in and expires {fmt.format(expiresAt)}.
        </DialogDescription>
      </DialogHeader>
      <dl className="grid gap-2 rounded-xl border bg-muted/40 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium break-all">{email}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Temporary password</dt>
          <dd className="font-mono font-semibold tracking-wide select-all">{password}</dd>
        </div>
      </dl>
      <DialogFooter>
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(message)
            setCopied(true)
            toast.success("Login details copied")
          }}
        >
          {copied ? <CheckIcon /> : <CopyIcon />} {copied ? "Copied" : "Copy login details"}
        </Button>
      </DialogFooter>
    </>
  )
}
