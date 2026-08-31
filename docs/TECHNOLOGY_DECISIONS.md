# DAMAI KANTIN — Technology Decisions

## 1. Framework

**Decision:** Next.js 15 with App Router
**Rationale:** Mature, Vercel-native, supports Server Components, Server Actions, and Route Handlers. Best deployment experience on Vercel.

## 2. Language

**Decision:** TypeScript (strict mode)
**Rationale:** Type safety for complex business logic, database schemas, and API contracts.

## 3. Styling

**Decision:** Tailwind CSS + shadcn/ui
**Rationale:** shadcn/ui provides accessible, customizable components built on Tailwind. No runtime CSS-in-JS overhead. Well-maintained.

## 4. Database

**Decision:** Neon PostgreSQL + Prisma ORM
**Rationale:** Neon provides serverless PostgreSQL with connection pooling for Vercel. Prisma provides type-safe database access, migrations, and schema management.

## 5. Authentication

**Decision:** NextAuth.js (Auth.js v5) with Credentials provider
**Rationale:** Mature, well-maintained, supports Next.js App Router natively. Credentials provider for email/password auth. Session management via HTTP-only cookies.

## 6. Charts

**Decision:** Recharts
**Rationale:** Lightweight, React-native, good for dashboard visualizations. Well-maintained, SSR-compatible.

## 7. PDF Generation

**Decision:** @react-pdf/renderer
**Rationale:** React-native PDF generation, server-side compatible, good for branded reports.

## 8. Excel Generation

**Decision:** exceljs
**Rationale:** Full-featured Excel generation, server-side compatible, supports styling and formatting.

## 9. Validation

**Decision:** Zod
**Rationale:** Type-safe validation, excellent TypeScript inference, integrates with forms and server actions.

## 10. Testing

**Decision:** Vitest (unit/integration) + Playwright (E2E)
**Rationale:** Vitest is fast, Vite-native, excellent for unit and integration tests. Playwright for browser E2E testing.

## 11. Form Handling

**Decision:** React Hook Form + Zod resolver
**Rationale:** Performant, minimal re-renders, excellent validation integration.

## 12. State Management

**Decision:** Server Components (server state) + minimal client state (React hooks)
**Rationale:** Leverage Next.js server rendering to minimize client state complexity. Most data comes from server.

## 13. Date Handling

**Decision:** date-fns
**Rationale:** Lightweight, tree-shakeable, good locale support for Indonesian dates.

## 14. Icons

**Decision:** Lucide React
**Rationale:** Consistent with shadcn/ui, lightweight, tree-shakeable.

## 15. Table/Data Grid

**Decision:** TanStack Table (via shadcn/ui DataTable)
**Rationale:** Headless, flexible, works with server-side pagination. shadcn/ui provides pre-built integration.

## 16. Deployment

**Decision:** Vercel + GitHub
**Rationale:** Zero-config Next.js deployment, preview deployments per PR, environment variables management.

## 17. Database Connections

**Decision:** Prisma with Neon serverless driver
**Rationale:** Neon recommends using their serverless driver for Vercel. Use `@prisma/adapter-neon` or standard Prisma with connection pooling URL (`?pgbouncer=true`).

## 18. File Storage

**Decision:** None for MVP (deferred)
**Rationale:** MVP does not require file uploads. Future: Vercel Blob or S3-compatible storage.

## 19. Real-time

**Decision:** None for MVP
**Rationale:** Server-side rendering + page refresh is sufficient. Real-time adds complexity without clear MVP value.
