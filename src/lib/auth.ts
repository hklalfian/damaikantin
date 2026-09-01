import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/db"
import { ROLE_GROUPS } from "@/lib/permissions"

declare module "next-auth" {
  interface User {
    role: string
    roleGroup: string
    businessUnitIds: string[]
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      roleGroup: string
      businessUnitIds: string[]
    }
  }
}

// ---- In-memory rate limiter for login attempts ----
// Tracks failed attempts per IP+email. Locks out after 5 failures in 15 min.
const MAX_ATTEMPTS = 5
const LOCKOUT_MS = 15 * 60 * 1000 // 15 minutes
const attempts = new Map<string, { count: number; lockedUntil: number }>()

function getRateLimitKey(email: string, ip: string) {
  return `${email.toLowerCase()}:${ip}`
}

function checkRateLimit(email: string, ip: string): { locked: boolean; remaining: number } {
  const key = getRateLimitKey(email, ip)
  const entry = attempts.get(key)
  const now = Date.now()

  if (entry && entry.lockedUntil > now) {
    return { locked: true, remaining: 0 }
  }

  if (entry && entry.lockedUntil <= now) {
    attempts.delete(key)
  }

  const count = entry?.count || 0
  return { locked: false, remaining: MAX_ATTEMPTS - count }
}

function recordFailedAttempt(email: string, ip: string) {
  const key = getRateLimitKey(email, ip)
  const entry = attempts.get(key) || { count: 0, lockedUntil: 0 }
  entry.count += 1
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS
  }
  attempts.set(key, entry)
}

function clearAttempts(email: string, ip: string) {
  attempts.delete(getRateLimitKey(email, ip))
}

// Clean up expired entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of attempts.entries()) {
    if (entry.lockedUntil <= now && entry.count === 0) {
      attempts.delete(key)
    }
  }
}, 60 * 1000).unref?.()

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        try {
          if (!credentials?.email || !credentials?.password) {
            return null
          }

          const email = String(credentials.email)
          const password = String(credentials.password)

          // Extract IP from request headers
          const ip =
            request?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() ||
            request?.headers?.get?.("x-real-ip") ||
            "unknown"

          // Rate limit check
          const { locked, remaining } = checkRateLimit(email, ip)
          if (locked) {
            // Audit: rate limited
            await prisma.auditLog.create({
              data: {
                userId: null,
                action: "LOGIN_RATE_LIMITED",
                module: "auth",
                recordType: "User",
                newValue: { email, ip, locked: true },
                ipAddress: ip,
                userAgent: request?.headers?.get?.("user-agent"),
              },
            }).catch(() => {})
            return null
          }

          const user = await prisma.user.findUnique({
            where: { email },
            include: {
              role: true,
              businessUnitAssignments: {
                select: { businessUnitId: true },
              },
            },
          })

          if (!user) {
            recordFailedAttempt(email, ip)
            // Audit: failed login — user not found
            await prisma.auditLog.create({
              data: {
                userId: null,
                action: "LOGIN_FAILED",
                module: "auth",
                recordType: "User",
                newValue: { email, reason: "user_not_found", ip, remaining: remaining - 1 },
                ipAddress: ip,
                userAgent: request?.headers?.get?.("user-agent"),
              },
            }).catch(() => {})
            return null
          }

          if (user.status === "DISABLED") {
            await prisma.auditLog.create({
              data: {
                userId: user.id,
                action: "LOGIN_FAILED",
                module: "auth",
                recordType: "User",
                newValue: { email, reason: "account_disabled", ip },
                ipAddress: ip,
                userAgent: request?.headers?.get?.("user-agent"),
              },
            })
            return null
          }

          const isValid = await bcrypt.compare(password, user.password)

          if (!isValid) {
            recordFailedAttempt(email, ip)
            // Audit: failed login — wrong password
            await prisma.auditLog.create({
              data: {
                userId: user.id,
                action: "LOGIN_FAILED",
                module: "auth",
                recordType: "User",
                newValue: { email, reason: "wrong_password", ip, remaining: remaining - 1 },
                ipAddress: ip,
                userAgent: request?.headers?.get?.("user-agent"),
              },
            })
            return null
          }

          // Success — clear rate limit attempts
          clearAttempts(email, ip)

          await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          })

          // Audit: successful login
          await prisma.auditLog.create({
            data: {
              userId: user.id,
              action: "LOGIN",
              module: "auth",
              recordType: "User",
              recordId: user.id,
              newValue: { email, ip, loginAt: new Date().toISOString() },
              ipAddress: ip,
              userAgent: request?.headers?.get?.("user-agent"),
            },
          })

          const roleGroup = ROLE_GROUPS[user.role.name] || user.role.name
          const businessUnitIds = user.businessUnitAssignments.map(
            (a) => a.businessUnitId
          )

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role.name,
            roleGroup,
            businessUnitIds,
          }
        } catch (err) {
          console.error("[Auth] Authorize error:", err)
          return null
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const u = user as any
        token.role = u.role
        token.roleGroup = u.roleGroup
        token.businessUnitIds = u.businessUnitIds
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const su = session.user as any
        su.id = token.id
        su.role = token.role
        su.roleGroup = token.roleGroup
        su.businessUnitIds = token.businessUnitIds
      }
      return session
    },
  },
})
