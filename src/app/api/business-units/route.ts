import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

// GET /api/business-units — List all business units
export async function GET() {
  const units = await prisma.businessUnit.findMany({
    select: {
      id: true,
      name: true,
      code: true,
      status: true,
    },
    orderBy: { name: "asc" },
  })

  return NextResponse.json({ success: true, data: units })
}
