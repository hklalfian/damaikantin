import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getBusinessUnitScopeFilter, isBusinessUnitInScope, getClientIp, getUserAgent } from "@/lib/api-auth"
import { createIncomeSchema } from "@/modules/finance/finance.validation"
import { logAudit } from "@/lib/audit"
import { invalidateFinanceCaches } from "@/lib/mutations"

export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.income.create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const validated = createIncomeSchema.parse(body)

    // Scope validation: non-global users can only create income for their assigned business units
    if (!isBusinessUnitInScope(user, validated.businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }

    const income = await prisma.income.create({
      data: {
        transactionDate: new Date(validated.transactionDate),
        businessUnitId: validated.businessUnitId,
        category: validated.category,
        description: validated.description,
        amount: validated.amount,
        paymentMethod: validated.paymentMethod,
        reference: validated.reference,
        createdById: user.id,
      },
      include: { businessUnit: true },
    })

    // Audit log — non-blocking, written after the response is sent
    logAudit({
      userId: user.id,
      action: "CREATE",
      module: "finance",
      recordType: "Income",
      recordId: income.id,
      newValue: income,
      ipAddress: getClientIp(request),
      userAgent: getUserAgent(request),
    })

    // Keep cached KPIs fresh
    invalidateFinanceCaches()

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
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.income.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page")) || 1
  const pageSize = Number(searchParams.get("pageSize")) || 20
  const search = searchParams.get("search") || ""
  const businessUnitId = searchParams.get("businessUnitId") || ""

  // Apply scope filter — scoped users only see their business units' data
  const scopeFilter = getBusinessUnitScopeFilter(user)
  const where: Record<string, unknown> = { status: "ACTIVE", ...scopeFilter }

  if (search) {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
      { reference: { contains: search, mode: "insensitive" } },
    ]
  }

  // If a specific businessUnitId is requested, verify it's within scope
  if (businessUnitId) {
    if (!isBusinessUnitInScope(user, businessUnitId)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke business unit ini" }, { status: 403 })
    }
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
