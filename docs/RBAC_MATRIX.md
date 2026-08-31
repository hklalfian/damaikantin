# DAMAI KANTIN — RBAC Matrix

## 1. Architecture

```
User → Role → Permissions
```

Every server-side request checks: `user has required permission`. Client-side menu visibility is derived from permissions but is NOT the authorization boundary.

## 2. Role Definitions

| Role | Description |
|------|-------------|
| OWNER | Full business access to all modules |
| FINANCE | Financial operations, employee loans, reports |
| DEV | Technical configuration, system monitoring, audit |

## 3. Permissions

### Dashboard
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| dashboard.view | ✓ | ✓ | ✓ |

### Finance — Income
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| finance.income.view | ✓ | ✓ | ✗ |
| finance.income.create | ✓ | ✓ | ✗ |
| finance.income.edit | ✓ | ✓ | ✗ |
| finance.income.void | ✓ | ✓ | ✗ |

### Finance — Expense
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| finance.expense.view | ✓ | ✓ | ✗ |
| finance.expense.create | ✓ | ✓ | ✗ |
| finance.expense.edit | ✓ | ✓ | ✗ |
| finance.expense.void | ✓ | ✓ | ✗ |

### Finance — Cash Flow & Recap
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| finance.cashflow.view | ✓ | ✓ | ✗ |
| finance.recap.view | ✓ | ✓ | ✗ |

### Finance — Export
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| finance.export | ✓ | ✓ | ✗ |

### Employees
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| employees.view | ✓ | ✓ | ✗ |
| employees.create | ✓ | ✗ | ✗ |
| employees.edit | ✓ | ✗ | ✗ |
| employees.archive | ✓ | ✗ | ✗ |

### Attendance
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| attendance.view | ✓ | ✓ | ✗ |
| attendance.create | ✓ | ✗ | ✗ |
| attendance.edit | ✓ | ✗ | ✗ |

### Loans
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| loans.view | ✓ | ✓ | ✗ |
| loans.create | ✓ | ✓ | ✗ |
| loans.approve | ✓ | ✗ | ✗ |
| loans.payment.create | ✓ | ✓ | ✗ |

### Assets
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| assets.view | ✓ | ✗ | ✗ |
| assets.create | ✓ | ✗ | ✗ |
| assets.edit | ✓ | ✗ | ✗ |
| assets.archive | ✓ | ✗ | ✗ |

### Operations
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| operations.view | ✓ | ✗ | ✗ |
| operations.create | ✓ | ✗ | ✗ |
| operations.edit | ✓ | ✗ | ✗ |

### Reports
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| reports.view | ✓ | ✓ | ✗ |
| reports.export | ✓ | ✓ | ✗ |

### Business Units
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| business.view | ✓ | ✓ | ✗ |

### Users
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| users.view | ✓ | ✗ | ✗ |
| users.create | ✓ | ✗ | ✗ |
| users.edit | ✓ | ✗ | ✗ |
| users.disable | ✓ | ✗ | ✗ |

### Audit
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| audit.view | ✓ | ✗ | ✓ |

### Settings
| Permission | Owner | Finance | Dev |
|-----------|-------|---------|-----|
| settings.view | ✓ | ✗ | ✓ |
| settings.manage | ✓ | ✗ | ✓ |

## 4. Complete Permission List

```
dashboard.view

finance.income.view
finance.income.create
finance.income.edit
finance.income.void

finance.expense.view
finance.expense.create
finance.expense.edit
finance.expense.void

finance.cashflow.view
finance.recap.view
finance.export

employees.view
employees.create
employees.edit
employees.archive

attendance.view
attendance.create
attendance.edit

loans.view
loans.create
loans.approve
loans.payment.create

assets.view
assets.create
assets.edit
assets.archive

operations.view
operations.create
operations.edit

reports.view
reports.export

business.view

users.view
users.create
users.edit
users.disable

audit.view

settings.view
settings.manage

exports.generate
```

## 5. Authorization Enforcement Points

1. **Middleware** (middleware.ts): Route-level protection for `/dashboard/*`, `/finance/*`, etc.
2. **Server Actions**: Each action verifies permission before executing business logic
3. **API Routes**: Each route handler checks permission before processing
4. **Server Components**: Data fetching checks permission at service layer
