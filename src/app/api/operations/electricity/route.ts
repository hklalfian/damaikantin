import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"

// GET /api/operations/electricity
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "operations.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const businessUnitId = searchParams.get("businessUnitId") || ""
  const startDate = searchParams.get("startDate") || ""
  const endDate = searchParams.get("endDate") || ""

  const where: Record<string, unknown> = {}
  if (businessUnitId) where.businessUnitId = businessUnitId
  if (startDate || endDate) {
    const dateFilter: Record<string, Date> = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) dateFilter.lte = new Date(endDate)
    where.recordDate = dateFilter
  }

  const records = await prisma.electricityRecord.findMany({
    where,
    include: { businessUnit: true, recordedBy: { select: { name: true } } },
    orderBy: { recordDate: "desc" },
    take: 50,
  })

  return NextResponse.json({ success: true, data: records })
}

// POST /api/operations/electricity
export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "operations.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { businessUnitId, recordDate, meterReading, usageReading, notes } = body

    if (!businessUnitId || !recordDate) {
      return NextResponse.json({ error: "Field wajib tidak lengkap" }, { status: 400 })
    }

    const record = await prisma.electricityRecord.create({
      data: {
        businessUnitId,
        recordDate: new Date(recordDate),
        meterReading: meterReading || null,
        usageReading: usageReading || null,
        notes: notes || null,
        recordedById: (session.user as { id: string }).id,
      },
      include: { businessUnit: true },
    })

    return NextResponse.json({ success: true, data: record }, { status: 201 })
  } catch (error) {
    console.error("Create electricity record error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}
