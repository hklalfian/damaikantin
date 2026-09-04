"use client"

import { createContext, useContext, useEffect, useState } from "react"

type Theme = "light" | "dark"

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light")
  const [mounted, setMounted] = useState(false)

  // Read the saved/system preference after the first paint. Deferred one tick
  // so the setState is not called synchronously from the effect body
  // (react-hooks/set-state-in-effect), while keeping SSR markup stable.
  useEffect(() => {
    const id = setTimeout(() => {
      const saved = window.localStorage.getItem("theme") as Theme | null
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
      const initial = saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light"
      setTheme(initial)
      document.documentElement.classList.toggle("dark", initial === "dark")
      setMounted(true)
    }, 0)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    if (!mounted) return
    document.documentElement.classList.toggle("dark", theme === "dark")
    window.localStorage.setItem("theme", theme)
  }, [theme, mounted])

  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"))

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
