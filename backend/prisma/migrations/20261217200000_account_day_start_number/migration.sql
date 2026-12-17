-- Spec 111: a day start belongs to an account number, not only to a broker name.
-- AlterTable
ALTER TABLE "account_day_starts" ADD COLUMN "number" INTEGER NOT NULL DEFAULT 0;

-- Each stored start takes the number its broker reported that day (daily snapshots).
UPDATE "account_day_starts" s SET "number" = COALESCE(
  (SELECT b."number" FROM "balances" b WHERE b."broker" = s."broker" AND b."day" <= s."day" ORDER BY b."day" DESC LIMIT 1),
  (SELECT b."number" FROM "balances" b WHERE b."broker" = s."broker" ORDER BY b."day" ASC LIMIT 1),
  0
);

-- DropIndex
DROP INDEX "account_day_starts_broker_day_key";

-- CreateIndex
CREATE UNIQUE INDEX "account_day_starts_broker_number_day_key" ON "account_day_starts"("broker", "number", "day");
