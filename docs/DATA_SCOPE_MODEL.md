# Data Scope Model — DAMAI KANTIN

## Overview

Every data record in the system is scoped to a **Business Unit**. Users are assigned to business units, and the system enforces that users can only access data within their assigned scope.

## Scope Levels

### Global Scope (Owner, Developer)
- Can see ALL records across ALL business units
- No filtering applied at the query level
- Identified by: role group is `OWNER` or `DEV`

### Multi-Unit Scope (Finance, Reliability)
- Can see records for their assigned business units
- If no specific assignment → sees ALL units (backward compatible)
- Identified by: role group is `FINANCE` or `RELIABILITY`
- Assignment stored in: `UserBusinessUnit` table

### Single-Unit Scope (Crew)
- Can see records for their SINGLE assigned business unit only
- MUST have exactly one business unit assignment
- Identified by: role group is `CREW`
- Assignment stored in: `UserBusinessUnit` table

## Implementation

### Server-Side Filtering

Every API endpoint that returns business-unit-scoped data must apply the scope filter:

```typescript
// Pseudocode
async function getScopedQuery(userId: string, userRole: string) {
  const scope = await getUserScope(userId, userRole);
  
  if (scope.level === 'global') {
    // No filter — see everything
    return {};
  }
  
  if (scope.level === 'multi') {
    // Filter by assigned business units
    return { businessUnitId: { in: scope.businessUnitIds } };
  }
  
  if (scope.level === 'single') {
    // Filter by single business unit
    return { businessUnitId: scope.businessUnitIds[0] };
  }
}
```

### Scope Resolution

1. Load user from database with `role` and `businessUnitAssignments`
2. Determine scope level based on role group
3. Build Prisma `where` clause with business unit filter
4. Apply filter to all queries

### Scope Enforcement Rules

| Operation | Scope Enforcement |
|-----------|------------------|
| READ list | Filter by scope |
| READ single | Verify record belongs to scoped unit |
| CREATE | Verify businessUnitId is in scope |
| UPDATE | Verify record belongs to scoped unit |
| DELETE/VOID | Verify record belongs to scoped unit |

### Business Unit Assignment

```prisma
model UserBusinessUnit {
  id              String       @id @default(uuid()) @db.Uuid
  userId          String       @db.Uuid
  user            User         @relation(fields: [userId], references: [id])
  businessUnitId  String       @db.Uuid
  businessUnit    BusinessUnit @relation(fields: [businessUnitId], references: [id])
  createdAt       DateTime     @default(now())
  
  @@unique([userId, businessUnitId])
  @@index([userId])
  @@index([businessUnitId])
}
```

### Privilege Escalation Prevention

1. **Cannot bypass scope**: API endpoints reject requests where `businessUnitId` is not in the user's scope
2. **Cannot self-modify scope**: Users cannot modify their own business unit assignments
3. **Cannot escalate scope**: Users cannot add business units to their own or others' scope beyond their permission level
4. **Crew constraint**: Crew members MUST have exactly one business unit assignment
5. **Owner override**: Owner can access all units regardless of assignment

## Audit Trail

All scope-enforced operations are logged in `AuditLog` with:
- `userId` — who performed the action
- `businessUnitId` — which unit was affected
- `scopeCheck` — whether the operation passed scope validation

## Testing

Every API route must be tested with:
1. User WITH scope access → should succeed
2. User WITHOUT scope access → should return 403
3. User with manipulated payload → should be rejected
