/**
 * Scope utilities — pure functions, no server action directive.
 * Import this from both server and client contexts as needed.
 */
import { getScopeLevel, type ScopeLevel } from "@/lib/permissions"

interface ScopeUser {
  role: string
  roleGroup: string
  businessUnitIds: string[]
  scopeLevel: ScopeLevel
}

/**
 * Get the Prisma where clause for business-unit-scoped queries.
 * Returns {} (no filter) for global scope, or { businessUnitId: { in: [...] } } for scoped roles.
 */
export function getScopeFilter(user: ScopeUser): Record<string, unknown> {
  if (user.scopeLevel === "global") {
    return {}
  }

  if (user.businessUnitIds.length === 0) {
    if (user.scopeLevel === "single") {
      return { businessUnitId: "NONE_EXISTS" } // Forces empty results
    }
    return {}
  }

  if (user.scopeLevel === "single") {
    return { businessUnitId: user.businessUnitIds[0] }
  }

  // multi scope
  return { businessUnitId: { in: user.businessUnitIds } }
}

/**
 * Verify that a specific business unit ID is within the user's scope.
 */
export function isWithinScope(user: ScopeUser, businessUnitId: string): boolean {
  if (user.scopeLevel === "global") return true
  if (user.businessUnitIds.length === 0 && user.scopeLevel !== "single") return true
  return user.businessUnitIds.includes(businessUnitId)
}

/**
 * Get the Prisma where clause combining scope filter with additional conditions.
 */
export function scopedWhere(user: ScopeUser, additionalWhere: Record<string, unknown> = {}): Record<string, unknown> {
  const scopeFilter = getScopeFilter(user)
  return {
    ...additionalWhere,
    ...scopeFilter,
  }
}

// ========== Employee financial data authorization ==========

/**
 * Roles that can see ALL employees' salary, bonus, and loan amounts.
 * Owner, Finance, Developer — full visibility.
 * Crew, Reliability — can only see their OWN financial data.
 */
const FINANCIAL_ROLES = new Set(["OWNER", "FINANCE", "DEVELOPER", "DEV"])

/**
 * Can the user see financial data (salary, bonus, loan amounts) for OTHER employees?
 */
export function canViewAllFinancialData(roleName: string): boolean {
  return FINANCIAL_ROLES.has(roleName.toUpperCase())
}

/**
 * For a non-privileged user, return the employee record IDs they can see financial data for.
 * If the user has an Employee profile linked via linkedUserId, they can see their own data.
 * Otherwise, return empty array (cannot see any financial data).
 */
export function getFinancialDataScope(roleName: string, userEmployeeId: string | null): string[] {
  if (canViewAllFinancialData(roleName)) {
    return [] // empty = no filter, see all
  }
  if (userEmployeeId) {
    return [userEmployeeId] // only their own
  }
  return ["__NONE__"] // cannot see any
}

/**
 * Filter loan items: hide sensitive amounts for non-privileged roles unless it's the user's own loan.
 */
export function filterLoanForPrivacy(
  loans: Array<{ employeeId: string; principalAmount: unknown; installmentAmount: unknown; remainingBalance: unknown; [key: string]: unknown }>,
  roleName: string,
  userEmployeeId: string | null,
): Array<Record<string, unknown>> {
  if (canViewAllFinancialData(roleName)) {
    return loans.map((l) => ({ ...l })) as Array<Record<string, unknown>>
  }

  return loans.map((loan) => {
    const isOwn = userEmployeeId && loan.employeeId === userEmployeeId
    const result: Record<string, unknown> = { ...loan }
    if (!isOwn) {
      result.principalAmount = null
      result.installmentAmount = null
      result.remainingBalance = null
      result.payments = []
      result._redacted = true
    }
    return result
  })
}

/**
 * Filter employee data: hide salary/bonus for non-privileged roles unless viewing self.
 */
export function filterEmployeeForPrivacy(
  employee: Record<string, unknown> & { id?: string },
  roleName: string,
  userEmployeeId: string | null,
): Record<string, unknown> {
  if (canViewAllFinancialData(roleName)) {
    return employee
  }
  const isOwn = userEmployeeId && employee.id === userEmployeeId
  if (isOwn) {
    return employee // can see own salary/bonus
  }
  const filtered = { ...employee }
  filtered.salary = null
  filtered.bonus = null
  return filtered
}
