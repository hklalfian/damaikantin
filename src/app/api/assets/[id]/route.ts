import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/assets/[id]
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: { businessUnit: true },
  })

  if (!asset) {
    return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: asset })
}

// PUT /api/assets/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "assets.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()

    const existing = await prisma.asset.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 })
    }

    const asset = await prisma.asset.update({
      where: { id },
      data: {
        name: body.name || existing.name,
        category: body.category || existing.category,
        businessUnitId: body.businessUnitId || existing.businessUnitId,
        condition: body.condition || existing.condition,
        status: body.status || existing.status,
        purchaseDate: body.purchaseDate ? new Date(body.purchaseDate) : existing.purchaseDate,
        purchaseValue: body.purchaseValue !== undefined ? body.purchaseValue : existing.purchaseValue,
        location: body.location !== undefined ? body.location : existing.location,
        notes: body.notes !== undefined ? body.notes : existing.notes,
      },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "UPDATE",
        module: "assets",
        recordType: "Asset",
        recordId: asset.id,
        oldValue: existing,
        newValue: asset,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: asset })
  } catch (error) {
    console.error("Update asset error:", error)
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 })
  }
}
