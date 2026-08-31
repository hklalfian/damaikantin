import { getSession } from "@/lib/auth-helpers"
import { redirect } from "next/navigation"
import WorkspaceSidebar from "@/components/layout/workspace-sidebar"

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <WorkspaceSidebar user={user} />
      <main className="ml-64 min-h-screen">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 sticky top-0 z-10">
          <div>
            <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">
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
              <p className="text-sm font-medium text-slate-900 dark:text-white">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.role}</p>
            </div>
          </div>
        </header>
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}
