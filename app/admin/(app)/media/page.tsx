"use client"

import { useState } from "react"
import { useAction, useMutation, useQuery } from "convex/react"
import { CopyIcon, ImageIcon, PenSquareIcon, Trash2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Doc } from "@/convex/_generated/dataModel"
import { DropZone, MediaPicker, Thumb, useUpload } from "@/components/admin/media"
import { useRun } from "@/components/admin/lib"
import { ConfirmButton, EmptyState, ListSkeleton, PageHeader, TextField } from "@/components/admin/ui"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cldUrl } from "@/lib/cloudinary"

const kb = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)

export default function MediaPage() {
  return (
    <>
      <PageHeader
        title="Photos"
        description="Upload once, use anywhere. Cloudinary serves every image in the best format (AVIF/WebP) and size for each visitor's screen."
      />
      <Tabs defaultValue="slots" className="gap-6">
        <TabsList>
          <TabsTrigger value="slots">Site photos</TabsTrigger>
          <TabsTrigger value="library">Library</TabsTrigger>
        </TabsList>
        <TabsContent value="slots">
          <Slots />
        </TabsContent>
        <TabsContent value="library">
          <Library />
        </TabsContent>
      </Tabs>
    </>
  )
}

function Slots() {
  const slots = useQuery(api.media.slots)
  const assign = useMutation(api.media.assignSlot)
  const run = useRun()
  const [picking, setPicking] = useState<string | null>(null)

  if (!slots) return <ListSkeleton />
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {slots.map((s) => (
          <article key={s.key} className="overflow-hidden rounded-2xl border bg-card">
            <button type="button" onClick={() => setPicking(s.key)} className="group relative block aspect-[16/10] w-full bg-muted/50 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {s.media ? (
                <Thumb image={s.media} size={640} alt={s.media.alt} className="size-full" />
              ) : (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <ImageIcon className="size-6" /> Placeholder showing
                </span>
              )}
              <span className="absolute inset-0 grid place-items-center bg-black/40 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                {s.media ? "Change photo" : "Choose photo"}
              </span>
            </button>
            <div className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{s.label.split("·")[0].trim()}</p>
                <p className="truncate text-xs text-muted-foreground">{s.label.split("·")[1]?.trim() ?? s.defaultAlt}</p>
              </div>
              {s.media && (
                <Button variant="ghost" size="icon-sm" aria-label="Clear photo" onClick={() => run(() => assign({ key: s.key }), { success: "Photo cleared" })}>
                  <XIcon />
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      <MediaPicker
        open={picking !== null}
        onOpenChange={(o) => !o && setPicking(null)}
        selected={slots.find((s) => s.key === picking)?.media?._id}
        onSelect={(m) => picking && run(() => assign({ key: picking, mediaId: m._id }), { success: "Photo updated" })}
      />
    </>
  )
}

function Library() {
  const media = useQuery(api.media.list)
  const remove = useAction(api.media.remove)
  const { upload, uploading, progress } = useUpload()
  const run = useRun()
  const [editing, setEditing] = useState<Doc<"media"> | null>(null)

  return (
    <div className="space-y-6">
      <DropZone
        busy={uploading}
        progress={progress}
        onFiles={async (files) => {
          let n = 0
          for (const f of files.slice(0, 20)) if (await upload(f)) n++
          if (n) toast.success(`${n} image${n > 1 ? "s" : ""} uploaded`)
        }}
      />
      {media === undefined ? (
        <ListSkeleton />
      ) : media.length === 0 ? (
        <EmptyState icon={ImageIcon} title="No images yet" description="Upload photos from rallies, town halls and interfaces." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => (
            <figure key={m._id} className="group overflow-hidden rounded-xl border bg-card">
              <div className="relative aspect-square">
                <Thumb image={m} size={480} alt={m.alt} className="size-full" />
                <div className="absolute inset-x-2 top-2 flex justify-end gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <Button
                    size="icon-sm"
                    variant="secondary"
                    aria-label="Copy image URL"
                    onClick={async () => {
                      await navigator.clipboard.writeText(cldUrl(m, { width: 1600 }))
                      toast.success("Optimised URL copied")
                    }}
                  >
                    <CopyIcon />
                  </Button>
                  <Button size="icon-sm" variant="secondary" aria-label="Edit description" onClick={() => setEditing(m)}>
                    <PenSquareIcon />
                  </Button>
                  <ConfirmButton
                    size="icon-sm"
                    aria-label="Delete image"
                    title="Delete this image?"
                    description="It will be removed from Cloudinary and from every page that uses it."
                    className="bg-background/90"
                    onConfirm={() => run(() => remove({ id: m._id }), { success: "Image deleted" })}
                  >
                    <Trash2Icon />
                  </ConfirmButton>
                </div>
              </div>
              <figcaption className="space-y-0.5 p-3">
                <p className="truncate text-sm" title={m.alt}>{m.alt}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {m.width}×{m.height} · {m.format.toUpperCase()} · {kb(m.bytes)}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>{editing && <AltForm key={editing._id} media={editing} onDone={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </div>
  )
}

function AltForm({ media, onDone }: { media: Doc<"media">; onDone: () => void }) {
  const update = useMutation(api.media.updateAlt)
  const run = useRun()
  const [alt, setAlt] = useState(media.alt)
  return (
    <>
      <DialogHeader>
        <DialogTitle>Image description</DialogTitle>
        <DialogDescription>Describe what&apos;s in the photo. Screen readers and search engines use this.</DialogDescription>
      </DialogHeader>
      <Thumb image={media} size={800} alt={media.alt} className="aspect-video w-full rounded-lg" />
      <TextField label="Description (alt text)" value={alt} max={200} onChange={setAlt} />
      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        <Button
          disabled={!alt.trim()}
          onClick={async () => {
            const ok = await run(() => update({ id: media._id, alt }).then(() => true), { success: "Saved" })
            if (ok) onDone()
          }}
        >
          Save
        </Button>
      </DialogFooter>
    </>
  )
}
