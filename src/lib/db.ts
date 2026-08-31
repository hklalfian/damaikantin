import { PrismaClient } from "@prisma/client"

// Singleton pattern for Prisma client
// In development, reuse the client across HMR to prevent connection exhaustion
// In production, create a new client for each invocation (serverless)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  })
}

export function createPrismaClient() {
  return createClient()
}

// Export singleton for convenience - works for most use cases
export const prisma =
  process.env.NODE_ENV === "production"
    ? createClient()
    : globalForPrisma.prisma ?? (globalForPrisma.prisma = createClient())
