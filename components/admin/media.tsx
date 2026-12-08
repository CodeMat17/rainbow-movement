"use client"

import { useCallback, useRef, useState } from "react"
import { useAction, useQuery } from "convex/react"
import { CheckIcon, ImageIcon, ImagePlusIcon, Loader2Icon, UploadCloudIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { errorMessage } from "@/components/admin/lib"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cldUrl, cloudinaryEnabled } from "@/lib/cloudinary"
import type { Img } from "@/lib/cms-types"
import { cn } from "@/lib/utils"

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"]
const MAX = 15 * 1024 * 1024

export function Thumb({ image, size = 320, className, alt }: { image: Pick<Img, "publicId" | "version">; size?: number; className?: string; alt?: string }) {
  const src = cldUrl(image, { width: size, height: size, crop: "fill" })
  if (!src) return <div className={cn("grid place-items-center bg-muted text-muted-foreground", className)}><ImageIcon className="size-5" /></div>
  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised thumbnail
  return <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" className={cn("object-cover", className)} />
}

/**
 * Signed direct upload: Convex signs (after checking the user's role), the browser sends
 * the file straight to Cloudinary, then Convex verifies the stored asset before recording it.
 */
export function useUpload() {
  const sign = useAction(api.media.signUpload)
  const finalize = useAction(api.media.finalizeUpload)
  const [progress, setProgress] = useState<number | null>(null)

  const upload = useCallback(
    async (file: File, alt = ""): Promise<Id<"media"> | null> => {
      if (!ACCEPT.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG, WebP, AVIF or HEIC images can be uploaded.`)
        return null
      }
      if (file.size > MAX) {
        toast.error(`${file.name} is larger than 15 MB.`)
        return null
      }
      try {
        setProgress(0)
        const s = await sign({})
        const fd = new FormData()
        fd.append("file", file)
        fd.append("api_key", s.apiKey)
        fd.append("timestamp", String(s.timestamp))
        fd.append("signature", s.signature)
        fd.append("folder", s.folder)
        fd.append("allowed_formats", s.allowed_formats)
        fd.append("tags", s.tags)
        const publicId = await new Promise<string>((resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhr.open("POST", `https://api.cloudinary.com/v1_1/${encodeURIComponent(s.cloudName)}/image/upload`)
          xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100))
          xhr.onload = () => {
            try {
              const json = JSON.parse(xhr.responseText)
              if (xhr.status >= 200 && xhr.status < 300 && typeof json.public_id === "string") resolve(json.public_id)
              else reject(new Error(json?.error?.message ?? "Upload failed."))
            } catch {
              reject(new Error("Upload failed."))
            }
          }
          xhr.onerror = () => reject(new Error("Network error during upload."))
          xhr.send(fd)
        })
        const fallbackAlt = alt || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 200)
        return await finalize({ publicId, alt: fallbackAlt })
      } catch (e) {
        toast.error(errorMessage(e))
        return null
      } finally {
        setProgress(null)
      }
    },
    [sign, finalize]
  )

  return { upload, progress, uploading: progress !== null }
}

export function DropZone({ onFiles, busy, progress, multiple = true }: { onFiles: (files: File[]) => void; busy?: boolean; progress?: number | null; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  if (!cloudinaryEnabled) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Set <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</code> (and the Cloudinary keys on Convex) to enable uploads.
      </div>
    )
  }
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (!busy) onFiles([...e.dataTransfer.files])
      }}
      className={cn(
        "relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
        over ? "border-primary bg-primary/5" : "border-border bg-muted/30"
      )}
    >
      {busy ? (
        <>
          <Loader2Icon className="size-6 animate-spin text-primary" />
          <p className="text-sm font-medium">Uploading… {progress != null ? `${progress}%` : ""}</p>
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress ?? 0}%` }} />
          </div>
        </>
      ) : (
        <>
          <UploadCloudIcon className="size-7 text-muted-foreground" />
          <div className="space-y-0.5">
            <p className="text-sm font-medium">Drop images here or</p>
            <p className="text-xs text-muted-foreground">JPG, PNG, WebP, AVIF or HEIC · up to 15 MB</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            Browse files
          </Button>
        </>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept={ACCEPT.join(",")}
        multiple={multiple}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])])
          e.target.value = ""
        }}
      />
    </div>
  )
}

/** Library picker with inline upload. */
export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  selected,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSelect: (m: Doc<"media">) => void
  selected?: Id<"media">
}) {
  const media = useQuery(api.media.list, open ? {} : "skip")
  const { upload, uploading, progress } = useUpload()
  const [q, setQ] = useState("")
  const filtered = (media ?? []).filter((m) => !q || m.alt.toLowerCase().includes(q.toLowerCase()) || m.publicId.toLowerCase().includes(q.toLowerCase()))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] gap-5 overflow-hidden p-5 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Choose an image</DialogTitle>
          <DialogDescription>Pick from the library or upload a new photo. Images are optimised automatically.</DialogDescription>
        </DialogHeader>
        <DropZone
          busy={uploading}
          progress={progress}
          multiple={false}
          onFiles={async (files) => {
            if (!files[0]) return
            const id = await upload(files[0])
            if (id) toast.success("Uploaded")
          }}
        />
        <Input placeholder="Search by description…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9" />
        <div className="-mx-1 grid max-h-[40svh] grid-cols-3 gap-3 overflow-y-auto px-1 pb-1 sm:grid-cols-4 md:grid-cols-5">
          {media === undefined
            ? Array.from({ length: 10 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-lg bg-muted" />)
            : filtered.map((m) => (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => {
                    onSelect(m)
                    onOpenChange(false)
                  }}
                  className={cn(
                    "group relative aspect-square overflow-hidden rounded-lg ring-2 ring-transparent transition outline-none focus-visible:ring-ring",
                    selected === m._id ? "ring-primary" : "hover:ring-primary/40"
                  )}
                  title={m.alt}
                >
                  <Thumb image={m} alt={m.alt} className="size-full" size={240} />
                  {selected === m._id && (
                    <span className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                      <CheckIcon className="size-3.5" />
                    </span>
                  )}
                </button>
              ))}
          {media && !filtered.length && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No images yet.</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Form control: current image preview with Choose / Remove. */
export function ImageField({
  label,
  value,
  image,
  onChange,
  aspect = "aspect-[4/3]",
  hint,
}: {
  label: string
  value?: Id<"media">
  image?: Pick<Img, "publicId" | "version" | "alt">
  onChange: (id: Id<"media"> | undefined, media?: Doc<"media">) => void
  aspect?: string
  hint?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className={cn("group relative w-full overflow-hidden rounded-xl border bg-muted/40", aspect)}>
        {value && image ? (
          <Thumb image={image} alt={image.alt} size={800} className="absolute inset-0 size-full" />
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground hover:bg-muted/70">
            <ImagePlusIcon className="size-6" />
            Choose image
          </button>
        )}
        {value && (
          <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(true)}>
              Change
            </Button>
            <Button type="button" size="icon-sm" variant="secondary" aria-label="Remove image" onClick={() => onChange(undefined)}>
              <XIcon />
            </Button>
          </div>
        )}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <MediaPicker open={open} onOpenChange={setOpen} selected={value} onSelect={(m) => onChange(m._id, m)} />
    </div>
  )
}
