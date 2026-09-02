import { PrismaClient } from "@prisma/client"

// Singleton pattern for Prisma client.
// IMPORTANT (serverless/Vercel): always reuse a single PrismaClient per process.
// Creating a new client per request opens a new connection pool every time,
// which exhausts Postgres connections and adds ~50-200ms latency per request.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  (globalForPrisma.prisma = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  }))

// Kept for backward compatibility (returns the same shared instance)
export function createPrismaClient(): PrismaClient {
  return prisma
}
