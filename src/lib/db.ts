import { PrismaClient } from "@prisma/client"

// Singleton pattern for Prisma client.
// IMPORTANT (serverless/Vercel): always reuse a single PrismaClient per process.
// Creating a new client per request opens a new connection pool every time,
// which exhausts Postgres connections and adds ~50-200ms latency per request.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

/**
 * Build the DATABASE_URL with sane connection-pool settings.
 *
 * Defaults are dangerous in two directions:
 * - Prisma opens up to numCores×2+1 connections (e.g. 17) — too many against a
 *   shared/pooled Postgres (Neon pgbouncer) and can exhaust the server.
 * - The default pool timeout is 10s; Neon can need a few extra seconds to wake
 *   a suspended compute, which previously caused transient P2024 "pool timeout"
 *   errors that bounced users to the login page.
 *
 * We cap the pool and raise the timeout so short-lived DB hiccups don't log
 * users out. Params are appended only if not already present in the URL.
 */
function buildDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL
  if (!raw) {
    throw new Error("DATABASE_URL is not set")
  }
  const url = new URL(raw)
  if (!url.searchParams.has("connection_limit")) {
    url.searchParams.set("connection_limit", "5")
  }
  if (!url.searchParams.has("pool_timeout")) {
    url.searchParams.set("pool_timeout", "25")
  }
  return url.toString()
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  (globalForPrisma.prisma = new PrismaClient({
    datasources: { db: { url: buildDatabaseUrl() } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  }))

// Kept for backward compatibility (returns the same shared instance)
export function createPrismaClient(): PrismaClient {
  return prisma
}
