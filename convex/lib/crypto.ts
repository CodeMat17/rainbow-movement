const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")

export async function sha256Hex(input: string) {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)))
}

export async function sha1Hex(input: string) {
  return hex(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input)))
}

/**
 * A temporary password like "Kp7m-Xr4t-Bq9w-Hn3z": 16 random characters from an
 * alphabet without look-alikes (no 0/O, 1/l/I), always mixing upper, lower and digits.
 * Uses rejection sampling so every character is equally likely.
 */
export function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"
  const limit = 256 - (256 % alphabet.length)
  for (;;) {
    let out = ""
    while (out.length < 16) {
      for (const b of crypto.getRandomValues(new Uint8Array(32))) {
        if (b < limit && out.length < 16) out += alphabet[b % alphabet.length]
      }
    }
    if (/[A-Z]/.test(out) && /[a-z]/.test(out) && /\d/.test(out)) return out.match(/.{4}/g)!.join("-")
  }
}
