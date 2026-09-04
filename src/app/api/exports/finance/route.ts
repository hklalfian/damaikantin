import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getApiUser, getBusinessUnitScopeFilter, getClientIp, getUserAgent } from "@/lib/api-auth"

// Exports rebuild an entire workbook — allow up to 60s (Vercel Hobby max)
export const maxDuration = 60

/**
 * Fetch a full result set in bounded batches instead of one unbounded
 * findMany that loads every row into memory at once. Results are concatenated
 * in the same order each batch was requested, so output is identical.
 */
async function fetchAllInBatches<T>(
  fetchBatch: (skip: number, take: number) => Promise<T[]>,
  take = 5000
): Promise<T[]> {
  const all: T[] = []
  let skip = 0
  for (;;) {
    const batch = await fetchBatch(skip, take)
    all.push(...batch)
    if (batch.length < take) break
    skip += take
  }
  return all
}

export async function POST(request: NextRequest) {
  const user = await getApiUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  if (!hasPermission(user.role, "finance.export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { format, reportType, startDate, endDate } = body

    // Apply scope filter
    const scopeFilter = getBusinessUnitScopeFilter(user)

    // Build where clause
    const where: Record<string, unknown> = { status: "ACTIVE", ...scopeFilter }
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {}
      if (startDate) dateFilter.gte = new Date(startDate)
      if (endDate) dateFilter.lte = new Date(endDate)
      where.transactionDate = dateFilter
    }

    // Employee scope filter for employee-based exports
    const employeeScopeFilter = user.scopeLevel !== "global" ? { employee: scopeFilter } : {}
    const loanScopeFilter = user.scopeLevel !== "global" ? { employee: scopeFilter } : {}

    let data: Array<Record<string, unknown>> = []
    let title = ""

    switch (reportType) {
      case "finance":
      case "income": {
        const records = await fetchAllInBatches((skip, take) =>
          prisma.income.findMany({
            where: reportType === "income" ? where : { ...where },
            include: { businessUnit: { select: { name: true } } },
            orderBy: { transactionDate: "desc" },
            skip,
            take,
          })
        )
        data = records.map((r) => ({
          tanggal: r.transactionDate,
          unit: r.businessUnit.name,
          kategori: r.category,
          deskripsi: r.description,
          jumlah: Number(r.amount),
          metode: r.paymentMethod,
          referensi: r.reference,
        }))
        title = "Laporan Pemasukan"
        break
      }
      case "expense": {
        const records = await fetchAllInBatches((skip, take) =>
          prisma.expense.findMany({
            where,
            include: { businessUnit: { select: { name: true } } },
            orderBy: { transactionDate: "desc" },
            skip,
            take,
          })
        )
        data = records.map((r) => ({
          tanggal: r.transactionDate,
          unit: r.businessUnit.name,
          kategori: r.category,
          vendor: r.vendor,
          deskripsi: r.description,
          jumlah: Number(r.amount),
          metode: r.paymentMethod,
        }))
        title = "Laporan Pengeluaran"
        break
      }
      case "employees": {
        const records = await fetchAllInBatches((skip, take) =>
          prisma.employee.findMany({
            where: scopeFilter,
            include: { businessUnit: { select: { name: true } } },
            orderBy: { fullName: "asc" },
            skip,
            take,
          })
        )
        data = records.map((r) => ({
          kode: r.employeeCode,
          nama: r.fullName,
          unit: r.businessUnit.name,
          posisi: r.position,
          status: r.employmentStatus,
        }))
        title = "Laporan Karyawan"
        break
      }
      case "attendance": {
        const records = await prisma.attendance.findMany({
          where: employeeScopeFilter,
          include: { employee: { select: { fullName: true, employeeCode: true } } },
          orderBy: { attendanceDate: "desc" },
          take: 500,
        })
        data = records.map((r) => ({
          tanggal: r.attendanceDate,
          karyawan: r.employee.fullName,
          kode: r.employee.employeeCode,
          status: r.status,
          clockIn: r.clockIn,
          clockOut: r.clockOut,
        }))
        title = "Laporan Absensi"
        break
      }
      case "loans": {
        const records = await fetchAllInBatches((skip, take) =>
          prisma.employeeLoan.findMany({
            where: loanScopeFilter,
            include: { employee: { select: { fullName: true, employeeCode: true } } },
            orderBy: { createdAt: "desc" },
            skip,
            take,
          })
        )
        data = records.map((r) => ({
          karyawan: r.employee.fullName,
          tanggal: r.loanDate,
          pokok: Number(r.principalAmount),
          cicilan: Number(r.installmentAmount),
          sisa: Number(r.remainingBalance),
          status: r.status,
        }))
        title = "Laporan Pinjaman"
        break
      }
      case "assets": {
        const records = await fetchAllInBatches((skip, take) =>
          prisma.asset.findMany({
            where: scopeFilter,
            include: { businessUnit: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
            skip,
            take,
          })
        )
        data = records.map((r) => ({
          kode: r.assetCode,
          nama: r.name,
          kategori: r.category,
          unit: r.businessUnit.name,
          kondisi: r.condition,
          status: r.status,
          nilai: r.purchaseValue ? Number(r.purchaseValue) : null,
        }))
        title = "Laporan Aset"
        break
      }
      default: {
        return NextResponse.json({ error: "Tipe report tidak valid" }, { status: 400 })
      }
    }

    // Log the export
    await prisma.exportLog.create({
      data: {
        userId: user.id,
        module: reportType,
        format: format.toUpperCase(),
        filters: { startDate, endDate, reportType },
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "EXPORT",
        module: reportType,
        recordType: "Export",
        newValue: { format, reportType, recordCount: data.length },
        ipAddress: getClientIp(request),
        userAgent: getUserAgent(request),
      },
    })

    if (format === "excel") {
      // Generate Excel using ExcelJS
      const ExcelJS = await import("exceljs")
      const workbook = new ExcelJS.default.Workbook()
      const sheet = workbook.addWorksheet(title)

      // Add title
      sheet.mergeCells("A1:F1")
      const titleCell = sheet.getCell("A1")
      titleCell.value = `DAMAI KANTIN — ${title}`
      titleCell.font = { size: 14, bold: true }
      titleCell.alignment = { horizontal: "center" }

      if (data.length > 0) {
        // Add headers
        const headers = Object.keys(data[0])
        const headerRow = sheet.addRow(headers)
        headerRow.font = { bold: true }
        headerRow.eachCell((cell) => {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "013434" } }
          cell.font = { color: { argb: "FFFFFF" }, bold: true }
        })

        // Add data rows
        data.forEach((row) => {
          sheet.addRow(Object.values(row))
        })

        // Auto-fit columns
        sheet.columns.forEach((col) => {
          col.width = 18
        })
      }

      const buffer = await workbook.xlsx.writeBuffer()
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="DAMAI_KANTIN_${reportType.toUpperCase()}.xlsx"`,
        },
      })
    } else {
      // Generate a print-ready HTML page that auto-triggers the browser print dialog.
      // The browser's "Save as PDF" option in the print dialog produces a real PDF.
      const totalAmount = data.reduce((sum, row) => sum + (Number(row.jumlah) || Number(row.nilai) || 0), 0)
      const monetaryKeys = new Set(["jumlah", "nilai", "pokok", "cicilan", "sisa"])
      const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 })

      // Build table HTML using string concatenation to avoid template literal nesting issues
      let tableHtml: string
      if (data.length > 0) {
        const headers = Object.keys(data[0])
        const headerRow = headers.map((h) => "<th>" + h + "</th>").join("")
        const bodyRows = data.map((row) => {
          const cells = Object.values(row).map((val, idx) => {
            const key = Object.keys(data[0])[idx]
            if (monetaryKeys.has(key) && typeof val === "number") {
              return '<td style="text-align:right;">' + idr.format(val) + "</td>"
            }
            if (val instanceof Date || (typeof val === "string" && /^\d{4}-\d{2}-\d{2}/.test(val))) {
              return "<td>" + new Date(val).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) + "</td>"
            }
            return "<td>" + (val || "-") + "</td>"
          }).join("")
          return "<tr>" + cells + "</tr>"
        }).join("")
        tableHtml = "<table><thead><tr>" + headerRow + "</tr></thead><tbody>" + bodyRows + "</tbody></table>"
      } else {
        tableHtml = '<p style="text-align:center;padding:40px;color:#999;">Tidak ada data untuk periode ini.</p>'
      }

      const periodInfo = startDate
        ? " | Periode: " + new Date(startDate).toLocaleDateString("id-ID") +
          (endDate ? " s/d " + new Date(endDate).toLocaleDateString("id-ID") : "")
        : ""

      const totalHtml = totalAmount > 0
        ? '<p class="total-amount">Total: ' + idr.format(totalAmount) + "</p>"
        : ""

      const html = [
        "<!DOCTYPE html>",
        '<html lang="id"><head><meta charset="UTF-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        "<title>DAMAI KANTIN \u2014 " + title + "</title>",
        "<style>",
        "* { margin: 0; padding: 0; box-sizing: border-box; }",
        "body { font-family: 'Segoe UI', Arial, sans-serif; margin: 30px; color: #072122; }",
        ".header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #013434; padding-bottom: 15px; }",
        ".header h1 { font-size: 24px; color: #013434; font-weight: bold; }",
        ".header h2 { font-size: 16px; color: #072122; margin-top: 5px; }",
        ".header .meta { font-size: 12px; color: #666; margin-top: 8px; }",
        "table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 11px; }",
        "th { background-color: #013434; color: #ffffff; padding: 10px 8px; text-align: left; font-weight: 600; }",
        "td { border: 1px solid #ddd; padding: 8px; }",
        "tr:nth-child(even) { background-color: #eadfc7; }",
        ".total-section { margin-top: 20px; text-align: right; }",
        ".total-section p { font-size: 13px; margin-top: 5px; }",
        ".total-amount { font-size: 16px; font-weight: bold; color: #013434; }",
        ".footer { margin-top: 40px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }",
        "@media print { body { margin: 10px; } table { font-size: 9px; } th, td { padding: 4px; } }",
        "</style></head><body>",
        '<div class="header">',
        "<h1>DAMAI KANTIN</h1>",
        "<h2>" + title + "</h2>",
        '<p class="meta">Tanggal Cetak: ' + new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) + periodInfo + "</p>",
        "</div>",
        tableHtml,
        '<div class="total-section">',
        "<p>Total Record: " + data.length + "</p>",
        totalHtml,
        "</div>",
        '<div class="footer">',
        "<p>DAMAI KANTIN \u2014 Sistem Manajemen Bisnis</p>",
        "<p>Dicetak pada: " + new Date().toLocaleString("id-ID") + " | Oleh: " + user.name + "</p>",
        "</div>",
        "<script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>",
        "</body></html>",
      ].join("\n")

      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": 'inline; filename="DAMAI_KANTIN_' + reportType.toUpperCase() + '.html"',
        },
      })
    }
  } catch (error) {
    console.error("Export error:", error)
    return NextResponse.json({ error: "Gagal generate laporan" }, { status: 500 })
  }
}
