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

  const where: Record<string, unknown> = {
    OR: [
      { userId: user.id },
      { userId: null }, // broadcast to all privileged roles
    ],
  }
  if (unreadOnly) where.isRead = false

  try {
    const [items, unreadCount, total] = await Promise.all([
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
      prisma.notification.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: { items, unreadCount, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
    })
  } catch (error) {
    console.error("[Notifications] Error:", error)
    return NextResponse.json({ success: true, data: { items: [], unreadCount: 0, total: 0, page, pageSize, totalPages: 0 } })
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
          OR: [{ userId: user.id }, { userId: null }],
          isRead: false,
        },
        data: { isRead: true },
      })
      return NextResponse.json({ success: true, message: "All marked as read" })
    }

    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true },
      })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "No action specified" }, { status: 400 })
  } catch (error) {
    console.error("Update notification error:", error)
    return NextResponse.json({ error: "Gagal update notifikasi" }, { status: 500 })
  }
}
