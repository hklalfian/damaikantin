# DAMAI KANTIN — Security Model

## 1. Overview

Standard business application security. Not banking-grade, but not superficial. Protect against common web vulnerabilities while maintaining development velocity.

## 2. Authentication

### Password Storage
- bcrypt hashing with salt rounds ≥ 12
- Never store plaintext passwords
- Never expose passwords in API responses

### Session Management
- NextAuth.js session handling
- HTTP-only cookies
- Secure cookie flags (HTTPS only in production)
- SameSite=Strict or Lax
- Session expiration configured

### Login Security
- Generic error messages ("Email atau password salah")
- Do not reveal whether email exists
- Account status check (ACTIVE/DISABLED)
- Failed login logging to audit

## 3. Authorization

### RBAC Enforcement
- Server-side permission checks on every protected route
- Client-side menu visibility based on permissions (non-authoritative)
- Middleware blocks unauthorized route access
- Server Actions verify permission before mutation

### Principle
- Never trust `userId`, `roleId`, or `permission` from client
- Always verify server-side against database

## 4. Input Validation

- Zod schemas for all user inputs
- Server-side validation on every mutation
- Database constraints (NOT NULL, UNIQUE, CHECK) as safety net
- Prisma parameterized queries prevent SQL injection

## 5. Environment Security

### Secrets
- Database URL, auth secrets in `.env`
- Never commit real secrets
- `NEXT_PUBLIC_*` only for non-sensitive config
- No `NEXT_PUBLIC_DATABASE_URL`

### Deployment
- Vercel environment variables for production
- Separate envs for development/preview/production

## 6. HTTP Security

### Headers
- `Content-Type-Policy: nosniff`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`

### CORS
- Allow only application origin
- Restrict API routes appropriately

## 7. Audit Logging

Every critical action creates an audit record:
- User authentication events (login, logout, failed login)
- Financial record mutations (create, edit, void)
- Employee/loan/asset mutations
- User management actions
- Export actions
- Settings changes

Audit logs include: userId, action, module, recordType, recordId, oldValue, newValue, timestamp.

## 8. Financial Security

- All financial calculations server-side
- Amount must be > 0 (validated)
- Business unit must exist (foreign key)
- CreatedBy must be authenticated user
- Financial records are voided, not deleted
- Double-entry principle: every mutation creates audit trail

## 9. Data Protection

- Employee personal data restricted by permission
- Sensitive fields not exposed in unauthorized queries
- Passwords never in API responses or logs
- Session tokens in HTTP-only cookies only

## 10. Error Handling

- Production: safe generic messages to user
- Server: full error details logged internally
- Never expose: stack traces, SQL errors, internal paths, environment values
- Custom error pages for 404, 403, 500
