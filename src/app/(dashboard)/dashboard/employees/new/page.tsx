import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { hasPermission } from "@/lib/permissions"
import { getBusinessUnits } from "@/lib/queries"
import AddEmployeeForm from "@/components/add-employee-form"

export default async function NewEmployeePage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const role = (session.user as { role: string }).role
  if (!hasPermission(role, "employees.create")) {
    redirect("/dashboard")
  }

  const businessUnits = await getBusinessUnits()

  return <AddEmployeeForm businessUnits={businessUnits} />
}
