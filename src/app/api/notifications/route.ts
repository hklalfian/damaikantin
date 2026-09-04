import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser } from "@/lib/api-auth"

// GET /api/notifications — List notifications for the current user
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Only privileged roles get notifications
  const canViewAllReports = hasPermission(user.role, "report.view.all")
  const canReviewReports = hasPermission(user.role, "report.review")
  if (!canViewAllReports && !canReviewReports) {
    return NextResponse.json({ success: true, data: { items: [], unreadCount: 0 } })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const unreadOnly = searchParams.get("unreadOnly") === "true"

  // Notifications are stored per user (one row per recipient) so read state
  // stays private — never select the legacy broadcast rows (userId: null).
  const where: Record<string, unknown> = {
    userId: user.id,
  }
  if (unreadOnly) where.isRead = false

  try {
    // The dropdown only renders the items and the unread badge count — the
    // total-row count (used for pagination elsewhere) was never consumed by
    // any UI and only added an extra COUNT(*) query on every poll.
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        include: {
          report: {
            select: {
              id: true,
              title: true,
              type: true,
              priority: true,
              content: true,
              status: true,
              businessUnit: { select: { name: true } },
              author: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.notification.count({
        where: { ...where, isRead: false },
      }),
    ])

    return NextResponse.json({
      success: true,
      data: { items, unreadCount, page, pageSize },
    })
  } catch (error) {
    console.error("[Notifications] Error:", error)
    return NextResponse.json({ success: true, data: { items: [], unreadCount: 0, page, pageSize } })
  }
}

// PATCH /api/notifications — Mark notifications as read
export async function PATCH(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const canViewAllReports = hasPermission(user.role, "report.view.all")
  const canReviewReports = hasPermission(user.role, "report.review")
  if (!canViewAllReports && !canReviewReports) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { notificationId, markAllRead } = body

    if (markAllRead) {
      await prisma.notification.updateMany({
        where: {
          userId: user.id,
          isRead: false,
        },
        data: { isRead: true },
      })
      return NextResponse.json({ success: true, message: "All marked as read" })
    }

    if (notificationId) {
      // Only the notification's owner can mark it read
      const result = await prisma.notification.updateMany({
        where: { id: notificationId, userId: user.id },
        data: { isRead: true },
      })
      if (result.count === 0) {
        return NextResponse.json({ error: "Notifikasi tidak ditemukan" }, { status: 404 })
      }
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "No action specified" }, { status: 400 })
  } catch (error) {
    console.error("Update notification error:", error)
    return NextResponse.json({ error: "Gagal update notifikasi" }, { status: 500 })
  }
}
