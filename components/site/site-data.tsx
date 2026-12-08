"use client"

import { createContext, use } from "react"
import type { Election, ListItem, PublicLeader } from "@/lib/cms-types"

/** The slice of CMS content that client components need (contacts, requirements, election dates). */
export type SiteData = {
  leaders: PublicLeader[]
  requirements: ListItem[]
  elections: Election[]
}

const SiteDataContext = createContext<SiteData | null>(null)

export function SiteDataProvider({ value, children }: { value: SiteData; children: React.ReactNode }) {
  return <SiteDataContext value={value}>{children}</SiteDataContext>
}

export function useSiteData() {
  const v = use(SiteDataContext)
  if (!v) throw new Error("useSiteData must be used inside <SiteDataProvider>")
  return v
}

/** Leaders that can be contacted by phone/WhatsApp. */
export function useContacts() {
  return useSiteData().leaders.filter((l) => l.phone || l.whatsapp)
}
