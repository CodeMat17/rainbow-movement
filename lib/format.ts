/** Fixed-locale date formatting so server and client render identically. */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(
    new Date(`${iso}T12:00:00Z`)
  )
}
