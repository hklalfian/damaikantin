import { getSession } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import WorkspaceSidebar from "@/components/layout/workspace-sidebar"
import WorkspaceContent from "@/components/layout/workspace-content"
import { SidebarProvider } from "@/lib/sidebar-context"

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()

  if (!session?.user) {
    redirect("/login")
  }

  const user = {
    name: session.user.name || "User",
    email: session.user.email || "",
    role: session.user.role || "USER",
    roleGroup: session.user.roleGroup || "",
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-[var(--background)]">
        <WorkspaceSidebar user={user} />
        <WorkspaceContent>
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
              <div className="text-right">
                <p className="text-sm font-medium text-[var(--foreground)]">{user.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{user.role}</p>
              </div>
            </div>
          </header>
          <div className="p-6">{children}</div>
        </WorkspaceContent>
      </div>
    </SidebarProvider>
  )
}
