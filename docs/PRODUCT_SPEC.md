# DAMAI KANTIN — Product Specification

## 1. Product Overview

**DAMAI KANTIN** is a centralized operational and management dashboard for multiple business/activity units. It serves as a real business management application deployed publicly.

## 2. Business Context

**Business Name:** DAMAI KANTIN

The system manages multiple business units:

| # | Business Unit | Code |
|---|--------------|------|
| 1 | Cafe & Dapur | CAFE_DAPUR |
| 2 | Market | MARKET |
| 3 | Flying Fox | FLYING_FOX |
| 4 | ATV & Scooter | ATV_SCOOTER |
| 5 | Kolber | KOLBER |

## 3. Core Capabilities

- Centralized business operations management
- Cash flow tracking and financial reporting
- Employee management with attendance and loans
- Asset tracking and maintenance status
- Operational status monitoring (mobility, electricity)
- Role-based access control with granular permissions
- PDF and Excel export for reports
- Audit logging for all critical operations

## 4. User Roles

| Role | Description |
|------|-------------|
| OWNER | Full business access — all modules, all permissions |
| FINANCE | Financial operations — income, expenses, cash flow, reports, loans |
| DEV | Technical configuration — diagnostics, system monitoring, audit, settings |

## 5. Primary Audience

Business owners and operational managers who need a professional, reliable tool for managing multiple business units, tracking finances, managing employees, and generating reports.

## 6. Non-Goals for MVP

- Real-time WebSocket communication
- Complex inventory management
- Multi-tenant SaaS
- Mobile native app
- Complex analytics beyond operational dashboards
- Customer-facing features

## 7. Success Criteria

- All 106 acceptance criteria from ORCHESTRA.md met
- Production deployment on Vercel + Neon
- Authenticated users can manage all business operations
- Financial data is accurate and auditable
- Exported reports are professional and correct
