# RBAC Matrix — DAMAI KANTIN

## Role Groups

| Role Group | Roles | Scope Level |
|------------|-------|-------------|
| OWNER | Owner | All business units |
| FINANCE | Finance | Assigned business units (or all) |
| DEV | Developer | System-wide |
| RELIABILITY | Reliability | Assigned business units |
| CREW | Crew | Single business unit only |

## Permission Matrix

### Dashboard

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| dashboard.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| dashboard.workspace | /dashboard | /workspace/finance | /workspace/dev | /workspace/reliability | /workspace/crew |

### Finance

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| finance.income.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.income.create | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.income.edit | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.income.void | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.expense.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.expense.create | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.expense.edit | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.expense.void | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.cashflow.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.recap.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| finance.export | ✅ | ✅ | ❌ | ❌ | ❌ |

### Employees

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| employees.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| employees.create | ✅ | ❌ | ❌ | ❌ | ❌ |
| employees.edit | ✅ | ❌ | ❌ | ❌ | ❌ |
| employees.archive | ✅ | ❌ | ❌ | ❌ | ❌ |

### Attendance

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| attendance.view | ✅ | ✅ | ❌ | ✅ | ✅ (own unit) |
| attendance.create | ✅ | ❌ | ❌ | ✅ | ❌ |
| attendance.edit | ✅ | ❌ | ❌ | ✅ | ❌ |

### Loans

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| loans.view | ✅ | ✅ | ❌ | ❌ | ❌ |
| loans.create | ✅ | ✅ | ❌ | ❌ | ❌ |
| loans.approve | ✅ | ❌ | ❌ | ❌ | ❌ |
| loans.payment.create | ✅ | ✅ | ❌ | ❌ | ❌ |

### Assets

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| assets.view | ✅ | ❌ | ❌ | ✅ | ✅ (own unit) |
| assets.create | ✅ | ❌ | ❌ | ✅ | ❌ |
| assets.edit | ✅ | ❌ | ❌ | ✅ | ❌ |
| assets.archive | ✅ | ❌ | ❌ | ❌ | ❌ |

### Operations

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| operations.view | ✅ | ❌ | ❌ | ✅ | ✅ (own unit) |
| operations.create | ✅ | ❌ | ❌ | ✅ | ❌ |
| operations.edit | ✅ | ❌ | ❌ | ✅ | ❌ |

### Reports

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| reports.view | ✅ | ✅ | ❌ | ✅ | ❌ |
| reports.export | ✅ | ✅ | ❌ | ❌ | ❌ |

### Business Units

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| business.view | ✅ | ✅ | ✅ | ✅ | ✅ (own unit) |

### Users

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| users.view | ✅ | ❌ | ❌ | ❌ | ❌ |
| users.create | ✅ | ❌ | ❌ | ❌ | ❌ |
| users.edit | ✅ | ❌ | ❌ | ❌ | ❌ |
| users.disable | ✅ | ❌ | ❌ | ❌ | ❌ |

### Audit

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| audit.view | ✅ | ❌ | ✅ | ❌ | ❌ |

### Settings

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| settings.view | ✅ | ❌ | ✅ | ❌ | ❌ |
| settings.manage | ✅ | ❌ | ✅ | ❌ | ❌ |

### LAPOR SAMA PAKWA

| Permission | Owner | Finance | Dev | Reliability | Crew |
|------------|-------|---------|-----|-------------|------|
| report.view.all | ✅ | ❌ | ❌ | ❌ | ❌ |
| report.submit | ✅ | ❌ | ❌ | ✅ | ✅ |
| report.view.own | ✅ | ❌ | ❌ | ✅ | ✅ |
| report.review | ✅ | ❌ | ❌ | ❌ | ❌ |

## Privilege Escalation Prevention

1. **Self-role modification**: BLOCKED — no user can change their own role
2. **Role escalation**: A user cannot create a role higher than their own
   - FINANCE cannot create OWNER
   - DEV cannot create OWNER
   - RELIABILITY cannot create FINANCE or OWNER
   - CREW cannot create any user
3. **Permission grant**: Users cannot grant permissions they don't possess
4. **Scope escalation**: Users cannot access business units outside their scope
5. **Owner safeguard**: Only OWNER can create or modify OWNER users
