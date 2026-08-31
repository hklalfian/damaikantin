import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/assets
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "assets.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""
  const status = searchParams.get("status") || ""
  const category = searchParams.get("category") || ""

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { assetCode: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ]
  }
  if (businessUnitId) where.businessUnitId = businessUnitId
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
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "assets.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { assetCode, name, category, businessUnitId, condition, status: assetStatus, purchaseDate, purchaseValue, location, notes } = body

    if (!assetCode || !name || !category || !businessUnitId) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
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
        userId: (session.user as { id: string }).id,
        action: "CREATE",
        module: "assets",
        recordType: "Asset",
        recordId: asset.id,
        newValue: asset,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: asset }, { status: 201 })
  } catch (error) {
    console.error("Create asset error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
