// All permissions in the system
export const PERMISSIONS = {
  // Dashboard
  DASHBOARD_VIEW: "dashboard.view",

  // Finance - Income
  FINANCE_INCOME_VIEW: "finance.income.view",
  FINANCE_INCOME_CREATE: "finance.income.create",
  FINANCE_INCOME_EDIT: "finance.income.edit",
  FINANCE_INCOME_VOID: "finance.income.void",

  // Finance - Expense
  FINANCE_EXPENSE_VIEW: "finance.expense.view",
  FINANCE_EXPENSE_CREATE: "finance.expense.create",
  FINANCE_EXPENSE_EDIT: "finance.expense.edit",
  FINANCE_EXPENSE_VOID: "finance.expense.void",

  // Finance - Cash Flow & Recap
  FINANCE_CASHFLOW_VIEW: "finance.cashflow.view",
  FINANCE_RECAP_VIEW: "finance.recap.view",

  // Finance - Export
  FINANCE_EXPORT: "finance.export",

  // Employees
  EMPLOYEES_VIEW: "employees.view",
  EMPLOYEES_CREATE: "employees.create",
  EMPLOYEES_EDIT: "employees.edit",
  EMPLOYEES_ARCHIVE: "employees.archive",

  // Attendance
  ATTENDANCE_VIEW: "attendance.view",
  ATTENDANCE_CREATE: "attendance.create",
  ATTENDANCE_EDIT: "attendance.edit",

  // Loans
  LOANS_VIEW: "loans.view",
  LOANS_CREATE: "loans.create",
  LOANS_APPROVE: "loans.approve",
  LOANS_PAYMENT_CREATE: "loans.payment.create",

  // Assets
  ASSETS_VIEW: "assets.view",
  ASSETS_CREATE: "assets.create",
  ASSETS_EDIT: "assets.edit",
  ASSETS_ARCHIVE: "assets.archive",

  // Operations
  OPERATIONS_VIEW: "operations.view",
  OPERATIONS_CREATE: "operations.create",
  OPERATIONS_EDIT: "operations.edit",

  // Reports
  REPORTS_VIEW: "reports.view",
  REPORTS_EXPORT: "reports.export",

  // Business Units
  BUSINESS_VIEW: "business.view",

  // Users
  USERS_VIEW: "users.view",
  USERS_CREATE: "users.create",
  USERS_EDIT: "users.edit",
  USERS_DISABLE: "users.disable",

  // Audit
  AUDIT_VIEW: "audit.view",

  // Settings
  SETTINGS_VIEW: "settings.view",
  SETTINGS_MANAGE: "settings.manage",

  // LAPOR SAMA PAKWA
  REPORT_SUBMIT: "report.submit",
  REPORT_VIEW_OWN: "report.view.own",
  REPORT_VIEW_ALL: "report.view.all",
  REPORT_REVIEW: "report.review",
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

// Role Groups
export type RoleGroup = "OWNER" | "FINANCE" | "DEV" | "RELIABILITY" | "CREW"

// Role → Group mapping
export const ROLE_GROUPS: Record<string, RoleGroup> = {
  OWNER: "OWNER",
  FINANCE: "FINANCE",
  DEVELOPER: "DEV",
  RELIABILITY: "RELIABILITY",
  CREW: "CREW",
}

// Role Group → Permissions mapping
export const ROLE_GROUP_PERMISSIONS: Record<RoleGroup, Permission[]> = {
  OWNER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.FINANCE_INCOME_VIEW,
    PERMISSIONS.FINANCE_INCOME_CREATE,
    PERMISSIONS.FINANCE_INCOME_EDIT,
    PERMISSIONS.FINANCE_INCOME_VOID,
    PERMISSIONS.FINANCE_EXPENSE_VIEW,
    PERMISSIONS.FINANCE_EXPENSE_CREATE,
    PERMISSIONS.FINANCE_EXPENSE_EDIT,
    PERMISSIONS.FINANCE_EXPENSE_VOID,
    PERMISSIONS.FINANCE_CASHFLOW_VIEW,
    PERMISSIONS.FINANCE_RECAP_VIEW,
    PERMISSIONS.FINANCE_EXPORT,
    PERMISSIONS.EMPLOYEES_VIEW,
    PERMISSIONS.EMPLOYEES_CREATE,
    PERMISSIONS.EMPLOYEES_EDIT,
    PERMISSIONS.EMPLOYEES_ARCHIVE,
    PERMISSIONS.ATTENDANCE_VIEW,
    PERMISSIONS.ATTENDANCE_CREATE,
    PERMISSIONS.ATTENDANCE_EDIT,
    PERMISSIONS.LOANS_VIEW,
    PERMISSIONS.LOANS_CREATE,
    PERMISSIONS.LOANS_APPROVE,
    PERMISSIONS.LOANS_PAYMENT_CREATE,
    PERMISSIONS.ASSETS_VIEW,
    PERMISSIONS.ASSETS_CREATE,
    PERMISSIONS.ASSETS_EDIT,
    PERMISSIONS.ASSETS_ARCHIVE,
    PERMISSIONS.OPERATIONS_VIEW,
    PERMISSIONS.OPERATIONS_CREATE,
    PERMISSIONS.OPERATIONS_EDIT,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.BUSINESS_VIEW,
    PERMISSIONS.USERS_VIEW,
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_EDIT,
    PERMISSIONS.USERS_DISABLE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_MANAGE,
    PERMISSIONS.REPORT_SUBMIT,
    PERMISSIONS.REPORT_VIEW_OWN,
    PERMISSIONS.REPORT_VIEW_ALL,
    PERMISSIONS.REPORT_REVIEW,
  ],
  FINANCE: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.FINANCE_INCOME_VIEW,
    PERMISSIONS.FINANCE_INCOME_CREATE,
    PERMISSIONS.FINANCE_INCOME_EDIT,
    PERMISSIONS.FINANCE_INCOME_VOID,
    PERMISSIONS.FINANCE_EXPENSE_VIEW,
    PERMISSIONS.FINANCE_EXPENSE_CREATE,
    PERMISSIONS.FINANCE_EXPENSE_EDIT,
    PERMISSIONS.FINANCE_EXPENSE_VOID,
    PERMISSIONS.FINANCE_CASHFLOW_VIEW,
    PERMISSIONS.FINANCE_RECAP_VIEW,
    PERMISSIONS.FINANCE_EXPORT,
    PERMISSIONS.EMPLOYEES_VIEW,
    PERMISSIONS.ATTENDANCE_VIEW,
    PERMISSIONS.LOANS_VIEW,
    PERMISSIONS.LOANS_CREATE,
    PERMISSIONS.LOANS_PAYMENT_CREATE,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.BUSINESS_VIEW,
  ],
  DEV: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.BUSINESS_VIEW,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_MANAGE,
  ],
  RELIABILITY: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ATTENDANCE_VIEW,
    PERMISSIONS.ATTENDANCE_CREATE,
    PERMISSIONS.ATTENDANCE_EDIT,
    PERMISSIONS.ASSETS_VIEW,
    PERMISSIONS.ASSETS_CREATE,
    PERMISSIONS.ASSETS_EDIT,
    PERMISSIONS.OPERATIONS_VIEW,
    PERMISSIONS.OPERATIONS_CREATE,
    PERMISSIONS.OPERATIONS_EDIT,
    PERMISSIONS.BUSINESS_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.REPORT_SUBMIT,
    PERMISSIONS.REPORT_VIEW_OWN,
  ],
  CREW: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ATTENDANCE_VIEW,
    PERMISSIONS.ASSETS_VIEW,
    PERMISSIONS.OPERATIONS_VIEW,
    PERMISSIONS.BUSINESS_VIEW,
    PERMISSIONS.REPORT_SUBMIT,
    PERMISSIONS.REPORT_VIEW_OWN,
  ],
}

// Backward-compatible role name → permissions mapping
export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  OWNER: ROLE_GROUP_PERMISSIONS.OWNER,
  FINANCE: ROLE_GROUP_PERMISSIONS.FINANCE,
  DEVELOPER: ROLE_GROUP_PERMISSIONS.DEV,
  RELIABILITY: ROLE_GROUP_PERMISSIONS.RELIABILITY,
  CREW: ROLE_GROUP_PERMISSIONS.CREW,
  // Legacy aliases
  DEV: ROLE_GROUP_PERMISSIONS.DEV,
}

// Privilege hierarchy — higher index = more privileged
const ROLE_HIERARCHY: string[] = ["CREW", "RELIABILITY", "FINANCE", "DEV", "OWNER"]

// Determine which roles a given role can create/manage
export function canManageRole(actorRole: string, targetRole: string): boolean {
  const actorGroup = ROLE_GROUPS[actorRole] || ROLE_GROUPS[actorRole as keyof typeof ROLE_GROUPS]
  const targetGroup = ROLE_GROUPS[targetRole] || ROLE_GROUPS[targetRole as keyof typeof ROLE_GROUPS]

  if (!actorGroup || !targetGroup) return false
  if (actorGroup === "OWNER") return true

  const actorIdx = ROLE_HIERARCHY.indexOf(actorGroup)
  const targetIdx = ROLE_HIERARCHY.indexOf(targetGroup)

  // Can only manage roles at same or lower level
  return actorIdx > targetIdx
}

export function hasPermission(roleName: string, permission: Permission): boolean {
  const group = ROLE_GROUPS[roleName]
  if (!group) {
    // Try legacy lookup
    const rolePerms = ROLE_PERMISSIONS[roleName]
    if (!rolePerms) return false
    return rolePerms.includes(permission)
  }
  const rolePerms = ROLE_GROUP_PERMISSIONS[group]
  if (!rolePerms) return false
  return rolePerms.includes(permission)
}

export function getRolePermissions(roleName: string): Permission[] {
  const group = ROLE_GROUPS[roleName]
  if (group) return ROLE_GROUP_PERMISSIONS[group] || []
  return ROLE_PERMISSIONS[roleName] || []
}

export function getRoleGroup(roleName: string): RoleGroup | null {
  return ROLE_GROUPS[roleName] || null
}

// Scope level based on role group
export type ScopeLevel = "global" | "multi" | "single"

export function getScopeLevel(roleName: string): ScopeLevel {
  const group = ROLE_GROUPS[roleName]
  if (group === "OWNER" || group === "DEV") return "global"
  if (group === "CREW") return "single"
  return "multi" // FINANCE, RELIABILITY
}
