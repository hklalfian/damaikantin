# LAPOR SAMA PAKWA — DAMAI KANTIN

## Overview

"Lapor Sama Pakwa" is the internal reporting system where operational staff (Reliability, Crew) submit reports to management (Owner). Reports flow from the field to the boss for review and action.

## Report Types

### 1. Daily Activity Report (Laporan Harian)
- **Submitted by**: Crew, Reliability
- **Content**: What was done today, issues encountered, status updates
- **Scope**: Their assigned business unit
- **Frequency**: Daily (end of shift)

### 2. Operational Incident Report (Laporan Insiden)
- **Submitted by**: Crew, Reliability
- **Content**: Safety issues, equipment failures, operational disruptions
- **Priority**: Low, Medium, High, Critical
- **Scope**: Their assigned business unit
- **Frequency**: As needed

### 3. Maintenance Report (Laporan Maintenance)
- **Submitted by**: Reliability
- **Content**: Asset condition, maintenance performed, parts needed
- **Scope**: Their assigned business units
- **Frequency**: As needed

### 4. Financial Summary Report (Ringkasan Keuangan)
- **Submitted by**: Finance
- **Content**: Financial summary, notable transactions, issues
- **Scope**: Their assigned business units
- **Frequency**: Weekly/Monthly

## Data Model

```prisma
model Report {
  id              String       @id @default(uuid()) @db.Uuid
  title           String       @db.VarChar(255)
  type            ReportType
  priority        ReportPriority @default(NORMAL)
  content         String       @db.Text
  businessUnitId  String       @db.Uuid
  businessUnit    BusinessUnit @relation(fields: [businessUnitId], references: [id])
  status          ReportStatus @default(SUBMITTED)
  
  // Author
  authorId        String       @db.Uuid
  author          User         @relation(fields: [authorId], references: [id])
  
  // Review (by Owner or Manager)
  reviewedById    String?      @db.Uuid
  reviewedBy      User?        @relation("ReviewedReports", fields: [reviewedById], references: [id])
  reviewedAt      DateTime?
  reviewNotes     String?      @db.Text
  
  // Attachments (future: link to file storage)
  attachments     Json?
  
  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt
  
  @@index([authorId])
  @@index([businessUnitId])
  @@index([status])
  @@index([type])
  @@index([createdAt])
}

enum ReportType {
  DAILY_ACTIVITY
  OPERATIONAL_INCIDENT
  MAINTENANCE
  FINANCIAL_SUMMARY
}

enum ReportPriority {
  LOW
  NORMAL
  HIGH
  CRITICAL
}

enum ReportStatus {
  SUBMITTED
  UNDER_REVIEW
  APPROVED
  REJECTED
  ACTION_REQUIRED
}
```

## Workflow

```
Crew/Reliability submits report
        ↓
Status: SUBMITTED
        ↓
Owner reviews report
        ↓
├── APPROVED → Done
├── REJECTED → Sent back with notes
└── ACTION_REQUIRED → Needs follow-up action
        ↓
Status: UNDER_REVIEW → APPROVED/REJECTED/ACTION_REQUIRED
```

## Permissions

| Action | Owner | Finance | Dev | Reliability | Crew |
|--------|-------|---------|-----|-------------|------|
| Submit report | ✅ | ❌ | ❌ | ✅ | ✅ |
| View own reports | ✅ | ❌ | ❌ | ✅ | ✅ |
| View all reports | ✅ | ❌ | ❌ | ❌ | ❌ |
| Review/approve | ✅ | ❌ | ❌ | ❌ | ❌ |
| Reject with notes | ✅ | ❌ | ❌ | ❌ | ❌ |

## Scope Enforcement

- Crew members can only submit/view reports for their assigned business unit
- Reliability members can submit/view reports for their assigned business units
- Owner can view all reports across all business units
- Reports cannot be edited after submission (only reviewed)

## API Endpoints

```
POST   /api/reports           — Submit new report
GET    /api/reports           — List reports (scoped by role)
GET    /api/reports/[id]      — View single report
PATCH  /api/reports/[id]      — Review/update report (Owner only)
DELETE /api/reports/[id]      — Withdraw own report (if SUBMITTED)
```

## UI Routes

```
/workspace/crew/reports           — Crew report list + submit
/workspace/reliability/reports    — Reliability report list + submit
/dashboard/reports                — Owner report review dashboard
```
