import type { Img } from "./cms-types"

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

export type CldOptions = {
  width?: number
  height?: number
  /** fill (crop to box, subject-aware) | fit (letterbox inside box) | limit (only downscale) */
  crop?: "fill" | "fit" | "limit" | "thumb"
  quality?: number | "auto"
  gravity?: "auto" | "face" | "center"
  /** Defaults to auto (AVIF/WebP by Accept header). Use jpg for social share images. */
  format?: "auto" | "jpg" | "png"
}

/**
 * Cloudinary delivery URL with automatic format (AVIF/WebP) unless `format` is set, automatic quality,
 * subject-aware cropping and DPR-safe sizing. Public ids are path-encoded.
 */
export function cldUrl(img: Pick<Img, "publicId" | "version">, o: CldOptions = {}) {
  if (!cloud) return ""
  const t = [
    `f_${o.format ?? "auto"}`,
    `q_${o.quality ?? "auto"}`,
    o.crop ? `c_${o.crop}` : o.width || o.height ? "c_limit" : "",
    o.crop === "fill" || o.crop === "thumb" ? `g_${o.gravity ?? "auto"}` : "",
    o.width ? `w_${Math.round(o.width)}` : "",
    o.height ? `h_${Math.round(o.height)}` : "",
  ]
    .filter(Boolean)
    .join(",")
  const id = img.publicId.split("/").map(encodeURIComponent).join("/")
  return `https://res.cloudinary.com/${cloud}/image/upload/${t}/${img.version ? `v${img.version}/` : ""}${id}`
}

/** A tiny blurred placeholder (≈1 KB) to show while the real image loads. */
export function cldPlaceholder(img: Pick<Img, "publicId" | "version">) {
  if (!cloud) return ""
  const id = img.publicId.split("/").map(encodeURIComponent).join("/")
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_1,w_24,e_blur:200/${img.version ? `v${img.version}/` : ""}${id}`
}

export const cloudinaryEnabled = Boolean(cloud)
