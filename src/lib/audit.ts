import { after } from "next/server"
import { prisma } from "@/lib/db"

interface AuditInput {
  userId?: string | null
  action: string
  module: string
  recordType?: string
  recordId?: string
  oldValue?: unknown
  newValue?: unknown
  ipAddress?: string | null
  userAgent?: string | null
}

/**
 * Non-blocking audit log writer.
 *
 * Audit logs are a side effect — they must NOT delay the user's response.
 * The write is scheduled with `after()` so it runs once the response has
 * been sent. Nothing is awaited on the critical path.
 */
export function logAudit(input: AuditInput): void {
  after(async () => {
    try {
      await prisma.auditLog.create({
        data: {
          userId: input.userId ?? null,
          action: input.action,
          module: input.module,
          recordType: input.recordType,
          recordId: input.recordId,
          oldValue: input.oldValue === undefined ? undefined : (input.oldValue as object),
          newValue: input.newValue === undefined ? undefined : (input.newValue as object),
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ?? null,
        },
      })
    } catch (err) {
      // Never crash the response because of audit logging
      console.error("[Audit] Failed to write audit log:", err)
    }
  })
}
