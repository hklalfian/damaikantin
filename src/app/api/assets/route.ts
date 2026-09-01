import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getBusinessUnitScopeFilter, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"

// GET /api/assets
export async function GET(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "assets.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""
  const status = searchParams.get("status") || ""
  const category = searchParams.get("category") || ""

  // Apply scope filter
  const scopeFilter = getBusinessUnitScopeFilter(user)
  const where: Record<string, unknown> = { ...scopeFilter }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { assetCode: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ]
  }
  if (businessUnitId) {
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }
    where.businessUnitId = businessUnitId
  }
  if (status) where.status = status
  if (category) where.category = category

  const [items, total] = await Promise.all([
    prisma.asset.findMany({
      where,
      include: { businessUnit: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.asset.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  })
}

// POST /api/assets
export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "assets.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { assetCode, name, category, businessUnitId, condition, status: assetStatus, purchaseDate, purchaseValue, location, notes } = body

    if (!assetCode || !name || !category || !businessUnitId) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    // Scope validation
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }

    const existing = await prisma.asset.findUnique({ where: { assetCode } })
    if (existing) {
      return NextResponse.json({ error: "Kode aset sudah ada" }, { status: 400 })
    }

    const asset = await prisma.asset.create({
      data: {
        assetCode,
        name,
        category,
        businessUnitId,
        condition: condition || "Good",
        status: assetStatus || "ACTIVE",
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        purchaseValue: purchaseValue || null,
        location: location || null,
        notes: notes || null,
      },
      include: { businessUnit: true },
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE",
        module: "assets",
        recordType: "Asset",
        recordId: asset.id,
        newValue: asset,
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    return NextResponse.json({ success: true, data: asset }, { status: 201 })
  } catch (error) {
    console.error("Create asset error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
