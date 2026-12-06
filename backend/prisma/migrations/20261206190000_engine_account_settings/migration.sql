-- CreateTable
CREATE TABLE "engine_account_settings" (
    "broker" TEXT NOT NULL,
    "on" BOOLEAN NOT NULL DEFAULT false,
    "fromHour" INTEGER NOT NULL DEFAULT 23,
    "target" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "spreadSaving" BOOLEAN NOT NULL DEFAULT true,
    "riskPct" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "pauseFrom" INTEGER NOT NULL DEFAULT 1365,
    "pauseTo" INTEGER NOT NULL DEFAULT 120,
    "spreadRatio" DOUBLE PRECISION NOT NULL DEFAULT 2,
    "spreadWindow" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "engine_account_settings_pkey" PRIMARY KEY ("broker")
);

-- Today's settings go to each chosen account, switched on (spec 082).
INSERT INTO "engine_account_settings"
    ("broker", "on", "fromHour", "target", "spreadSaving", "riskPct", "pauseFrom", "pauseTo", "spreadRatio", "spreadWindow")
SELECT DISTINCT unnest("brokers"), true, "fromHour", "target", "spreadSaving", "riskPct", "pauseFrom", "pauseTo", "spreadRatio", "spreadWindow"
FROM "engine_settings";

-- AlterTable
ALTER TABLE "engine_settings" DROP COLUMN "brokers",
DROP COLUMN "fromHour",
DROP COLUMN "pauseFrom",
DROP COLUMN "pauseTo",
DROP COLUMN "riskPct",
DROP COLUMN "spreadRatio",
DROP COLUMN "spreadSaving",
DROP COLUMN "spreadWindow",
DROP COLUMN "target";
