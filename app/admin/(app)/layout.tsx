import { AuthGate } from "@/components/admin/auth-gate"
import { AdminShell } from "@/components/admin/shell"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <AdminShell>{children}</AdminShell>
    </AuthGate>
  )
}
