import Sidebar from "@/components/layout/sidebar"
import { DashboardContent } from "@/components/layout/dashboard-content"
import { SidebarProvider } from "@/lib/sidebar-context"
import { getSession } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import { hasPermission } from "@/lib/permissions"
import NotificationBell from "@/components/notifications/notification-bell"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session?.user) {
    redirect("/login")
  }

  // Crew redirected to their workspace — they only see LAPOR SAMA PAKWA
  if (!hasPermission(session.user.role, "dashboard.view")) {
    redirect("/workspace/crew")
  }

  const user = {
    name: session.user.name || "User",
    email: session.user.email || "",
    role: session.user.role || "USER",
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-[var(--background)]">
        <Sidebar user={user} />
        <DashboardContent>
          <header className="h-16 bg-[var(--card)] border-b border-[var(--border)] flex items-center justify-between px-6 sticky top-0 z-10">
            <div>
              <h2 className="text-sm font-medium text-[var(--muted-foreground)]">
                {new Date().toLocaleDateString("id-ID", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {/* Notifications — only for privileged roles */}
              {(hasPermission(session.user.role, "report.view.all") || hasPermission(session.user.role, "report.review")) && (
                <NotificationBell />
              )}
              <div className="text-right">
                <p className="text-sm font-medium text-[var(--foreground)]">{user.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{user.role}</p>
              </div>
            </div>
          </header>
          <div className="p-6">{children}</div>
        </DashboardContent>
      </div>
    </SidebarProvider>
  )
}
