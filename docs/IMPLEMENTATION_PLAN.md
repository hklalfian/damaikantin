# DAMAI KANTIN — Implementation Plan

## Phase 0: Discovery & Architecture ✅
- [x] Product specification
- [x] Architecture document
- [x] Database design
- [x] RBAC matrix
- [x] Security model
- [x] UI system
- [x] API specification
- [x] Technology decisions
- [x] Decisions log

## Phase 1: Foundation
- [ ] Initialize Next.js 15 project
- [ ] Install and configure all dependencies
- [ ] Set up Tailwind CSS + shadcn/ui
- [ ] Create Prisma schema (full database design)
- [ ] Configure NextAuth.js (Auth.js v5)
- [ ] Implement login page
- [ ] Implement RBAC middleware
- [ ] Create layout system (sidebar, header)
- [ ] Create design system components
- [ ] Seed data
- [ ] Error handling pages (403, 404, 500)

### Acceptance Criteria
- Application starts and builds
- Login works with demo users
- Roles enforced at middleware level
- Protected routes block unauthorized access
- Sidebar navigation renders with correct items

## Phase 2: Finance
- [ ] Income CRUD
- [ ] Expense CRUD
- [ ] Cash flow calculation
- [ ] Daily recap
- [ ] Weekly recap
- [ ] Monthly recap
- [ ] Finance filtering, search, pagination
- [ ] Finance service layer

### Acceptance Criteria
- Income/Expense create, edit, view work
- Cash flow calculations correct
- Recap shows correct period summaries
- Permissions enforced
- Audit logs created

## Phase 3: Employees
- [ ] Employee CRUD
- [ ] Employee detail view
- [ ] Employee filtering
- [ ] Employee archive/status change

### Acceptance Criteria
- Create, edit, view employees
- Archive changes status to INACTIVE
- Business unit assignment works
- Filtering and search work

## Phase 4: Attendance
- [ ] Attendance CRUD
- [ ] Daily attendance view
- [ ] Monthly attendance view
- [ ] Employee attendance history
- [ ] Duplicate prevention

### Acceptance Criteria
- Clock-in/clock-out records work
- Status tracking works
- Duplicate dates rejected
- Monthly view aggregates correctly

## Phase 5: Employee Loans
- [ ] Loan CRUD
- [ ] Loan approval workflow
- [ ] Loan payment tracking
- [ ] Balance calculation
- [ ] Status transitions

### Acceptance Criteria
- Loan creation works
- Approval changes status
- Payments update remaining balance
- Status transitions follow rules
- Audit trail maintained

## Phase 6: Assets
- [ ] Asset CRUD
- [ ] Status management
- [ ] Condition tracking
- [ ] Business unit assignment

### Acceptance Criteria
- Create, edit, view assets
- Status transitions work
- Filtering by category/status/unit works

## Phase 7: Business Units
- [ ] Cafe & Dapur dashboard
- [ ] Market dashboard
- [ ] Flying Fox dashboard
- [ ] ATV & Scooter dashboard
- [ ] Kolber dashboard

### Acceptance Criteria
- Each unit shows relevant metrics
- Financial data filters by unit
- Related employees/assets displayed

## Phase 8: Operations
- [ ] Market mobility records
- [ ] Market electricity records
- [ ] Cafe mobility records
- [ ] Cafe electricity records
- [ ] Operational status display

### Acceptance Criteria
- Records persist correctly
- Filters work
- Dashboard status reflects records

## Phase 9: Reporting & Export
- [ ] PDF report generation
- [ ] Excel report generation
- [ ] Filtered exports
- [ ] Professional formatting

### Acceptance Criteria
- PDF contains branding, tables, totals
- Excel has professional formatting
- Filters respected in exports
- Unauthorized data not included

## Phase 10: Dashboard Analytics
- [ ] KPI cards
- [ ] Finance trend charts
- [ ] Business unit comparison
- [ ] Employee/loan/asset summaries

### Acceptance Criteria
- All metrics from real database data
- Charts render correctly
- Calculations match source records

## Phase 11: Security & QA
- [ ] Authentication review
- [ ] Authorization review
- [ ] Input validation review
- [ ] Database constraint review
- [ ] Error handling review
- [ ] Build verification

## Phase 12: Deployment
- [ ] Environment configuration
- [ ] Database migration strategy
- [ ] Production build
- [ ] Documentation finalization
