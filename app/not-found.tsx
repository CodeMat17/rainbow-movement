import Link from "next/link"

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="font-display text-7xl">404</p>
      <p className="text-muted-foreground">This page doesn&apos;t exist.</p>
      <Link href="/" className="font-semibold underline underline-offset-4">
        Back home
      </Link>
    </main>
  )
}
