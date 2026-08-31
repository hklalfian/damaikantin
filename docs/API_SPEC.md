# DAMAI KANTIN — API Specification

## 1. Overview

All API endpoints follow RESTful conventions. Response format is consistent JSON with standard structure. Authentication via NextAuth session cookies.

## 2. Response Format

### Success
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error
```json
{
  "success": false,
  "error": "User-facing error message"
}
```

### Paginated
```json
{
  "success": true,
  "data": {
    "items": [ ... ],
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

## 3. Authentication Endpoints

### POST /api/auth/[...nextauth]
NextAuth.js handles login, logout, session management.

## 4. Dashboard

### GET /api/dashboard
**Permission:** `dashboard.view`
**Response:** KPI data, summaries, recent activity

## 5. Business Units

### GET /api/business-units
**Permission:** `business.view`
**Response:** List of business units with status

### GET /api/business-units/[id]
**Permission:** `business.view`
**Response:** Business unit detail with related data

## 6. Finance — Income

### GET /api/finance/income
**Permission:** `finance.income.view`
**Query params:** page, pageSize, startDate, endDate, businessUnitId, category, paymentMethod, search
**Response:** Paginated income records

### POST /api/finance/income
**Permission:** `finance.income.create`
**Body:** transactionDate, businessUnitId, category, description, amount, paymentMethod, reference
**Response:** Created income record

### PUT /api/finance/income/[id]
**Permission:** `finance.income.edit`
**Body:** Same as create (partial update)
**Response:** Updated income record

### POST /api/finance/income/[id]/void
**Permission:** `finance.income.void`
**Response:** Voided income record

## 7. Finance — Expense

### GET /api/finance/expense
**Permission:** `finance.expense.view`
**Query params:** page, pageSize, startDate, endDate, businessUnitId, category, paymentMethod, vendor, search
**Response:** Paginated expense records

### POST /api/finance/expense
**Permission:** `finance.expense.create`
**Body:** transactionDate, businessUnitId, category, description, amount, paymentMethod, vendor, reference
**Response:** Created expense record

### PUT /api/finance/expense/[id]
**Permission:** `finance.expense.edit`
**Response:** Updated expense record

### POST /api/finance/expense/[id]/void
**Permission:** `finance.expense.void`
**Response:** Voided expense record

## 8. Finance — Cash Flow

### GET /api/finance/cashflow
**Permission:** `finance.cashflow.view`
**Query params:** date, startDate, endDate, businessUnitId
**Response:** Opening balance, income total, expense total, closing balance

## 9. Finance — Recap

### GET /api/finance/recap
**Permission:** `finance.recap.view`
**Query params:** period (daily|weekly|monthly), date, businessUnitId
**Response:** Period summary with breakdowns

## 10. Employees

### GET /api/employees
**Permission:** `employees.view`
**Query params:** page, pageSize, businessUnitId, employmentStatus, search
**Response:** Paginated employees

### POST /api/employees
**Permission:** `employees.create`
**Body:** employeeCode, fullName, phone, address, birthDate, joinDate, businessUnitId, position, role, employmentStatus, emergencyContact, notes
**Response:** Created employee

### GET /api/employees/[id]
**Permission:** `employees.view`
**Response:** Employee detail

### PUT /api/employees/[id]
**Permission:** `employees.edit`
**Response:** Updated employee

### POST /api/employees/[id]/archive
**Permission:** `employees.archive`
**Response:** Archived employee (status → INACTIVE)

## 11. Attendance

### GET /api/employees/attendance
**Permission:** `attendance.view`
**Query params:** page, pageSize, employeeId, businessUnitId, startDate, endDate, status
**Response:** Paginated attendance records

### POST /api/employees/attendance
**Permission:** `attendance.create`
**Body:** employeeId, attendanceDate, clockIn, clockOut, status, notes
**Response:** Created attendance record (rejects duplicates)

### PUT /api/employees/attendance/[id]
**Permission:** `attendance.edit`
**Response:** Updated attendance record

## 12. Loans

### GET /api/employees/loans
**Permission:** `loans.view`
**Query params:** page, pageSize, employeeId, status, startDate, endDate
**Response:** Paginated loans

### POST /api/employees/loans
**Permission:** `loans.create`
**Body:** employeeId, loanDate, principalAmount, installmentAmount, notes
**Response:** Created loan (status: PENDING)

### POST /api/employees/loans/[id]/approve
**Permission:** `loans.approve`
**Response:** Approved loan (status → APPROVED)

### POST /api/employees/loans/[id]/reject
**Permission:** `loans.approve`
**Response:** Rejected loan (status → REJECTED)

### POST /api/employees/loans/[id]/payments
**Permission:** `loans.payment.create`
**Body:** paymentDate, amount, notes
**Response:** Created payment, updated remaining balance

## 13. Assets

### GET /api/assets
**Permission:** `assets.view`
**Query params:** page, pageSize, businessUnitId, category, status, condition, search
**Response:** Paginated assets

### POST /api/assets
**Permission:** `assets.create`
**Body:** assetCode, name, category, businessUnitId, condition, status, purchaseDate, purchaseValue, location, notes
**Response:** Created asset

### GET /api/assets/[id]
**Permission:** `assets.view`
**Response:** Asset detail

### PUT /api/assets/[id]
**Permission:** `assets.edit`
**Response:** Updated asset

### POST /api/assets/[id]/archive
**Permission:** `assets.archive`
**Response:** Archived asset (status → RETIRED)

## 14. Operations

### GET /api/operations/mobility
**Permission:** `operations.view`
**Query params:** businessUnitId, startDate, endDate
**Response:** Mobility records

### POST /api/operations/mobility
**Permission:** `operations.create`
**Body:** businessUnitId, assetId, recordDate, status, usage, notes
**Response:** Created mobility record

### GET /api/operations/electricity
**Permission:** `operations.view`
**Query params:** businessUnitId, startDate, endDate
**Response:** Electricity records

### POST /api/operations/electricity
**Permission:** `operations.create`
**Body:** businessUnitId, recordDate, meterReading, usageReading, notes
**Response:** Created electricity record

## 15. Reports

### GET /api/reports
**Permission:** `reports.view`
**Query params:** type, startDate, endDate, businessUnitId, ...
**Response:** Report data

## 16. Exports

### POST /api/exports/finance
**Permission:** `finance.export`
**Body:** format (pdf|excel), filters (date range, business unit, category, etc.)
**Response:** File download

### POST /api/exports/employees
**Permission:** `reports.export`
**Body:** format, filters
**Response:** File download

### POST /api/exports/attendance
**Permission:** `reports.export`
**Body:** format, filters
**Response:** File download

### POST /api/exports/loans
**Permission:** `reports.export`
**Body:** format, filters
**Response:** File download

### POST /api/exports/assets
**Permission:** `reports.export`
**Body:** format, filters
**Response:** File download

## 17. Users

### GET /api/users
**Permission:** `users.view`
**Response:** List of users

### POST /api/users
**Permission:** `users.create`
**Body:** email, name, password, roleId
**Response:** Created user

### PUT /api/users/[id]
**Permission:** `users.edit`
**Response:** Updated user

### POST /api/users/[id]/disable
**Permission:** `users.disable`
**Response:** Disabled user

## 18. Audit Logs

### GET /api/audit
**Permission:** `audit.view`
**Query params:** page, pageSize, userId, module, action, startDate, endDate
**Response:** Paginated audit logs
