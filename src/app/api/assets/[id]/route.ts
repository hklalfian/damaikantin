import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

async function getScopedAsset(user: Awaited<ReturnType<typeof getApiUser>>, id: string) {
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: { businessUnit: true },
  })
  if (!asset) {
    return { error: NextResponse.json({ error: "Aset tidak ditemukan" }, { status: 404 }) }
  }
  if (!isBusinessUnitInScope(user, asset.businessUnitId)) {
    return { error: NextResponse.json({ error: "Anda tidak memiliki akses ke aset ini" }, { status: 403 }) }
  }
  return { asset }
}

// GET /api/assets/[id]
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!hasPermission(user.role, "assets.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { asset, error } = await getScopedAsset(user, id)
  if (error || !asset) return error

  return NextResponse.json({ success: true, data: asset })
}

// PUT /api/assets/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!hasPermission(user.role, "assets.edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const { asset: existing, error } = await getScopedAsset(user, id)
  if (error || !existing) return error

  try {
    const body = await request.json()

    // A scoped user must not be able to move an asset into a unit outside
    // their scope either.
    const targetBusinessUnitId = body.businessUnitId || existing.businessUnitId
    if (!isBusinessUnitInScope(user, targetBusinessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }

    const asset = await prisma.asset.update({
      where: { id },
      data: {
        name: body.name || existing.name,
        category: body.category || existing.category,
        businessUnitId: targetBusinessUnitId,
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
        userId: user.id,
        action: "UPDATE",
        module: "assets",
        recordType: "Asset",
        recordId: asset.id,
        oldValue: existing,
        newValue: asset,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: asset })
  } catch (error) {
    console.error("Update asset error:", error)
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 })
  }
}
