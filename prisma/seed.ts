import { PrismaClient, UserRoleStatus, EmploymentStatus, AttendanceStatus, LoanStatus, AssetStatus, PaymentMethod, TransactionStatus, BusinessUnitStatus } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding DAMAI KANTIN database...")

  // Create roles
  const ownerRole = await prisma.role.upsert({
    where: { name: "OWNER" },
    update: {},
    create: {
      name: "OWNER",
      description: "Full business access to all modules",
    },
  })

  const financeRole = await prisma.role.upsert({
    where: { name: "FINANCE" },
    update: {},
    create: {
      name: "FINANCE",
      description: "Financial operations, employee loans, reports",
    },
  })

  const devRole = await prisma.role.upsert({
    where: { name: "DEVELOPER" },
    update: {},
    create: {
      name: "DEVELOPER",
      description: "Technical configuration, system monitoring, audit",
    },
  })

  const reliabilityRole = await prisma.role.upsert({
    where: { name: "RELIABILITY" },
    update: {},
    create: {
      name: "RELIABILITY",
      description: "Operations, assets, mobility, electricity monitoring",
    },
  })

  const crewRole = await prisma.role.upsert({
    where: { name: "CREW" },
    update: {},
    create: {
      name: "CREW",
      description: "Operational staff, attendance, daily reports",
    },
  })

  console.log("Roles created")

  // Create permissions
  const permissions = [
    { name: "dashboard.view", module: "dashboard", description: "View dashboard" },
    { name: "finance.income.view", module: "finance", description: "View income" },
    { name: "finance.income.create", module: "finance", description: "Create income" },
    { name: "finance.income.edit", module: "finance", description: "Edit income" },
    { name: "finance.income.void", module: "finance", description: "Void income" },
    { name: "finance.expense.view", module: "finance", description: "View expense" },
    { name: "finance.expense.create", module: "finance", description: "Create expense" },
    { name: "finance.expense.edit", module: "finance", description: "Edit expense" },
    { name: "finance.expense.void", module: "finance", description: "Void expense" },
    { name: "finance.cashflow.view", module: "finance", description: "View cash flow" },
    { name: "finance.recap.view", module: "finance", description: "View recap" },
    { name: "finance.export", module: "finance", description: "Export finance data" },
    { name: "employees.view", module: "employees", description: "View employees" },
    { name: "employees.create", module: "employees", description: "Create employee" },
    { name: "employees.edit", module: "employees", description: "Edit employee" },
    { name: "employees.archive", module: "employees", description: "Archive employee" },
    { name: "attendance.view", module: "attendance", description: "View attendance" },
    { name: "attendance.create", module: "attendance", description: "Create attendance" },
    { name: "attendance.edit", module: "attendance", description: "Edit attendance" },
    { name: "loans.view", module: "loans", description: "View loans" },
    { name: "loans.create", module: "loans", description: "Create loan" },
    { name: "loans.approve", module: "loans", description: "Approve loan" },
    { name: "loans.payment.create", module: "loans", description: "Create loan payment" },
    { name: "assets.view", module: "assets", description: "View assets" },
    { name: "assets.create", module: "assets", description: "Create asset" },
    { name: "assets.edit", module: "assets", description: "Edit asset" },
    { name: "assets.archive", module: "assets", description: "Archive asset" },
    { name: "operations.view", module: "operations", description: "View operations" },
    { name: "operations.create", module: "operations", description: "Create operation" },
    { name: "operations.edit", module: "operations", description: "Edit operation" },
    { name: "reports.view", module: "reports", description: "View reports" },
    { name: "reports.export", module: "reports", description: "Export reports" },
    { name: "business.view", module: "business", description: "View business units" },
    { name: "users.view", module: "users", description: "View users" },
    { name: "users.create", module: "users", description: "Create user" },
    { name: "users.edit", module: "users", description: "Edit user" },
    { name: "users.disable", module: "users", description: "Disable user" },
    { name: "audit.view", module: "audit", description: "View audit logs" },
    { name: "settings.view", module: "settings", description: "View settings" },
    { name: "settings.manage", module: "settings", description: "Manage settings" },
    { name: "exports.generate", module: "exports", description: "Generate exports" },
  ]

  const createdPermissions = []
  for (const perm of permissions) {
    const p = await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    })
    createdPermissions.push(p)
  }

  console.log(`${createdPermissions.length} permissions created`)

  // Add report permissions
  const reportPerms = [
    { name: "report.submit", module: "reports", description: "Submit reports" },
    { name: "report.view.own", module: "reports", description: "View own reports" },
    { name: "report.view.all", module: "reports", description: "View all reports" },
    { name: "report.review", module: "reports", description: "Review reports" },
  ]

  for (const perm of reportPerms) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    })
  }

  // Assign permissions to roles
  const ownerPermNames = [
    ...permissions.map((p) => p.name),
    ...reportPerms.map((p) => p.name),
  ]
  const financePermNames = [
    "dashboard.view", "finance.income.view", "finance.income.create", "finance.income.edit",
    "finance.income.void", "finance.expense.view", "finance.expense.create", "finance.expense.edit",
    "finance.expense.void", "finance.cashflow.view", "finance.recap.view", "finance.export",
    "employees.view", "attendance.view", "loans.view", "loans.create", "loans.payment.create",
    "reports.view", "reports.export", "business.view",
  ]
  const devPermNames = ["dashboard.view", "audit.view", "settings.view", "settings.manage", "business.view"]
  const reliabilityPermNames = [
    "dashboard.view", "attendance.view", "attendance.create", "attendance.edit",
    "assets.view", "assets.create", "assets.edit",
    "operations.view", "operations.create", "operations.edit",
    "business.view", "reports.view",
    "report.submit", "report.view.own",
  ]
  const crewPermNames = [
    "dashboard.view", "attendance.view", "assets.view", "operations.view",
    "business.view",
    "report.submit", "report.view.own",
  ]

  // Clear existing role permissions
  await prisma.rolePermission.deleteMany()

  for (const permName of ownerPermNames) {
    const perm = await prisma.permission.findUnique({ where: { name: permName } })
    if (perm) {
      await prisma.rolePermission.create({
        data: { roleId: ownerRole.id, permissionId: perm.id },
      })
    }
  }

  for (const permName of financePermNames) {
    const perm = await prisma.permission.findUnique({ where: { name: permName } })
    if (perm) {
      await prisma.rolePermission.create({
        data: { roleId: financeRole.id, permissionId: perm.id },
      })
    }
  }

  for (const permName of devPermNames) {
    const perm = await prisma.permission.findUnique({ where: { name: permName } })
    if (perm) {
      await prisma.rolePermission.create({
        data: { roleId: devRole.id, permissionId: perm.id },
      })
    }
  }

  for (const permName of reliabilityPermNames) {
    const perm = await prisma.permission.findUnique({ where: { name: permName } })
    if (perm) {
      await prisma.rolePermission.create({
        data: { roleId: reliabilityRole.id, permissionId: perm.id },
      })
    }
  }

  for (const permName of crewPermNames) {
    const perm = await prisma.permission.findUnique({ where: { name: permName } })
    if (perm) {
      await prisma.rolePermission.create({
        data: { roleId: crewRole.id, permissionId: perm.id },
      })
    }
  }

  console.log("Role permissions assigned")

  // Create demo users - passwords from env or fallback for dev only
  const defaultPassword = process.env.SEED_PASSWORD || "ChangeMe123!"
  const passwordHash = await bcrypt.hash(defaultPassword, 12)

  const owner = await prisma.user.upsert({
    where: { email: "owner@damai-kantin.com" },
    update: {},
    create: {
      email: "owner@damai-kantin.com",
      name: "Owner Damai",
      password: passwordHash,
      roleId: ownerRole.id,
      status: UserRoleStatus.ACTIVE,
    },
  })

  const finance = await prisma.user.upsert({
    where: { email: "finance@damai-kantin.com" },
    update: {},
    create: {
      email: "finance@damai-kantin.com",
      name: "Finance Damai",
      password: passwordHash,
      roleId: financeRole.id,
      status: UserRoleStatus.ACTIVE,
    },
  })

  const dev = await prisma.user.upsert({
    where: { email: "dev@damai-kantin.com" },
    update: {},
    create: {
      email: "dev@damai-kantin.com",
      name: "Dev Damai",
      password: passwordHash,
      roleId: devRole.id,
      status: UserRoleStatus.ACTIVE,
    },
  })

  // Create reliability user
  const reliability = await prisma.user.upsert({
    where: { email: "reliability@damai-kantin.com" },
    update: {},
    create: {
      email: "reliability@damai-kantin.com",
      name: "Reliability Damai",
      password: passwordHash,
      roleId: reliabilityRole.id,
      status: UserRoleStatus.ACTIVE,
    },
  })

  // Create crew user
  const crew = await prisma.user.upsert({
    where: { email: "crew@damai-kantin.com" },
    update: {},
    create: {
      email: "crew@damai-kantin.com",
      name: "Crew Damai",
      password: passwordHash,
      roleId: crewRole.id,
      status: UserRoleStatus.ACTIVE,
    },
  })

  console.log("Demo users created")

  // Create business units
  const units = [
    { code: "CAFE_DAPUR", name: "Cafe & Dapur", description: "Cafe and kitchen operations" },
    { code: "MARKET", name: "Market", description: "Market operations" },
    { code: "FLYING_FOX", name: "Flying Fox", description: "Flying fox attraction" },
    { code: "ATV_SCOOTER", name: "ATV & Scooter", description: "ATV and scooter rentals" },
    { code: "KOLAM_RENANG", name: "Kolam Renang", description: "Kolam Renang operations" },
  ]

  const createdUnits = []
  for (const unit of units) {
    const u = await prisma.businessUnit.upsert({
      where: { code: unit.code },
      update: {},
      create: {
        ...unit,
        status: BusinessUnitStatus.OPERATIONAL,
      },
    })
    createdUnits.push(u)
  }

  console.log("Business units created")

  // Create employees
  const employees = [
    { employeeCode: "EMP001", fullName: "Ahmad Suharto", position: "Manager", role: "Manager", businessUnitIdx: 0 },
    { employeeCode: "EMP002", fullName: "Siti Nurhaliza", position: "Staff", role: "Staff", businessUnitIdx: 1 },
    { employeeCode: "EMP003", fullName: "Budi Santoso", position: "Operator", role: "Operator", businessUnitIdx: 2 },
    { employeeCode: "EMP004", fullName: "Dewi Lestari", position: "Staff", role: "Staff", businessUnitIdx: 3 },
    { employeeCode: "EMP005", fullName: "Eko Prasetyo", position: "Staff", role: "Staff", businessUnitIdx: 4 },
    { employeeCode: "EMP006", fullName: "Fitri Handayani", position: "Cashier", role: "Cashier", businessUnitIdx: 0 },
    { employeeCode: "EMP007", fullName: "Gunawan Wibowo", position: "Chef", role: "Chef", businessUnitIdx: 0 },
    { employeeCode: "EMP008", fullName: "Hana Permata", position: "Staff", role: "Staff", businessUnitIdx: 1 },
  ]

  const salaries = [8500000, 6000000, 5500000, 5500000, 5500000, 5000000, 7000000, 5000000]
  const bonuses = [1500000, 500000, 300000, 300000, 300000, 250000, 500000, 250000]

  const createdEmployees = []
  for (let idx = 0; idx < employees.length; idx++) {
    const emp = employees[idx]
    // Link crew user to EMP005 (Eko Prasetyo)
    const linkUserId = emp.employeeCode === "EMP005" ? crew.id : null
    const e = await prisma.employee.upsert({
      where: { employeeCode: emp.employeeCode },
      update: {},
      create: {
        employeeCode: emp.employeeCode,
        fullName: emp.fullName,
        phone: "081234567890",
        address: "Jl. Contoh No. 123",
        birthDate: new Date("1990-01-01"),
        joinDate: new Date("2024-01-01"),
        businessUnitId: createdUnits[emp.businessUnitIdx].id,
        position: emp.position,
        role: emp.role,
        employmentStatus: EmploymentStatus.ACTIVE,
        salary: salaries[idx],
        bonus: bonuses[idx],
        linkedUserId: linkUserId || undefined,
      },
    })
    createdEmployees.push(e)
  }

  console.log("Employees created")

  // Create income records
  const incomeCategories = ["Penjualan", "Service", "Sewa", "Lainnya"]
  const today = new Date()

  for (let i = 0; i < 30; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    // Create 1-3 income records per day
    const numRecords = Math.floor(Math.random() * 3) + 1
    for (let j = 0; j < numRecords; j++) {
      const unitIdx = Math.floor(Math.random() * createdUnits.length)
      await prisma.income.create({
        data: {
          transactionDate: date,
          businessUnitId: createdUnits[unitIdx].id,
          category: incomeCategories[Math.floor(Math.random() * incomeCategories.length)],
          description: `Pemasukan harian ${createdUnits[unitIdx].name}`,
          amount: Math.floor(Math.random() * 5000000) + 500000,
          paymentMethod: [PaymentMethod.CASH, PaymentMethod.TRANSFER, PaymentMethod.QRIS][
            Math.floor(Math.random() * 3)
          ],
          status: TransactionStatus.ACTIVE,
          createdById: owner.id,
        },
      })
    }
  }

  console.log("Income records created")

  // Create expense records
  const expenseCategories = ["Gaji", "Bahan Baku", "Listrik", "Air", "Maintenance", "Lainnya"]
  const vendors = ["Supplier A", "Supplier B", "PLN", "PDAM", "Toko Material"]

  for (let i = 0; i < 30; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    const numRecords = Math.floor(Math.random() * 2) + 1
    for (let j = 0; j < numRecords; j++) {
      const unitIdx = Math.floor(Math.random() * createdUnits.length)
      await prisma.expense.create({
        data: {
          transactionDate: date,
          businessUnitId: createdUnits[unitIdx].id,
          category: expenseCategories[Math.floor(Math.random() * expenseCategories.length)],
          description: `Pengeluaran ${createdUnits[unitIdx].name}`,
          amount: Math.floor(Math.random() * 3000000) + 200000,
          paymentMethod: [PaymentMethod.CASH, PaymentMethod.TRANSFER][
            Math.floor(Math.random() * 2)
          ],
          vendor: vendors[Math.floor(Math.random() * vendors.length)],
          status: TransactionStatus.ACTIVE,
          createdById: finance.id,
        },
      })
    }
  }

  console.log("Expense records created")

  // Create attendance records
  for (let i = 0; i < 30; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    for (const emp of createdEmployees) {
      const statuses = [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.ABSENT]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      const clockIn = new Date(date)
      clockIn.setHours(status === AttendanceStatus.LATE ? 9 : 8, Math.floor(Math.random() * 30))

      await prisma.attendance.create({
        data: {
          employeeId: emp.id,
          attendanceDate: date,
          clockIn: status !== AttendanceStatus.ABSENT ? clockIn : null,
          clockOut: status === AttendanceStatus.PRESENT ? new Date(date.setHours(17, 0)) : null,
          status,
          createdBy: owner.id,
        },
      })
    }
  }

  console.log("Attendance records created")

  // Create employee loans — include one for the crew-linked employee (EMP005)
  const loan1 = await prisma.employeeLoan.create({
    data: {
      employeeId: createdEmployees[0].id,
      loanDate: new Date("2026-07-01"),
      principalAmount: 5000000,
      installmentAmount: 500000,
      remainingBalance: 3500000,
      status: LoanStatus.ACTIVE,
      notes: "Pinjaman untuk kebutuhan mendadak",
      createdById: owner.id,
    },
  })

  // Loan for crew-linked employee (EMP005 = Eko Prasetyo)
  const crewLoan = await prisma.employeeLoan.create({
    data: {
      employeeId: createdEmployees[4].id,
      loanDate: new Date("2026-08-01"),
      principalAmount: 2000000,
      installmentAmount: 200000,
      remainingBalance: 1800000,
      status: LoanStatus.ACTIVE,
      notes: "Pinjaman crew untuk kebutuhan pribadi",
      createdById: owner.id,
    },
  })

  await prisma.employeeLoanPayment.create({
    data: {
      loanId: loan1.id,
      paymentDate: new Date("2026-07-15"),
      amount: 500000,
      notes: "Cicilan pertama",
      createdById: finance.id,
    },
  })

  await prisma.employeeLoanPayment.create({
    data: {
      loanId: loan1.id,
      paymentDate: new Date("2026-08-01"),
      amount: 500000,
      notes: "Cicilan kedua",
      createdById: finance.id,
    },
  })

  const loan2 = await prisma.employeeLoan.create({
    data: {
      employeeId: createdEmployees[1].id,
      loanDate: new Date("2026-08-01"),
      principalAmount: 3000000,
      installmentAmount: 300000,
      remainingBalance: 3000000,
      status: LoanStatus.PENDING,
      notes: "Pinjaman untuk pendidikan",
      createdById: owner.id,
    },
  })

  console.log("Employee loans created")

  // Create assets
  const assetData = [
    { assetCode: "AST001", name: "ATV Honda 150", category: "ATV", unitIdx: 3, condition: "Good", status: AssetStatus.ACTIVE, value: 35000000 },
    { assetCode: "AST002", name: "Scooter Honda Beat", category: "Scooter", unitIdx: 3, condition: "Good", status: AssetStatus.ACTIVE, value: 18000000 },
    { assetCode: "AST003", name: "Kompor Gas 4 Tungku", category: "Kitchen Equipment", unitIdx: 0, condition: "Good", status: AssetStatus.ACTIVE, value: 2500000 },
    { assetCode: "AST004", name: "Kulkas 2 Pintu", category: "Kitchen Equipment", unitIdx: 0, condition: "Fair", status: AssetStatus.ACTIVE, value: 5000000 },
    { assetCode: "AST005", name: "Meja Kasir", category: "Furniture", unitIdx: 1, condition: "Good", status: AssetStatus.ACTIVE, value: 1500000 },
    { assetCode: "AST006", name: "Flying Fox Kit", category: "Operational Equipment", unitIdx: 2, condition: "Good", status: AssetStatus.ACTIVE, value: 15000000 },
    { assetCode: "AST007", name: "Generator Set", category: "Electrical Equipment", unitIdx: 1, condition: "Needs Repair", status: AssetStatus.MAINTENANCE, value: 8000000 },
    { assetCode: "AST008", name: "Kursi Lipat (x20)", category: "Furniture", unitIdx: 4, condition: "Good", status: AssetStatus.ACTIVE, value: 2000000 },
  ]

  for (const asset of assetData) {
    await prisma.asset.upsert({
      where: { assetCode: asset.assetCode },
      update: {},
      create: {
        assetCode: asset.assetCode,
        name: asset.name,
        category: asset.category,
        businessUnitId: createdUnits[asset.unitIdx].id,
        condition: asset.condition,
        status: asset.status,
        purchaseDate: new Date("2024-01-01"),
        purchaseValue: asset.value,
        location: `Lokasi ${createdUnits[asset.unitIdx].name}`,
      },
    })
  }

  console.log("Assets created")

  // Create mobility records
  for (let i = 0; i < 14; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    // Market mobility
    await prisma.mobilityRecord.create({
      data: {
        businessUnitId: createdUnits[1].id,
        recordDate: date,
        status: ["Active", "Idle", "Maintenance"][Math.floor(Math.random() * 3)],
        usage: "Penggunaan kendaraan operasional",
        recordedById: owner.id,
      },
    })

    // Cafe mobility
    await prisma.mobilityRecord.create({
      data: {
        businessUnitId: createdUnits[0].id,
        recordDate: date,
        status: ["Active", "Idle"][Math.floor(Math.random() * 2)],
        usage: "Pengiriman bahan baku",
        recordedById: owner.id,
      },
    })
  }

  console.log("Mobility records created")

  // Create electricity records
  for (let i = 0; i < 14; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    // Market electricity
    await prisma.electricityRecord.create({
      data: {
        businessUnitId: createdUnits[1].id,
        recordDate: date,
        meterReading: 1000 + i * 10,
        usageReading: 10 + Math.floor(Math.random() * 5),
        notes: "Pencatatan meter harian",
        recordedById: owner.id,
      },
    })

    // Cafe electricity
    await prisma.electricityRecord.create({
      data: {
        businessUnitId: createdUnits[0].id,
        recordDate: date,
        meterReading: 2000 + i * 15,
        usageReading: 15 + Math.floor(Math.random() * 8),
        notes: "Pencatatan meter harian",
        recordedById: owner.id,
      },
    })
  }

  console.log("Electricity records created")

  console.log("\n✅ Seed completed successfully!")
  console.log("\nDemo credentials:")
  console.log("  Owner:  owner@damai-kantin.com")
  console.log("  Finance: finance@damai-kantin.com")
  console.log("  Dev:    dev@damai-kantin.com")
  console.log("\n⚠️  Change passwords after first login!")
}

main()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
