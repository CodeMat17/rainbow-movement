"use client"

import { LinkIcon, MessageCircleIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function ShareButtons({ title, path }: { title: string; path: string }) {
  const url = () => (typeof window !== "undefined" ? `${window.location.origin}${path}` : path)

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        className="h-11 rounded-full bg-[#25D366] px-5 font-semibold text-[#062b16] hover:bg-[#1ebe5a]"
        onClick={() =>
          window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url()}`)}`, "_blank", "noopener,noreferrer")
        }
      >
        <MessageCircleIcon data-icon="inline-start" />
        Share on WhatsApp
      </Button>
      <Button
        variant="outline"
        className="h-11 rounded-full bg-transparent px-5 font-semibold"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url())
            toast.success("Link copied")
          } catch {
            toast.error("Couldn't copy the link")
          }
        }}
      >
        <LinkIcon data-icon="inline-start" />
        Copy link
      </Button>
    </div>
  )
}
