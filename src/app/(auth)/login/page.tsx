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

      router.push(callbackUrl)
      router.refresh()
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900">
        {/* Decorative pattern */}
        <div className="absolute inset-0 opacity-[0.04]">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Decorative circles */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full bg-indigo-400/10 blur-3xl" />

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
            className="text-5xl font-bold text-white tracking-tight mb-3"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
          >
            DAMAI KANTIN
          </h1>
          <p className="text-indigo-200 text-lg mb-12">
            Sistem Manajemen Bisnis
          </p>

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
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.06] backdrop-blur-sm border border-white/[0.08]"
              >
                <span className="text-lg">{unit.icon}</span>
                <span className="text-sm font-medium text-white/90">{unit.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-indigo-300/60 text-xs">
              Kelola bisnis Anda dengan lebih efisien
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex-1 flex items-center justify-center bg-white px-6">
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
              className="text-3xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
            >
              DAMAI KANTIN
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Sistem Manajemen Bisnis</p>
          </div>

          {/* Desktop heading (hidden on small) */}
          <div className="hidden lg:block mb-8">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Selamat Datang
            </h2>
            <p className="text-slate-500 mt-1">
              Masuk ke dashboard Anda
            </p>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg shadow-slate-200/50 p-8">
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
                  className="block text-sm font-medium text-slate-700 mb-1.5"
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
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm
                    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                    disabled:opacity-50 disabled:cursor-not-allowed
                    placeholder:text-slate-400 transition-colors"
                  placeholder="name@damai-kantin.com"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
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
                    className="w-full px-3.5 py-2.5 pr-10 border border-slate-300 rounded-lg text-sm
                      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                      disabled:opacity-50 disabled:cursor-not-allowed
                      placeholder:text-slate-400 transition-colors"
                    placeholder="Masukkan password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-indigo-600 text-white rounded-lg text-sm font-semibold
                  hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all shadow-sm shadow-indigo-600/25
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

          <p className="text-center text-xs text-slate-400 mt-8">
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
          <Loader2 className="animate-spin text-indigo-600" size={32} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
