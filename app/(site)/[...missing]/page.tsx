import { notFound } from "next/navigation"

/** Sends unknown URLs to the site-styled 404 (with header and footer). */
export default function Missing() {
  notFound()
}
