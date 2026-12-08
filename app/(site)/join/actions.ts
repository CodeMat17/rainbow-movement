"use server"

import { ConvexHttpClient } from "convex/browser"
import { ConvexError } from "convex/values"
import { api } from "@/convex/_generated/api"

export type JoinInput = {
  fullName: string
  phone: string
  email: string
  party: string
  occupation: string
  lga: string
  ward: string
  pollingUnit: string
  help: string[]
  note: string
  consent: boolean
}

const opt = (s: string) => (s.trim() ? s : undefined)

/** Saves a /join registration to the dashboard's Members list. */
export async function registerMember(input: JoinInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL
  if (!url) return { ok: false, error: "Registration is temporarily unavailable. Please try again later." }
  try {
    await new ConvexHttpClient(url).mutation(api.members.register, {
      fullName: String(input.fullName),
      phone: String(input.phone),
      email: opt(String(input.email ?? "")),
      party: String(input.party),
      occupation: opt(String(input.occupation ?? "")),
      lga: String(input.lga),
      ward: String(input.ward),
      pollingUnit: opt(String(input.pollingUnit ?? "")),
      help: Array.isArray(input.help) ? input.help.map(String).slice(0, 20) : [],
      note: opt(String(input.note ?? "")),
      consent: input.consent === true,
    })
    return { ok: true }
  } catch (e) {
    if (e instanceof ConvexError && typeof e.data === "string") return { ok: false, error: e.data }
    console.error("[join] registration failed:", e)
    return { ok: false, error: "Something went wrong. Please try again." }
  }
}
