-- DropTable
-- Mobility & electricity meter records belonged to the removed operations
-- feature (market/cafe meter tracking), superseded by the operational
-- expense flow. Both tables were emptied before this migration.
DROP TABLE "MobilityRecord";

-- DropTable
DROP TABLE "ElectricityRecord";
