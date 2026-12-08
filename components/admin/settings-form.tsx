"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import type { SiteSettings } from "@/lib/cms-types"
import { useRun, useUnsavedGuard } from "@/components/admin/lib"

type Keys = keyof SiteSettings

/** Loads the site settings document, tracks edits to the given keys, saves only what changed. */
export function useSettingsForm<K extends Keys>(keys: readonly K[]) {
  const data = useQuery(api.settings.get)
  const updateSettings = useMutation(api.settings.update)
  const run = useRun()
  const [draft, setDraft] = useState<Partial<Pick<SiteSettings, K>>>({})
  const [saving, setSaving] = useState(false)

  const saved = useMemo(() => {
    if (!data) return null
    const s = data.settings as unknown as SiteSettings
    return Object.fromEntries(keys.map((k) => [k, s[k]])) as Pick<SiteSettings, K>
  }, [data, keys])

  const value = saved ? ({ ...saved, ...draft } as Pick<SiteSettings, K>) : null
  const changed = saved ? (Object.keys(draft) as K[]).filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k])) : []
  const dirty = changed.length > 0
  useUnsavedGuard(dirty)

  const set = <T extends K>(k: T, v: SiteSettings[T]) => setDraft((d) => ({ ...d, [k]: v }))

  async function save() {
    if (!value || !dirty) return
    setSaving(true)
    const patch = Object.fromEntries(changed.map((k) => [k, value[k]]))
    const ok = await run(() => updateSettings({ patch }).then(() => true), { success: "Saved. The website is updating." })
    if (ok) setDraft({})
    setSaving(false)
  }

  return { value, set, dirty, saving, save, reset: () => setDraft({}), seeded: data?.seeded }
}
