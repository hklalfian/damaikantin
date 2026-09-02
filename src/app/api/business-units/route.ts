import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

// GET /api/business-units — List all business units
export async function GET() {
  try {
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
  } catch (error) {
    console.error("[Business Units] Error:", error)
    return NextResponse.json({ success: true, data: [] })
  }
}
