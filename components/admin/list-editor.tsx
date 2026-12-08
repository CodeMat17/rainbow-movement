"use client"

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { ListItem } from "@/lib/cms-types"

function move<T>(arr: T[], i: number, d: -1 | 1) {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

function RowTools({ i, n, onMove, onRemove, label }: { i: number; n: number; onMove: (d: -1 | 1) => void; onRemove: () => void; label: string }) {
  return (
    <div className="flex shrink-0 gap-0.5">
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => onMove(-1)}>
        <ArrowUpIcon />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${label} down`} disabled={i === n - 1} onClick={() => onMove(1)}>
        <ArrowDownIcon />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${label}`} className="text-destructive hover:text-destructive" onClick={onRemove}>
        <Trash2Icon />
      </Button>
    </div>
  )
}

export function ItemsEditor({
  value,
  onChange,
  noun = "item",
  max = 8,
  numbered = true,
}: {
  value: ListItem[]
  onChange: (v: ListItem[]) => void
  noun?: string
  max?: number
  numbered?: boolean
}) {
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-xl border bg-background p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {numbered ? `${noun} ${String(i + 1).padStart(2, "0")}` : noun}
            </span>
            <RowTools
              i={i}
              n={value.length}
              label={`${noun} ${i + 1}`}
              onMove={(d) => onChange(move(value, i, d))}
              onRemove={() => onChange(value.filter((_, j) => j !== i))}
            />
          </div>
          <div className="space-y-2">
            <Input
              aria-label={`${noun} ${i + 1} title`}
              placeholder="Title"
              value={item.title}
              maxLength={120}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
              className="h-10 bg-background font-semibold"
            />
            <Textarea
              aria-label={`${noun} ${i + 1} text`}
              placeholder="Description"
              rows={2}
              maxLength={600}
              value={item.body}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))}
              className="min-h-0 resize-y bg-background"
            />
          </div>
        </div>
      ))}
      {value.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { title: "", body: "" }])}>
          <PlusIcon /> Add {noun}
        </Button>
      )}
    </div>
  )
}

export function StringsEditor({
  value,
  onChange,
  noun = "entry",
  max = 24,
  maxLength = 160,
  placeholder,
}: {
  value: string[]
  onChange: (v: string[]) => void
  noun?: string
  max?: number
  maxLength?: number
  placeholder?: string
}) {
  return (
    <div className="space-y-2">
      {value.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            aria-label={`${noun} ${i + 1}`}
            value={s}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))}
            className="h-10 bg-background"
          />
          <RowTools
            i={i}
            n={value.length}
            label={`${noun} ${i + 1}`}
            onMove={(d) => onChange(move(value, i, d))}
            onRemove={() => onChange(value.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      {value.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, ""])}>
          <PlusIcon /> Add {noun}
        </Button>
      )}
    </div>
  )
}
