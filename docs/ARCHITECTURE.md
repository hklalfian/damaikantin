# DAMAI KANTIN — Architecture Document

## 1. High-Level Architecture

```
Browser
  ↓
Vercel (Edge Network + Serverless Functions)
  ↓
Next.js App Router
  ↓
Server Components / Server Actions / Route Handlers
  ↓
Service Layer (business logic)
  ↓
Prisma ORM
  ↓
Neon PostgreSQL
```

## 2. Architecture Principles

- **Server-first**: All business logic executes server-side
- **Permission-checked**: Every mutation verifies authentication + authorization
- **Service-oriented**: Business logic lives in domain services, not UI or route handlers
- **Stateless**: No persistent server processes; Vercel serverless functions
- **Secure by default**: Secrets never reach the browser; DB credentials server-only

## 3. Application Layers

```
Presentation (App Router pages, components)
  ↓
Application Layer (Route Handlers, Server Actions)
  ↓
Domain / Business Logic (Services)
  ↓
Data Access (Prisma)
  ↓
Database (Neon PostgreSQL)
```

## 4. Module Map

### Authentication Module
- Login/Logout
- Session management (NextAuth.js)
- Password hashing (bcrypt via NextAuth adapters)

### RBAC Module
- Role management
- Permission definitions
- Authorization middleware
- Server-side permission checks

### Dashboard Module
- KPI calculations
- Finance summary queries
- Business unit summaries
- Employee/loan/asset summaries

### Business Unit Modules
Each business unit (Cafe, Market, Flying Fox, ATV, Kolber) has:
- Dedicated dashboard
- Unit-specific metrics
- Related financial data, employees, assets

### Finance Module
- Income management (CRUD + audit)
- Expense management (CRUD + audit)
- Cash flow calculation
- Recap (daily, weekly, monthly)
- Financial reporting services

### Employee Module
- Employee CRUD
- Status management (Active/Inactive/Leave)
- Business unit assignment

### Attendance Module
- Clock-in/clock-out
- Status tracking (Present/Late/Absent/Leave/Sick)
- Daily/monthly views
- Duplicate prevention

### Loans Module
- Loan creation
- Approval workflow
- Payment tracking
- Balance calculation
- Status management

### Assets Module
- Asset CRUD
- Status management (Active/Maintenance/Inactive/Retired)
- Condition tracking
- Business unit assignment

### Operations Module
- Market mobility/electricity records
- Cafe mobility/electricity records
- Operational status tracking

### Reports Module
- PDF generation (jsPDF or @react-pdf/renderer)
- Excel generation (exceljs)
- Filtered exports
- Server-side generation

### Audit Module
- Audit log creation
- Audit log viewing
- Action tracking across all modules

## 5. Data Flow Patterns

### Create Financial Record
```
User → Form (client)
  → Server Action / API Route
  → Zod validation
  → Permission check (server)
  → FinanceService.createIncome()
  → Prisma transaction (record + audit log)
  → Response to client
```

### View Dashboard
```
Browser request
  → Server Component (dashboard/page.tsx)
  → DashboardService.getSummary()
  → Parallel Prisma queries
  → Aggregated result
  → Rendered server-side
  → HTML sent to browser
```

### Export Report
```
User selects filters → Client
  → POST /api/exports/finance
  → Permission check
  → ReportService.generateFinanceReport()
  → ExportService.generatePDF() or generateExcel()
  → File response (binary)
  → Download in browser
```

## 6. Error Handling Strategy

- Server-side: Log full error details internally
- Client-side: Return safe, generic error messages
- Never expose: stack traces, SQL errors, internal paths, secrets
- Pattern: `try/catch` at service boundary, structured error responses

## 7. Caching Strategy

- Dashboard data: No aggressive caching (financial correctness priority)
- Static assets: CDN cached via Vercel
- API responses: Short-lived cache headers where safe
- Invalidation: Mutations trigger data re-fetch via revalidation

## 8. Deployment Architecture

```
GitHub → Vercel (auto-deploy)
  ↓
Preview Deployments (per PR)
Production Deployments (main branch)
  ↓
Neon PostgreSQL (connection pooling via Prisma + Neon serverless driver)
```
