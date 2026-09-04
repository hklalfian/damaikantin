"use client"

import { useState, useEffect, useCallback } from "react"
import { Loader2, Save, UserCog, Mail, Lock, Shield, Power, CheckCircle } from "lucide-react"

interface EditAccountFormProps {
  userId: string | null
  employeeName: string
  employeeCode: string
  canEdit: boolean
}

export default function EditAccountForm({
  userId,
  employeeName,
  employeeCode,
  canEdit,
}: EditAccountFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("CREW")
  const [status, setStatus] = useState("ACTIVE")
  const [lastLogin, setLastLogin] = useState<string | null>(null)
  const [createdAt, setCreatedAt] = useState<string | null>(null)
  const [businessUnits, setBusinessUnits] = useState<Array<{ id: string; name: string; code: string }>>([])

  const roles = [
    { value: "OWNER", label: "Owner" },
    { value: "FINANCE", label: "Finance" },
    { value: "DEVELOPER", label: "Developer" },
    { value: "RELIABILITY", label: "Reliability" },
    { value: "CREW", label: "Crew" },
  ]

  const fetchUserData = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/users/${userId}`)
      if (!res.ok) {
        setError("Gagal memuat data akun")
        setIsLoading(false)
        return
      }
      const data = await res.json()
      const u = data.data
      setEmail(u.email)
      setName(u.name)
      setRole(u.role)
      setStatus(u.status)
      setLastLogin(u.lastLoginAt)
      setCreatedAt(u.createdAt)
      setBusinessUnits(u.businessUnits || [])
    } catch {
      setError("Terjadi kesalahan saat memuat data")
    }
    setIsLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    // Deferred one tick so setState is not called synchronously from the effect
    const id = setTimeout(() => {
      void fetchUserData()
    }, 0)
    return () => clearTimeout(id)
  }, [userId, fetchUserData])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess(false)
    setIsSaving(true)

    try {
      const body: Record<string, unknown> = { email, name, role, status }
      if (password) body.password = password

      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Gagal mengupdate akun")
        setIsSaving(false)
        return
      }

      setSuccess(true)
      setPassword("")
      setTimeout(() => setSuccess(false), 3000)
    } catch {
      setError("Terjadi kesalahan. Silakan coba lagi.")
    }
    setIsSaving(false)
  }

  // No linked account
  if (!userId) {
    return (
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-8 text-center">
        <UserCog size={48} className="mx-auto text-[var(--muted-foreground)] mb-4" />
        <p className="text-lg font-medium text-[var(--foreground)] mb-2">
          Belum ada akun login
        </p>
        <p className="text-sm text-[var(--muted-foreground)]">
          Karyawan {employeeName} ({employeeCode}) belum terhubung ke akun login.
          <br />
          Gunakan tombol <span className="font-medium">Register Akun</span> di halaman Data Karyawan untuk membuat akun.
        </p>
      </div>
    )
  }

  if (!canEdit) {
    return (
      <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-[var(--muted-foreground)]" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <UserCog size={20} className="text-[#013434]" />
              <h3 className="text-lg font-semibold text-[var(--foreground)]">Info Akun</h3>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="text-[var(--muted-foreground)]">Email</label>
                <p className="font-medium text-[var(--foreground)]">{email}</p>
              </div>
              <div>
                <label className="text-[var(--muted-foreground)]">Nama</label>
                <p className="font-medium text-[var(--foreground)]">{name}</p>
              </div>
              <div>
                <label className="text-[var(--muted-foreground)]">Role</label>
                <p className="font-medium text-[var(--foreground)]">{role}</p>
              </div>
              <div>
                <label className="text-[var(--muted-foreground)]">Status</label>
                <p className={`font-medium ${status === "ACTIVE" ? "text-emerald-600" : "text-red-600"}`}>
                  {status}
                </p>
              </div>
              {lastLogin && (
                <div>
                  <label className="text-[var(--muted-foreground)]">Login Terakhir</label>
                  <p className="font-medium text-[var(--foreground)]">
                    {new Date(lastLogin).toLocaleString("id-ID")}
                  </p>
                </div>
              )}
              {createdAt && (
                <div>
                  <label className="text-[var(--muted-foreground)]">Dibuat</label>
                  <p className="font-medium text-[var(--foreground)]">
                    {new Date(createdAt).toLocaleDateString("id-ID")}
                  </p>
                </div>
              )}
            </div>
            {businessUnits.length > 0 && (
              <div>
                <label className="text-[var(--muted-foreground)] text-sm">Business Unit</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {businessUnits.map((bu) => (
                    <span key={bu.id} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#eadfc7]/40 text-[#013434]">
                      {bu.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Editable form
  return (
    <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-6">
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 size={24} className="animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <UserCog size={20} className="text-[#013434]" />
            <h3 className="text-lg font-semibold text-[var(--foreground)]">Edit Akun</h3>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
              <CheckCircle size={16} />
              Akun berhasil diupdate!
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSaving}
                className="w-full pl-10 pr-3 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              />
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Nama Lengkap
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={isSaving}
              className="w-full px-3.5 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Password Baru <span className="text-[var(--muted-foreground)] font-normal">(kosongkan jika tidak diubah)</span>
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSaving}
                minLength={6}
                placeholder="Minimal 6 karakter"
                className="w-full pl-10 pr-10 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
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

          {/* Role */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Role
            </label>
            <div className="relative">
              <Shield size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={isSaving}
                className="w-full pl-10 pr-3 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              >
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Status
            </label>
            <div className="relative">
              <Power size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={isSaving}
                className="w-full pl-10 pr-3 py-2.5 border border-[var(--border)] rounded-lg text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#013434] focus:border-[#013434] disabled:opacity-50"
              >
                <option value="ACTIVE">Active</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </div>
          </div>

          {/* Meta info */}
          {lastLogin && (
            <div className="text-xs text-[var(--muted-foreground)] pt-2">
              Login terakhir: {new Date(lastLogin).toLocaleString("id-ID")}
            </div>
          )}

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 px-4 bg-[#013434] text-white rounded-lg text-sm font-medium hover:bg-[#072122] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Simpan Perubahan
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
