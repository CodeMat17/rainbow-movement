import { cldUrl } from "@/lib/cloudinary"
import type { Img } from "@/lib/cms-types"
import { cn } from "@/lib/utils"

const WIDTHS = [320, 480, 640, 828, 1080, 1366, 1600, 1920, 2560]

/**
 * Responsive Cloudinary image rendered as plain HTML (no client JS).
 * The browser picks a width from `srcSet`; Cloudinary serves AVIF/WebP at auto quality.
 */
export function CldImg({
  image,
  alt,
  sizes = "100vw",
  priority,
  className,
  maxWidth = 2560,
}: {
  image: Img
  alt?: string
  sizes?: string
  priority?: boolean
  className?: string
  maxWidth?: number
}) {
  const widths = WIDTHS.filter((w) => w <= Math.min(maxWidth, image.width || maxWidth))
  if (!widths.length) widths.push(Math.min(maxWidth, image.width || 640))
  const largest = widths[widths.length - 1]
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does the optimisation
    <img
      src={cldUrl(image, { width: largest })}
      srcSet={widths.map((w) => `${cldUrl(image, { width: w })} ${w}w`).join(", ")}
      sizes={sizes}
      alt={alt ?? image.alt}
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding={priority ? "sync" : "async"}
      className={cn("size-full object-cover", className)}
    />
  )
}
