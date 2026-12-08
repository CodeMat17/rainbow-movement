"use client"

import { useId, useState } from "react"
import { Loader2Icon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <h1 className="text-3xl tracking-[-0.03em] sm:text-[2.1rem]">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-xs", className)}>
      {(title || actions) && (
        <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-0.5">
            {title && <h2 className="font-sans text-base font-semibold tracking-tight">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card/50 px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-5" />
      </span>
      <div className="max-w-sm space-y-1">
        <h3 className="font-sans text-base font-semibold">{title}</h3>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  )
}

/** Labelled text input / textarea with an optional live character counter. */
export function TextField({
  label,
  value,
  onChange,
  max,
  multiline,
  rows = 4,
  hint,
  placeholder,
  required,
  type = "text",
  className,
  inputProps,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  max?: number
  multiline?: boolean
  rows?: number
  hint?: React.ReactNode
  placeholder?: string
  required?: boolean
  type?: string
  className?: string
  inputProps?: React.ComponentProps<"input">
}) {
  const id = useId()
  const over = max != null && value.length > max
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {required && <span className="text-destructive"> *</span>}
        </label>
        {max != null && (
          <span className={cn("text-xs tabular-nums", over ? "text-destructive" : "text-muted-foreground")}>
            {value.length}/{max}
          </span>
        )}
      </div>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          rows={rows}
          placeholder={placeholder}
          aria-invalid={over || undefined}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-0 resize-y bg-background"
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          aria-invalid={over || undefined}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 bg-background"
          {...inputProps}
        />
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** A button that asks for confirmation before running a destructive action. */
export function ConfirmButton({
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  children,
  variant = "destructive",
  size = "sm",
  className,
  "aria-label": ariaLabel,
}: {
  title: string
  description?: string
  confirmLabel?: string
  onConfirm: () => Promise<unknown> | void
  children: React.ReactNode
  variant?: "destructive" | "outline" | "ghost"
  size?: "sm" | "default" | "icon-sm" | "icon"
  className?: string
  "aria-label"?: string
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} aria-label={ariaLabel} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  await onConfirm()
                } finally {
                  setBusy(false)
                  setOpen(false)
                }
              }}
            >
              {busy && <Loader2Icon className="animate-spin" />}
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export function SaveBar({
  dirty,
  saving,
  onSave,
  onReset,
  label = "Save changes",
}: {
  dirty: boolean
  saving: boolean
  onSave: () => void
  onReset?: () => void
  label?: string
}) {
  return (
    <div
      className={cn(
        "sticky bottom-4 z-20 mt-8 flex items-center justify-between gap-3 rounded-2xl border bg-background/90 px-4 py-3 shadow-lg backdrop-blur transition-all",
        dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
      aria-hidden={!dirty}
    >
      <p className="text-sm text-muted-foreground">You have unsaved changes.</p>
      <div className="flex gap-2">
        {onReset && (
          <Button type="button" variant="ghost" onClick={onReset} disabled={saving}>
            Discard
          </Button>
        )}
        <Button type="button" onClick={onSave} disabled={saving} className="min-w-28">
          {saving && <Loader2Icon className="animate-spin" />}
          {label}
        </Button>
      </div>
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2Icon className={cn("size-4 animate-spin", className)} />
}
