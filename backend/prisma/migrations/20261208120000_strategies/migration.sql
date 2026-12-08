-- Spec 092: strategy settings, its variants and each engine account's variant.
CREATE TABLE "strategy_settings" (
    "strategy" TEXT NOT NULL,
    "pauseFrom" INTEGER NOT NULL DEFAULT 1365,
    "pauseTo" INTEGER NOT NULL DEFAULT 120,
    "spreadRatio" DOUBLE PRECISION NOT NULL DEFAULT 2,
    "spreadWindow" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "strategy_settings_pkey" PRIMARY KEY ("strategy")
);

CREATE TABLE "strategy_variants" (
    "id" SERIAL NOT NULL,
    "strategy" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fromHour" INTEGER NOT NULL DEFAULT 23,
    "target" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pairsOff" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "strategy_variants_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "strategy_variants_strategy_name_key" ON "strategy_variants"("strategy", "name");

ALTER TABLE "engine_account_settings" ADD COLUMN "variantId" INTEGER;

ALTER TABLE "engine_account_settings" ADD CONSTRAINT "engine_account_settings_variantId_fkey"
    FOREIGN KEY ("variantId") REFERENCES "strategy_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The strategy takes DEMO's pause and spread filter, or the defaults.
INSERT INTO "strategy_settings" ("strategy", "pauseFrom", "pauseTo", "spreadRatio", "spreadWindow")
SELECT 'day-trading', "pauseFrom", "pauseTo", "spreadRatio", "spreadWindow"
FROM "engine_account_settings" WHERE "broker" = 'demo';

INSERT INTO "strategy_settings" ("strategy") VALUES ('day-trading') ON CONFLICT DO NOTHING;

-- One variant per account, with its From, Target and pairs off.
INSERT INTO "strategy_variants" ("strategy", "name", "fromHour", "target", "pairsOff")
SELECT 'day-trading', "broker", "fromHour", "target",
       jsonb_build_object("broker", to_jsonb(COALESCE("pairsOff", ARRAY[]::TEXT[])))
FROM "engine_account_settings";

UPDATE "engine_account_settings" a SET "variantId" = v."id"
FROM "strategy_variants" v WHERE v."strategy" = 'day-trading' AND v."name" = a."broker";
