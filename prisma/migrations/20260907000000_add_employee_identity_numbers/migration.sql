-- Add Indonesian identity numbers to Employee (optional fields)
ALTER TABLE "Employee" ADD COLUMN "nikKtp" VARCHAR(20),
ADD COLUMN "nikKk" VARCHAR(20);
