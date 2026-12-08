/**
 * Security headers for every response. Kept in one place so next.config.ts stays readable.
 * The CSP is static (no nonces) so pages can stay statically prerendered; inline scripts
 * are limited to Next's bootstrap, the theme script, the reveal script and JSON-LD,
 * none of which interpolate unescaped user content.
 */
function origin(url?: string) {
  try {
    return url ? new URL(url).origin : ""
  } catch {
    return ""
  }
}

export function securityHeaders() {
  const dev = process.env.NODE_ENV !== "production"
  const convex = origin(process.env.NEXT_PUBLIC_CONVEX_URL)
  const convexWs = convex.replace(/^http/, "ws")

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "font-src 'self' data:",
    ["connect-src 'self'", convex, convexWs, "https://api.cloudinary.com", dev ? "ws: http://127.0.0.1:* http://localhost:*" : ""]
      .filter(Boolean)
      .join(" "),
    "media-src 'self' https://res.cloudinary.com",
    "frame-src 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    dev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ")

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
  ]
}

export const adminHeaders = [
  { key: "Cache-Control", value: "no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Referrer-Policy", value: "no-referrer" },
]
