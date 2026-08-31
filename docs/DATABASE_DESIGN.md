# DAMAI KANTIN — Database Design

## 1. Overview

PostgreSQL database on Neon, managed via Prisma ORM. All tables use UUID primary keys, `createdAt`/`updatedAt` timestamps, and proper foreign key constraints.

## 2. Entity Relationship Diagram

```
User ──→ Role ──→ RolePermission ──→ Permission

BusinessUnit ←── Employee
             ←── Income
             ←── Expense
             ←── Asset
             ←── MobilityRecord
             ←── ElectricityRecord

Employee ←── Attendance
        ←── EmployeeLoan ←── EmployeeLoanPayment

Income  → AuditLog
Expense → AuditLog
```

## 3. Tables

### users
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| email | VARCHAR(255) | UNIQUE |
| name | VARCHAR(255) | Display name |
| password | VARCHAR(255) | bcrypt hash |
| roleId | UUID | FK → roles |
| status | ENUM | ACTIVE, DISABLED |
| lastLoginAt | TIMESTAMP | Nullable |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### roles
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | VARCHAR(100) | UNIQUE: OWNER, FINANCE, DEV |
| description | TEXT | |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### permissions
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| name | VARCHAR(100) | UNIQUE e.g. "finance.income.create" |
| description | TEXT | |
| module | VARCHAR(50) | Grouping: finance, employees, etc. |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### role_permissions
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| roleId | UUID | FK → roles |
| permissionId | UUID | FK → permissions |
| | | UNIQUE(roleId, permissionId) |

### business_units
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| code | VARCHAR(50) | UNIQUE: CAFE_DAPUR, MARKET, etc. |
| name | VARCHAR(100) | Display name |
| description | TEXT | |
| status | ENUM | OPERATIONAL, WARNING, MAINTENANCE, OFFLINE |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### employees
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| employeeCode | VARCHAR(20) | UNIQUE |
| fullName | VARCHAR(255) | |
| phone | VARCHAR(20) | |
| address | TEXT | |
| birthDate | DATE | |
| joinDate | DATE | |
| businessUnitId | UUID | FK → business_units |
| position | VARCHAR(100) | |
| role | VARCHAR(100) | |
| employmentStatus | ENUM | ACTIVE, INACTIVE, LEAVE |
| emergencyContact | TEXT | |
| notes | TEXT | |
| photoUrl | TEXT | |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### attendance
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| employeeId | UUID | FK → employees |
| attendanceDate | DATE | |
| clockIn | TIMESTAMP | |
| clockOut | TIMESTAMP | |
| status | ENUM | PRESENT, LATE, ABSENT, LEAVE, SICK |
| notes | TEXT | |
| createdBy | UUID | FK → users |
| createdAt | TIMESTAMP | |
| | | UNIQUE(employeeId, attendanceDate) |

### employee_loans
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| employeeId | UUID | FK → employees |
| loanDate | DATE | |
| principalAmount | DECIMAL(15,2) | |
| installmentAmount | DECIMAL(15,2) | |
| remainingBalance | DECIMAL(15,2) | |
| status | ENUM | PENDING, APPROVED, ACTIVE, PARTIALLY_PAID, PAID, REJECTED |
| notes | TEXT | |
| approvedById | UUID | FK → users (nullable) |
| approvedAt | TIMESTAMP | |
| createdById | UUID | FK → users |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### employee_loan_payments
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| loanId | UUID | FK → employee_loans |
| paymentDate | DATE | |
| amount | DECIMAL(15,2) | |
| notes | TEXT | |
| createdById | UUID | FK → users |
| createdAt | TIMESTAMP | |

### assets
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| assetCode | VARCHAR(20) | UNIQUE |
| name | VARCHAR(255) | |
| category | VARCHAR(100) | |
| businessUnitId | UUID | FK → business_units |
| condition | VARCHAR(50) | Good, Fair, Poor, Needs Repair |
| status | ENUM | ACTIVE, MAINTENANCE, INACTIVE, RETIRED |
| purchaseDate | DATE | |
| purchaseValue | DECIMAL(15,2) | |
| location | VARCHAR(255) | |
| notes | TEXT | |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### income
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| transactionDate | DATE | |
| businessUnitId | UUID | FK → business_units |
| category | VARCHAR(100) | |
| description | TEXT | |
| amount | DECIMAL(15,2) | Must be > 0 |
| paymentMethod | ENUM | CASH, TRANSFER, QRIS, OTHER |
| reference | VARCHAR(255) | |
| status | ENUM | ACTIVE, VOIDED |
| createdById | UUID | FK → users |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### expenses
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| transactionDate | DATE | |
| businessUnitId | UUID | FK → business_units |
| category | VARCHAR(100) | |
| description | TEXT | |
| amount | DECIMAL(15,2) | Must be > 0 |
| paymentMethod | ENUM | CASH, TRANSFER, QRIS, OTHER |
| vendor | VARCHAR(255) | |
| reference | VARCHAR(255) | |
| status | ENUM | ACTIVE, VOIDED |
| createdById | UUID | FK → users |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

### mobility_records
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| businessUnitId | UUID | FK → business_units |
| assetId | UUID | FK → assets (nullable) |
| recordDate | DATE | |
| status | VARCHAR(50) | Active, Idle, Maintenance |
| usage | TEXT | |
| notes | TEXT | |
| recordedById | UUID | FK → users |
| createdAt | TIMESTAMP | |

### electricity_records
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| businessUnitId | UUID | FK → business_units |
| recordDate | DATE | |
| meterReading | DECIMAL(10,2) | |
| usageReading | DECIMAL(10,2) | |
| notes | TEXT | |
| recordedById | UUID | FK → users |
| createdAt | TIMESTAMP | |

### audit_logs
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| userId | UUID | FK → users |
| action | VARCHAR(100) | CREATE, UPDATE, DELETE, VOID, LOGIN, LOGOUT, EXPORT, etc. |
| module | VARCHAR(50) | finance, employees, attendance, etc. |
| recordType | VARCHAR(100) | Table/entity name |
| recordId | UUID | |
| oldValue | JSONB | |
| newValue | JSONB | |
| ipAddress | VARCHAR(45) | |
| userAgent | TEXT | |
| createdAt | TIMESTAMP | |

### export_logs
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK |
| userId | UUID | FK → users |
| module | VARCHAR(50) | |
| format | VARCHAR(10) | PDF, EXCEL |
| filters | JSONB | |
| fileUrl | TEXT | |
| createdAt | TIMESTAMP | |

## 4. Indexes

- `users`: email (unique)
- `employees`: employeeCode (unique), businessUnitId, employmentStatus
- `attendance`: (employeeId, attendanceDate) unique composite
- `income`: transactionDate, businessUnitId, status, createdById
- `expenses`: transactionDate, businessUnitId, status, createdById
- `employee_loans`: employeeId, status
- `employee_loan_payments`: loanId
- `assets`: businessUnitId, status, category
- `mobility_records`: businessUnitId, recordDate
- `electricity_records`: businessUnitId, recordDate
- `audit_logs`: userId, module, recordType, createdAt

## 5. Enums

```prisma
enum UserRoleStatus { ACTIVE DISABLED }
enum EmploymentStatus { ACTIVE INACTIVE LEAVE }
enum AttendanceStatus { PRESENT LATE ABSENT LEAVE SICK }
enum LoanStatus { PENDING APPROVED ACTIVE PARTIALLY_PAID PAID REJECTED }
enum AssetStatus { ACTIVE MAINTENANCE INACTIVE RETIRED }
enum PaymentMethod { CASH TRANSFER QRIS OTHER }
enum TransactionStatus { ACTIVE VOIDED }
enum BusinessUnitStatus { OPERATIONAL WARNING MAINTENANCE OFFLINE }
```
