# Role Workspaces — DAMAI KANTIN

## Role Group Architecture

```
OWNER (Pakwa/Bos)
├── Full access to all modules
├── All business units
├── User management & RBAC
├── Audit logs
└── LAPOR SAMA PAKWA (view all reports)

FINANCE
├── Finance modules (income, expense, cashflow, recap)
├── Employee loans
├── Reports & export
├── Scope: assigned business units (or all if not scoped)
└── Cannot: manage users, change roles, access audit logs

DEVELOPER (DEV)
├── System settings & configuration
├── Audit logs (read-only)
├── Technical diagnostics
├── Scope: system-wide (no business unit restriction)
└── Cannot: financial mutations, employee management

RELIABILITY
├── Operations (mobility, electricity)
├── Assets (view, edit status)
├── Business unit operational status
├── Scope: assigned business units
├── LAPOR SAMA PAKWA (submit operational reports)
└── Cannot: financial records, user management

CREW
├── Attendance (view own, clock in/out)
├── Limited operations view for assigned unit
├── LAPOR SAMA PAKWA (submit daily reports)
├── Scope: SINGLE assigned business unit only
├── Cannot: financial, assets, loans, user mgmt
└── Workspace: /workspace/crew
```

## Role Definitions

### OWNER (Group: OWNER)
- **Dashboard**: Full dashboard with all KPIs
- **Route**: `/dashboard`
- **Scope**: ALL business units
- **Can do**: Everything

### FINANCE (Group: FINANCE)
- **Dashboard**: Financial summary dashboard
- **Route**: `/workspace/finance`
- **Scope**: Assigned business units (default: all)
- **Can do**: Income, expense, cash flow, recap, loans, reports, exports
- **Cannot**: User management, audit, settings, role changes

### DEVELOPER (Group: DEV)
- **Dashboard**: System health & diagnostics dashboard
- **Route**: `/workspace/dev`
- **Scope**: System-wide
- **Can do**: Settings, audit logs, system config
- **Cannot**: Financial mutations, employee CRUD

### RELIABILITY (Group: RELIABILITY)
- **Dashboard**: Operations & asset monitoring dashboard
- **Route**: `/workspace/reliability`
- **Scope**: Assigned business units
- **Can do**: Mobility, electricity, asset status, operational status
- **Cannot**: Financial records, user management, loan approvals
- **Reports**: Can submit operational reports via LAPOR SAMA PAKWA

### CREW (Group: CREW)
- **Dashboard**: Personal workspace dashboard
- **Route**: `/workspace/crew`
- **Scope**: SINGLE assigned business unit only
- **Can do**: View attendance, clock in/out, submit daily reports
- **Cannot**: Anything outside their business unit
- **Reports**: Can submit daily activity reports via LAPOR SAMA PAKWA

## Business Unit Scoping

### How Scope Works

1. **Owner**: Sees ALL business units, no restrictions
2. **Finance**: Sees data for assigned business units. If no assignment → sees all.
3. **Developer**: Sees system-wide data, not scoped by business unit
4. **Reliability**: Sees data for assigned business units only
5. **Crew**: Sees data for their SINGLE assigned business unit only

### Scope Assignment

- Users are assigned to business units via `UserBusinessUnit` junction table
- A user can be assigned to multiple units (except Crew, which is single)
- Unassigned users with OWNER/DEV roles see all data
- Unassigned FINANCE/RELIABILITY users see all data (backward compatible)
- Crew MUST have exactly one business unit assignment

## Server-Side Authorization Rules

### Rule 1: Permission Check
Every API endpoint must verify the user has the required permission for the action.

### Rule 2: Scope Check
For data operations, the system must filter results based on the user's business unit scope.

### Rule 3: Privilege Escalation Prevention
- No user can modify their own role
- No user can grant permissions they don't have
- FINANCE cannot create OWNER users
- DEV cannot create OWNER users
- Only OWNER can create OWNER users

### Rule 4: Data Isolation
- Crew members can only see/create data within their assigned business unit
- Attempting to access another business unit's data returns 403
- API payloads that reference unscoped business unit IDs are rejected

## LAPOR SAMA PAKWA

See `LAPOR_SAMA_PAKWA.md` for the full reporting system specification.
