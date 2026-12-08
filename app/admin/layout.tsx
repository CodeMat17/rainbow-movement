import type { Metadata } from "next"
import { AdminProviders } from "@/components/admin/providers"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Rainbow CMS" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminProviders>{children}</AdminProviders>
}
