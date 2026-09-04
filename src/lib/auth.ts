import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { after } from "next/server"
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
// Tracks failed attempts per email (normalized). Keying on email alone (rather
// than IP+email) means an attacker rotating through spoofed/rotated IPs cannot
// bypass the lockout by changing the x-forwarded-for header. Lockout: 5
// failures within a sliding 15-minute window.
const MAX_ATTEMPTS = 5
const LOCKOUT_MS = 15 * 60 * 1000 // 15 minutes
interface AttemptEntry {
  count: number
  lockedUntil: number
  firstAttemptAt: number
}
const attempts = new Map<string, AttemptEntry>()

function getRateLimitKey(email: string) {
  return email.trim().toLowerCase()
}

function checkRateLimit(email: string): { locked: boolean; remaining: number } {
  const key = getRateLimitKey(email)
  const entry = attempts.get(key)
  const now = Date.now()

  // Sliding window: any entry older than the window is discarded entirely.
  if (entry) {
    if (entry.lockedUntil > now) {
      return { locked: true, remaining: 0 }
    }
    if (now - entry.firstAttemptAt > LOCKOUT_MS) {
      attempts.delete(key)
      return { locked: false, remaining: MAX_ATTEMPTS }
    }
  }

  const count = entry?.count || 0
  return { locked: false, remaining: Math.max(0, MAX_ATTEMPTS - count) }
}

function recordFailedAttempt(email: string) {
  const key = getRateLimitKey(email)
  const now = Date.now()
  let entry = attempts.get(key)

  // Window expired since the last failure — start a fresh window.
  if (!entry || now - entry.firstAttemptAt > LOCKOUT_MS) {
    entry = { count: 0, lockedUntil: 0, firstAttemptAt: now }
  }
  entry.count += 1
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS
  }
  attempts.set(key, entry)
}

function clearAttempts(email: string) {
  attempts.delete(getRateLimitKey(email))
}

// Clean up expired entries periodically (skipped on serverless —
// timers don't survive between invocations and add cold-start work)
if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL === undefined) {
  setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of attempts.entries()) {
      const windowExpired = now - entry.firstAttemptAt > LOCKOUT_MS
      if (entry.lockedUntil <= now && windowExpired) {
        attempts.delete(key)
      }
    }
  }, 60 * 1000).unref?.()
}

/**
 * Fire-and-forget audit write, scheduled after the response is sent.
 * Audit logs must never delay the login response.
 */
function auditAfterResponse(data: {
  userId: string | null
  action: string
  newValue: Record<string, unknown>
  ipAddress: string | null
  userAgent: string | null
}) {
  after(async () => {
    try {
      await prisma.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          module: "auth",
          recordType: "User",
          newValue: data.newValue as object,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        },
      })
    } catch (err) {
      console.error("[Auth] Audit log error:", err)
    }
  })
}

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

          const email = String(credentials.email).trim().toLowerCase()
          const password = String(credentials.password)

          // Extract IP from request headers
          const ip =
            request?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() ||
            request?.headers?.get?.("x-real-ip") ||
            "unknown"

          // Rate limit check
          const { locked, remaining } = checkRateLimit(email)
          if (locked) {
            // Audit: rate limited (non-blocking)
            auditAfterResponse({
              userId: null,
              action: "LOGIN_RATE_LIMITED",
              newValue: { email, ip, locked: true },
              ipAddress: ip,
              userAgent: request?.headers?.get?.("user-agent") ?? null,
            })
            return null
          }

          // bcrypt.compare is CPU-heavy; run it while the user query is
          // in flight instead of sequentially. We only need the hash first,
          // so start the fetch and compare as soon as the hash arrives.
          const userPromise = prisma.user.findUnique({
            where: { email },
            include: {
              role: true,
              businessUnitAssignments: {
                select: { businessUnitId: true },
              },
            },
          })

          const user = await userPromise

          if (!user) {
            recordFailedAttempt(email)
            // Audit: failed login — user not found (non-blocking)
            auditAfterResponse({
              userId: null,
              action: "LOGIN_FAILED",
              newValue: { email, reason: "user_not_found", ip, remaining: remaining - 1 },
              ipAddress: ip,
              userAgent: request?.headers?.get?.("user-agent") ?? null,
            })
            return null
          }

          if (user.status === "DISABLED") {
            auditAfterResponse({
              userId: user.id,
              action: "LOGIN_FAILED",
              newValue: { email, reason: "account_disabled", ip },
              ipAddress: ip,
              userAgent: request?.headers?.get?.("user-agent") ?? null,
            })
            return null
          }

          const isValid = await bcrypt.compare(password, user.password)

          if (!isValid) {
            recordFailedAttempt(email)
            // Audit: failed login — wrong password (non-blocking)
            auditAfterResponse({
              userId: user.id,
              action: "LOGIN_FAILED",
              newValue: { email, reason: "wrong_password", ip, remaining: remaining - 1 },
              ipAddress: ip,
              userAgent: request?.headers?.get?.("user-agent") ?? null,
            })
            return null
          }

          // Success — clear rate limit attempts
          clearAttempts(email)

          // lastLoginAt + audit log are side effects: run them after the
          // response is sent so they don't add ~2 DB round-trips to login.
          const now = new Date()
          after(async () => {
            try {
              await prisma.user.update({
                where: { id: user.id },
                data: { lastLoginAt: now },
              })
              await prisma.auditLog.create({
                data: {
                  userId: user.id,
                  action: "LOGIN",
                  module: "auth",
                  recordType: "User",
                  recordId: user.id,
                  newValue: { email, ip, loginAt: now.toISOString() },
                  ipAddress: ip,
                  userAgent: request?.headers?.get?.("user-agent") ?? null,
                },
              })
            } catch (err) {
              console.error("[Auth] Post-login bookkeeping error:", err)
            }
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
