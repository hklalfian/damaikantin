"use client"

import { Suspense, useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import Image from "next/image"

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard"

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError("Email atau password salah")
        setIsLoading(false)
        return
      }

      // Fetch session to determine role-based redirect
      const res = await fetch("/api/auth/session")
      const session = await res.json()
      const userRole = session?.user?.role || ""

      // Crew goes to their workspace, everyone else to dashboard
      const roleGroup = ["CREW"].includes(userRole) ? "CREW" : userRole
      if (roleGroup === "CREW") {
        router.push("/workspace/crew")
      } else {
        router.push(callbackUrl)
      }
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#072122] via-[#013434] to-[#072122]">
        {/* Decorative pattern */}
        <div className="absolute inset-0 opacity-[0.04]">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#eadfc7" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#013434]/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full bg-[#013434]/15 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center justify-center w-full px-12">
          {/* Logo */}
          <div className="mb-8">
            <Image
              src="/logo.svg"
              alt="DAMAI KANTIN"
              width={160}
              height={84}
              className="brightness-0 invert"
              priority
            />
          </div>

          <h1
            className="text-5xl font-bold text-white tracking-tight mb-12"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            DAMAI KANTIN
          </h1>

          {/* Business units grid */}
          <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
            {[
              { icon: "☕", label: "Cafe & Dapur" },
              { icon: "🏪", label: "Market" },
              { icon: "🪂", label: "Flying Fox" },
              { icon: "🏍️", label: "ATV & Scooter" },
              { icon: "🏊", label: "Kolam Renang" },
            ].map((unit) => (
              <div
                key={unit.label}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#eadfc7]/[0.06] backdrop-blur-sm border border-[#eadfc7]/[0.08]"
              >
                <span className="text-lg">{unit.icon}</span>
                <span className="text-sm font-medium text-[#eadfc7]/90">{unit.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-[#eadfc7]/60 text-xs">
              Kelola bisnis Anda dengan lebih efisien
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex-1 flex items-center justify-center bg-[var(--card)] px-6">
        <div className="w-full max-w-md">
          {/* Mobile branding (hidden on lg+) */}
          <div className="text-center mb-8 lg:hidden">
            <div className="mx-auto mb-4">
              <Image
                src="/logo.svg"
                alt="DAMAI KANTIN"
                width={120}
                height={63}
                className="mx-auto"
                priority
              />
            </div>
            <h1
              className="text-3xl font-bold text-[var(--foreground)] tracking-tight"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
            >
              DAMAI KANTIN
            </h1>
          </div>

          {/* Desktop heading (hidden on small) */}
          <div className="hidden lg:block mb-8">
            <h2 className="text-2xl font-bold text-[var(--foreground)] tracking-tight">
              Selamat Datang
            </h2>
            <p className="text-[var(--muted-foreground)] mt-1">
              Masuk ke dashboard Anda
            </p>
          </div>

          {/* Login Card */}
          <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-lg shadow-[#013434]/25 p-8">
            {error && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-[var(--foreground)] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                    focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]
                    disabled:opacity-50 disabled:cursor-not-allowed
                    placeholder:text-[var(--muted-foreground)] transition-colors"
                  placeholder="name@damaikantin.com"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-[var(--foreground)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="w-full px-3.5 py-2.5 pr-10 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                      focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]
                      disabled:opacity-50 disabled:cursor-not-allowed
                      placeholder:text-[var(--muted-foreground)] transition-colors"
                    placeholder="Masukkan password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-[#013434] text-[#eadfc7] rounded-lg text-sm font-semibold
                  hover:bg-[#072122] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:ring-offset-2
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all shadow-sm shadow-[#013434]/25
                  flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Memproses...
                  </>
                ) : (
                  "Masuk"
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-[var(--muted-foreground)] mt-8">
            &copy; {new Date().getFullYear()} DAMAI KANTIN. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <Loader2 className="animate-spin text-[#013434]" size={32} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
