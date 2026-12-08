"use client"

import { Suspense } from "react"
import { PostEditor } from "@/components/admin/post-editor"
import { ListSkeleton } from "@/components/admin/ui"

export default function EditPostPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={5} />}>
      <PostEditor />
    </Suspense>
  )
}
