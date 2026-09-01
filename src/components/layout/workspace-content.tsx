"use client"

import { ReactNode } from "react"
import { useSidebar } from "@/lib/sidebar-context"

export default function WorkspaceContent({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar()
  return (
    <main
      className={`${
        collapsed ? "ml-16" : "ml-64"
      } min-h-screen transition-all duration-300`}
    >
      {children}
    </main>
  )
}
