import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { createIncomeSchema } from "@/modules/finance/finance.validation"

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.income.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const validated = createIncomeSchema.parse(body)

    const income = await prisma.income.create({
      data: {
        transactionDate: new Date(validated.transactionDate),
        businessUnitId: validated.businessUnitId,
        category: validated.category,
        description: validated.description,
        amount: validated.amount,
        paymentMethod: validated.paymentMethod,
        reference: validated.reference,
        createdById: (session.user as { id: string }).id,
      },
      include: { businessUnit: true },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: (session.user as { id: string }).id,
        action: "CREATE",
        module: "finance",
        recordType: "Income",
        recordId: income.id,
        newValue: income,
        ipAddress: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true, data: income }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Validasi gagal" }, { status: 400 })
    }
    console.error("Create income error:", error)
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "finance.income.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""

  const where: Record<string, unknown> = { status: "ACTIVE" }

  if (search) {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
      { reference: { contains: search, mode: "insensitive" } },
    ]
  }

  if (businessUnitId) {
    where.businessUnitId = businessUnitId
  }

  const [items, total] = await Promise.all([
    prisma.income.findMany({
      where,
      include: { businessUnit: true, createdBy: { select: { name: true } } },
      orderBy: { transactionDate: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.income.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  })
}
