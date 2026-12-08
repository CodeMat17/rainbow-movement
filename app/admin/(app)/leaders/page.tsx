"use client"

import { useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, Loader2Icon, MessageCircleIcon, PenSquareIcon, PhoneIcon, PlusIcon, Trash2Icon, UsersIcon } from "lucide-react"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { ImageField, Thumb } from "@/components/admin/media"
import { useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader, TextField } from "@/components/admin/ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import type { Img } from "@/lib/cms-types"

type Row = Doc<"leaders"> & { photo?: Img }

export default function LeadersAdminPage() {
  const leaders = useQuery(api.leaders.list)
  const remove = useMutation(api.leaders.remove)
  const reorder = useMutation(api.leaders.reorder)
  const run = useRun()
  const [editing, setEditing] = useState<Row | "new" | null>(null)

  const move = (i: number, d: -1 | 1) => {
    if (!leaders) return
    const ids = leaders.map((l) => l._id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    run(() => reorder({ ids }))
  }

  return (
    <>
      <PageHeader
        title="Leadership"
        description="The state executive shown on the home and Leadership pages. Their phone and WhatsApp numbers power every contact button on the site."
        actions={<Button className="h-9 px-3.5" onClick={() => setEditing("new")}><PlusIcon /> Add leader</Button>}
      />
      {leaders === undefined ? (
        <ListSkeleton />
      ) : leaders.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No leaders yet" action={<Button onClick={() => setEditing("new")}><PlusIcon /> Add leader</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {leaders.map((l, i) => (
            <article key={l._id} className="overflow-hidden rounded-2xl border bg-card">
              <div className="relative aspect-[4/3] bg-emerald-deep">
                {l.photo ? <Thumb image={l.photo} size={600} alt={l.name} className="size-full" /> : <span className="absolute inset-0 grid place-items-center font-display text-4xl text-gold/70">{l.name.split(/\s+/).filter((w) => !w.endsWith(".")).map((w) => w[0]).slice(0, 2).join("")}</span>}
                {!l.visible && <Badge variant="secondary" className="absolute top-3 left-3 rounded-full"><EyeOffIcon /> Hidden</Badge>}
              </div>
              <div className="space-y-3 p-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-accent-foreground uppercase">{l.role}</p>
                  <h3 className="font-sans font-semibold">{l.name}</h3>
                </div>
                <div className="space-y-1 text-sm text-muted-foreground">
                  {l.phone && <p className="flex items-center gap-2"><PhoneIcon className="size-3.5" /> {l.phone}</p>}
                  {l.whatsapp && <p className="flex items-center gap-2"><MessageCircleIcon className="size-3.5" /> +{l.whatsapp}</p>}
                </div>
                <div className="flex justify-end gap-0.5 border-t pt-3">
                  <Button variant="ghost" size="icon-sm" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Move later" disabled={i === leaders.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(l)}><PenSquareIcon /></Button>
                  <ConfirmButton variant="ghost" size="icon-sm" aria-label="Delete" className="text-destructive hover:text-destructive" title={`Remove ${l.name}?`} onConfirm={() => run(() => remove({ id: l._id }), { success: "Leader removed" })}>
                    <Trash2Icon />
                  </ConfirmButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
          {editing !== null && <LeaderForm key={editing === "new" ? "new" : editing._id} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function LeaderForm({ row, onDone }: { row: Row | null; onDone: () => void }) {
  const create = useMutation(api.leaders.create)
  const update = useMutation(api.leaders.update)
  const run = useRun()
  const [saving, setSaving] = useState(false)
  const [f, setF] = useState<{ name: string; role: string; phone: string; whatsapp: string; visible: boolean; photoId?: Id<"media">; photo?: Img }>({
    name: row?.name ?? "",
    role: row?.role ?? "",
    phone: row?.phone ?? "",
    whatsapp: row?.whatsapp ?? "",
    visible: row?.visible ?? true,
    photoId: row?.photoId,
    photo: row?.photo,
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  async function save() {
    setSaving(true)
    const args = { name: f.name, role: f.role, phone: f.phone || undefined, whatsapp: f.whatsapp || undefined, visible: f.visible, photoId: f.photoId }
    const ok = row
      ? await run(() => update({ id: row._id, ...args }).then(() => true), { success: "Saved" })
      : await run(() => create(args).then(() => true), { success: "Leader added" })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{row ? "Edit leader" : "Add leader"}</DialogTitle>
        <DialogDescription>Portraits look best at 4:5. Faces are kept in frame automatically.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-5 sm:grid-cols-[9rem_1fr]">
        <ImageField label="Portrait" aspect="aspect-[4/5]" value={f.photoId} image={f.photo} onChange={(id, m) => setF((p) => ({ ...p, photoId: id, photo: m ? { publicId: m.publicId, version: m.version, alt: m.alt, width: m.width, height: m.height } : undefined }))} />
        <div className="space-y-4">
          <TextField label="Name" required value={f.name} max={80} onChange={(v) => set("name", v)} />
          <TextField label="Role" required value={f.role} max={60} onChange={(v) => set("role", v)} placeholder="e.g. State Coordinator" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Phone" type="tel" value={f.phone} max={24} onChange={(v) => set("phone", v)} placeholder="0813 008 7192" />
        <TextField label="WhatsApp" type="tel" value={f.whatsapp} max={20} onChange={(v) => set("whatsapp", v)} placeholder="2348130087192" hint="International format, digits only." />
      </div>
      <label className="flex items-center justify-between gap-3 rounded-xl border p-3.5">
        <span className="text-sm font-medium">Show on the website</span>
        <Switch checked={f.visible} onCheckedChange={(v) => set("visible", v)} />
      </label>
      <DialogFooter>
        <Button variant="ghost" onClick={onDone} disabled={saving}>Cancel</Button>
        <Button onClick={save} disabled={saving || !f.name.trim() || !f.role.trim()} className="min-w-24">
          {saving && <Loader2Icon className="animate-spin" />} Save
        </Button>
      </DialogFooter>
    </>
  )
}
