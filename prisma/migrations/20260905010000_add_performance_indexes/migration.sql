-- CreateIndex
-- Composite indexes for the dominant financial read pattern:
-- WHERE status = 'ACTIVE' AND transactionDate >= ... [AND businessUnitId = ...]
CREATE INDEX "Income_status_transactionDate_idx" ON "Income"("status", "transactionDate");

-- CreateIndex
CREATE INDEX "Income_businessUnitId_transactionDate_idx" ON "Income"("businessUnitId", "transactionDate");

-- CreateIndex
CREATE INDEX "Expense_status_transactionDate_idx" ON "Expense"("status", "transactionDate");

-- CreateIndex
CREATE INDEX "Expense_businessUnitId_transactionDate_idx" ON "Expense"("businessUnitId", "transactionDate");

-- CreateIndex
-- Per-user inbox: WHERE userId = ? ORDER BY createdAt DESC
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
-- Audit page recency listing, optionally filtered by module/action
CREATE INDEX "AuditLog_module_createdAt_idx" ON "AuditLog"("module", "createdAt");
