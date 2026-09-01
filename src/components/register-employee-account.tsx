"use client"

import { useState } from "react"
import { UserPlus, X, Loader2, CheckCircle } from "lucide-react"

interface RegisterEmployeeAccountButtonProps {
  employeeId: string
  employeeName: string
  employeeCode: string
}

export default function RegisterEmployeeAccountButton({
  employeeId,
  employeeName,
  employeeCode,
}: RegisterEmployeeAccountButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          password,
          role: "CREW",
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Gagal membuat akun")
        setIsLoading(false)
        return
      }

      // Now link the user to the employee
      const linkRes = await fetch(`/api/employees/${employeeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedUserId: data.data.id }),
      })

      if (!linkRes.ok) {
        const linkData = await linkRes.json()
        setError(linkData.error || "Akun dibuat tapi gagal terhubung ke karyawan")
        setIsLoading(false)
        return
      }

      setSuccess(true)
      setIsLoading(false)
      setTimeout(() => {
        setIsOpen(false)
        setSuccess(false)
        setEmail("")
        setName("")
        setPassword("")
        window.location.reload()
      }, 2000)
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
      setIsLoading(false)
    }
  }

  const openModal = () => {
    setName(employeeName)
    setIsOpen(true)
  }

  return (
    <>
      <button
        onClick={openModal}
        title={`Register akun untuk ${employeeName}`}
        className="p-1.5 text-[var(--muted-foreground)] hover:text-[#013434] hover:bg-[var(--muted)] rounded-md transition-colors"
      >
        <UserPlus size={16} />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => !isLoading && setIsOpen(false)}
        >
          <div
            className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-2xl w-full max-w-md mx-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <div>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                  Register Akun Karyawan
                </h3>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  {employeeName} — {employeeCode}
                </p>
              </div>
              <button
                onClick={() => !isLoading && setIsOpen(false)}
                className="p-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)] rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            {success ? (
              <div className="p-8 text-center">
                <CheckCircle size={48} className="mx-auto text-emerald-500 mb-4" />
                <p className="text-lg font-medium text-[var(--foreground)]">
                  Akun berhasil dibuat!
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-2">
                  Karyawan {employeeName} sekarang dapat login dengan akun ini.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    placeholder="nama@damaikantin.com"
                    className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                      focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]
                      disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    disabled={isLoading}
                    className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                      focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]
                      disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={6}
                      placeholder="Minimal 6 karakter"
                      className="w-full px-3.5 py-2.5 pr-10 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)]
                        focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434]
                        disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      tabIndex={-1}
                    >
                      {showPassword ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    disabled={isLoading}
                    className="flex-1 py-2.5 px-4 border border-[var(--border)] text-[var(--foreground)] rounded-lg text-sm font-medium hover:bg-[var(--muted)] transition-colors disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 py-2.5 px-4 bg-[#013434] text-white rounded-lg text-sm font-medium hover:bg-[#072122] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Memproses...
                      </>
                    ) : (
                      "Buat Akun"
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
