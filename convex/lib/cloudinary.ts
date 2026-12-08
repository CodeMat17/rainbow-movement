import { ConvexError } from "convex/values"
import { sha1Hex } from "./crypto"

export const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "heic", "heif"] as const
export const MAX_BYTES = 15 * 1024 * 1024

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  const folder = (process.env.CLOUDINARY_FOLDER ?? "rainbow-movement").replace(/^\/+|\/+$/g, "")
  if (!cloudName || !apiKey || !apiSecret) throw new ConvexError("Image uploads aren't configured yet (Cloudinary keys missing).")
  if (!/^[a-z0-9_-]+$/i.test(cloudName) || !/^[a-z0-9_/-]+$/i.test(folder)) throw new ConvexError("Invalid Cloudinary configuration.")
  return { cloudName, apiKey, apiSecret, folder }
}

/** Cloudinary request signature: sorted `k=v` pairs joined by `&`, then the secret, SHA-1. */
export async function signParams(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] != null)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&")
  return sha1Hex(toSign + secret)
}

export function isSafePublicId(id: string) {
  return id.length > 0 && id.length <= 255 && /^[A-Za-z0-9_\-/.]+$/.test(id) && !id.includes("..")
}

export type CloudinaryResource = {
  public_id: string
  asset_folder?: string
  resource_type: string
  type: string
  format: string
  version: number
  width: number
  height: number
  bytes: number
}

export async function fetchResource(publicId: string): Promise<CloudinaryResource | null> {
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig()
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload/${publicId.split("/").map(encodeURIComponent).join("/")}`
  const res = await fetch(url, { headers: { Authorization: `Basic ${btoa(`${apiKey}:${apiSecret}`)}` } })
  if (res.status === 404) return null
  if (!res.ok) throw new ConvexError(`Couldn't verify the upload with Cloudinary (${res.status}).`)
  return (await res.json()) as CloudinaryResource
}

export async function destroyResource(publicId: string) {
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig()
  const timestamp = Math.floor(Date.now() / 1000)
  const params = { public_id: publicId, timestamp, invalidate: "true" }
  const signature = await signParams(params, apiSecret)
  const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: apiKey, signature })
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: "POST", body })
  if (!res.ok) throw new ConvexError(`Cloudinary refused the delete (${res.status}).`)
  const json = (await res.json()) as { result?: string }
  return json.result === "ok" || json.result === "not found"
}
